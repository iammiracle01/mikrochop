import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "@mikrochop/database";
import { createHmac, randomUUID } from "crypto";
import ImageKit from "@imagekit/nodejs";
import { ERROR_CODES, FILE_UPLOAD } from "@mikrochop/shared";
import type { ConfirmUploadInput, GetUploadUrlInput } from "@mikrochop/shared";

// Resource types that are owned by a tenant. Uploading or listing for one of
// these requires the caller to be an active member of the tenant that owns
// the entity.
const TENANT_SCOPED_ENTITIES = ["PRODUCT", "CATEGORY", "INGREDIENT", "REVIEW"] as const;
type TenantScopedEntity = (typeof TENANT_SCOPED_ENTITIES)[number];

interface OwnershipInput {
  entityType?: string;
  entityId?:   string;
  tenantId?:   string;
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  private readonly imagekit: ImageKit | null = null;
  private readonly privateKey: string;
  private readonly publicKey: string;
  private readonly urlEndpoint: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.privateKey = this.config.get<string>("IMAGEKIT_PRIVATE_KEY") || "";

    this.publicKey = this.config.get<string>("IMAGEKIT_PUBLIC_KEY") || "";

    this.urlEndpoint = this.config.get<string>("IMAGEKIT_URL_ENDPOINT") || "";

    if (this.privateKey) {
      this.imagekit = new ImageKit({
        privateKey: this.privateKey,
      });

      this.logger.log("ImageKit initialized successfully");
    } else {
      this.logger.warn("ImageKit NOT initialized (missing private key)");
    }
  }

  // =========================================================
  // GET UPLOAD URL
  // =========================================================
  async getUploadUrl(userId: string | undefined, input: GetUploadUrlInput) {
    this.logger.debug(`Generating upload URL for user=${userId}`);

    if (!this.privateKey || !this.publicKey || !this.urlEndpoint) {
      this.logger.error("ImageKit configuration missing");

      throw new BadRequestException({
        success: false,
        error: "ImageKit is not configured",
        code: ERROR_CODES.INTERNAL_ERROR,
      });
    }

    // Authorise the upload target. Replaces whatever tenantId the client
    // sent with the one we resolved from the entity (or active membership).
    const { resolvedTenantId } = await this.assertEntityAccess(userId, {
      entityType: input.entityType,
      entityId:   input.entityId,
      tenantId:   input.tenantId,
    });

    const folder = this.resolveFolder(
      { ...input, tenantId: resolvedTenantId ?? undefined },
      userId,
    );

    const expire = Math.floor(Date.now() / 1000) + 60 * 30;

    const token = randomUUID();

    const signature = createHmac("sha1", this.privateKey)
      .update(token + expire)
      .digest("hex");

    this.logger.log(`Upload auth generated (folder=${folder})`);

    return {
      success: true,
      uploadUrl: "https://upload.imagekit.io/api/v1/files/upload",
      publicKey: this.publicKey,
      urlEndpoint: this.urlEndpoint,
      token,
      expire,
      signature,
      folder,
      fileName: input.fileName,
      uploadIntent: token, // reuse token as intent — or generate separately
      maxSize: FILE_UPLOAD.MAX_SIZE,
      allowedMimeTypes: FILE_UPLOAD.ALLOWED_IMAGE_TYPES,
    };
  }

  // =========================================================
  // CONFIRM UPLOAD
  // =========================================================
  async confirmUpload(userId: string | undefined, input: ConfirmUploadInput) {
    this.logger.debug(`Confirm upload received fileId=${input.fileId}`);

    if (
      !input.fileId ||
      !input.url ||
      !input.filePath ||
      !input.size ||
      !input.mimeType
    ) {
      this.logger.warn(`Invalid upload payload from user=${userId}`);

      throw new BadRequestException({
        success: false,
        error: "Invalid upload payload",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    // Authorise: the user must own the entity (or be an active member of
    // the target tenant) before we'll attach an Image row to it. Without
    // this, a malicious caller could write metadata pointing to anyone's
    // product/category/tenant.
    await this.assertEntityAccess(userId, {
      entityType: input.entityType,
      entityId:   input.entityId,
      tenantId:   (input as { tenantId?: string }).tenantId,
    });

    if (input.size > FILE_UPLOAD.MAX_SIZE) {
      this.logger.warn(`File too large: ${input.size} bytes`);

      throw new BadRequestException({
        success: false,
        error: "File exceeds max upload size",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    if (!FILE_UPLOAD.ALLOWED_IMAGE_TYPES.includes(input.mimeType as any)) {
      this.logger.warn(`Invalid mime type: ${input.mimeType}`);

      throw new BadRequestException({
        success: false,
        error: "Unsupported image type",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    const createData: any = {
      fileId: input.fileId,
      url: input.url,
      filePath: input.filePath,
      width: input.width ?? null,
      height: input.height ?? null,
      size: input.size,
      mimeType: input.mimeType,
      purpose: input.purpose ?? "GALLERY",
      alt: input.alt ?? null,
      uploadedBy: userId ?? null,
      sortOrder: input.sortOrder ?? 0,
    };

    // entity mapping
    if (input.entityType === "USER")
      createData.userId = input.entityId ?? userId ?? null;

    if (input.entityType === "TENANT")
      createData.tenantId = input.entityId ?? null;

    if (input.entityType === "PRODUCT")
      createData.productId = input.entityId ?? null;

    if (input.entityType === "CATEGORY")
      createData.categoryId = input.entityId ?? null;

    if (input.entityType === "REVIEW")
      createData.reviewId = input.entityId ?? null;

    if (input.entityType === "INGREDIENT")
      createData.ingredientId = input.entityId ?? null;

    // MAIN-image demotion + create must happen atomically. Otherwise a
    // failed create after a successful demote leaves the entity with no
    // MAIN image at all.
    const image = await this.prisma.$transaction(async (tx) => {
      if (input.purpose === "MAIN" && input.entityType && input.entityId) {
        await this.demoteExistingMainTx(
          tx,
          input.entityType,
          input.entityId,
        );
      }
      return tx.image.create({ data: createData });
    });

    this.logger.log(`Image saved: fileId=${image.fileId}, id=${image.id}`);

    return {
      success: true,
      message: "Upload confirmed",
      media: image,
    };
  }

  // =========================================================
  // SERVER-SIDE UPLOAD (gateway proxy fallback)
  // The gateway forwards the raw file (base64) when the browser can't reach
  // ImageKit directly. We upload to ImageKit here using the private key, then
  // save the same Image row confirmUpload would.
  // =========================================================
  async uploadDirect(
    userId: string | undefined,
    input: {
      fileBase64: string;
      fileName:   string;
      mimeType:   string;
      size:       number;
      entityType?: string;
      entityId?:   string;
      pendingEntityId?: string;
      tenantId?:   string;
      purpose?:    string;
      alt?:        string;
      sortOrder?:  number;
    },
  ) {
    if (!this.privateKey || !this.publicKey) {
      throw new BadRequestException({
        success: false,
        error: "ImageKit is not configured",
        code: ERROR_CODES.INTERNAL_ERROR,
      });
    }

    if (!input.fileBase64 || !input.fileName || !input.mimeType) {
      throw new BadRequestException({
        success: false,
        error: "Invalid upload payload",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    if (input.size > FILE_UPLOAD.MAX_SIZE) {
      throw new BadRequestException({
        success: false,
        error: "File exceeds max upload size",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    if (!FILE_UPLOAD.ALLOWED_IMAGE_TYPES.includes(input.mimeType as any)) {
      throw new BadRequestException({
        success: false,
        error: "Unsupported image type",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    const { resolvedTenantId } = await this.assertEntityAccess(userId, {
      entityType: input.entityType,
      entityId:   input.entityId,
      tenantId:   input.tenantId,
    });

    const folder = this.resolveFolder(
      {
        entityType:      input.entityType,
        entityId:        input.entityId,
        pendingEntityId: input.pendingEntityId,
        tenantId:        resolvedTenantId ?? undefined,
        purpose:         input.purpose,
      } as GetUploadUrlInput,
      userId,
    );

    // Use the same signed multipart upload the browser uses (proven to work),
    // just executed here server-side. The SDK's upload helper was unreliable
    // on this network; a plain multipart POST mirrors the client path exactly.
    const expire = Math.floor(Date.now() / 1000) + 60 * 30;
    const token = randomUUID();
    const signature = createHmac("sha1", this.privateKey)
      .update(token + expire)
      .digest("hex");

    const buffer = Buffer.from(input.fileBase64, "base64");
    // Rebuild the form per attempt — the body is consumed once it's sent.
    const buildForm = () => {
      const form = new FormData();
      form.append("file", new Blob([buffer], { type: input.mimeType }), input.fileName);
      form.append("fileName", input.fileName);
      form.append("publicKey", this.publicKey);
      form.append("signature", signature);
      form.append("expire", String(expire));
      form.append("token", token);
      form.append("folder", folder);
      form.append("useUniqueFileName", "true");
      return form;
    };

    // The connection to upload.imagekit.io is intermittent on some networks
    // (UND_ERR_SOCKET / dropped TLS). Retry a few times — it usually catches a
    // good moment rather than failing the whole upload on the first drop.
    const MAX_ATTEMPTS = 3;
    let resp: Response | undefined;
    let lastDetail = "unknown";

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        resp = await fetch(
          "https://upload.imagekit.io/api/v1/files/upload",
          { method: "POST", body: buildForm(), signal: AbortSignal.timeout(45_000) },
        );
        break; // got an HTTP response (ok or not) — stop retrying the socket
      } catch (e: any) {
        // undici hides the reason as "fetch failed" — dig out the real cause.
        const cause = e?.cause;
        lastDetail =
          cause?.code ?? cause?.message ?? e?.name ?? e?.message ?? "unknown";
        if (attempt < MAX_ATTEMPTS) {
          this.logger.warn(
            `Server → ImageKit attempt ${attempt}/${MAX_ATTEMPTS} failed (${lastDetail}); retrying…`,
          );
          await new Promise((r) => setTimeout(r, 800 * attempt));
          continue;
        }
        this.logger.error(
          `Server → ImageKit fetch failed after ${MAX_ATTEMPTS} attempts: ${lastDetail} ` +
            `(this host's Node process cannot reach upload.imagekit.io — ` +
            `check proxy / firewall / antivirus TLS interception)`,
        );
        throw new BadRequestException({
          success: false,
          error: `Server could not reach the image host (${lastDetail})`,
          code: ERROR_CODES.INTERNAL_ERROR,
        });
      }
    }

    if (!resp) {
      throw new BadRequestException({
        success: false,
        error: "Server could not reach the image host",
        code: ERROR_CODES.INTERNAL_ERROR,
      });
    }

    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      this.logger.error(`ImageKit server upload failed: ${resp.status} ${text.slice(0, 300)}`);
      throw new BadRequestException({
        success: false,
        error: "Image host rejected the upload",
        code: ERROR_CODES.INTERNAL_ERROR,
      });
    }

    const uploaded = (await resp.json()) as {
      fileId: string; url: string; filePath: string;
      width?: number; height?: number; size?: number;
    };

    this.logger.log(`Server upload → ImageKit ok (folder=${folder})`);

    const createData: any = {
      fileId:     uploaded.fileId,
      url:        uploaded.url,
      filePath:   uploaded.filePath,
      width:      uploaded.width ?? null,
      height:     uploaded.height ?? null,
      size:       uploaded.size ?? input.size,
      mimeType:   input.mimeType,
      purpose:    input.purpose ?? "GALLERY",
      alt:        input.alt ?? null,
      uploadedBy: userId ?? null,
      sortOrder:  input.sortOrder ?? 0,
    };

    if (input.entityType === "USER")
      createData.userId = input.entityId ?? userId ?? null;
    if (input.entityType === "TENANT")
      createData.tenantId = input.entityId ?? resolvedTenantId ?? null;
    if (input.entityType === "PRODUCT")
      createData.productId = input.entityId ?? null;
    if (input.entityType === "CATEGORY")
      createData.categoryId = input.entityId ?? null;
    if (input.entityType === "REVIEW")
      createData.reviewId = input.entityId ?? null;
    if (input.entityType === "INGREDIENT")
      createData.ingredientId = input.entityId ?? null;

    const image = await this.prisma.$transaction(async (tx) => {
      if (input.purpose === "MAIN" && input.entityType && input.entityId) {
        await this.demoteExistingMainTx(tx, input.entityType, input.entityId);
      }
      return tx.image.create({ data: createData });
    });

    this.logger.log(`Image saved (server upload): fileId=${image.fileId}, id=${image.id}`);

    return {
      success: true,
      message: "Upload confirmed",
      media: image,
    };
  }

  // =========================================================
  // LIST
  // =========================================================
  async list(userId: string | undefined, query: any) {
    this.logger.debug(`Listing images for user=${userId}`);

    const where: any = {};

    if (query.entityType && query.entityId) {
      // Anyone with the entity id could otherwise enumerate every image
      // attached to that entity. Verify access first.
      await this.assertEntityAccess(userId, {
        entityType: query.entityType,
        entityId:   query.entityId,
      });

      if (query.entityType === "USER") where.userId = query.entityId;

      if (query.entityType === "TENANT") where.tenantId = query.entityId;

      if (query.entityType === "PRODUCT") where.productId = query.entityId;

      if (query.entityType === "CATEGORY") where.categoryId = query.entityId;

      if (query.entityType === "REVIEW") where.reviewId = query.entityId;

      if (query.entityType === "INGREDIENT")
        where.ingredientId = query.entityId;
    } else if (userId) {
      // No entity scope → only return what THIS user uploaded. The previous
      // behaviour matched on `uploadedBy = userId` which is correct; we
      // keep it but reject anonymous callers.
      where.uploadedBy = userId;
    } else {
      throw new UnauthorizedException({
        success: false,
        error: "Authentication required",
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }

    if (query.purpose) {
      where.purpose = query.purpose;
    }

    const data = await this.prisma.image.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    this.logger.debug(`Images returned: ${data.length}`);

    return {
      success: true,
      data,
    };
  }

  // =========================================================
  // DELETE
  // =========================================================
  async delete(userId: string | undefined, fileId?: string) {
    if (!userId) {
      throw new UnauthorizedException({
        success: false,
        error: "Authentication required",
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    if (!fileId) {
      throw new BadRequestException({
        success: false,
        error: "fileId is required",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    const image = await this.prisma.image.findUnique({
      where: { fileId },
    });

    if (!image) {
      this.logger.warn(`Delete failed: image not found fileId=${fileId}`);

      throw new NotFoundException({
        success: false,
        error: "Image not found",
        code: ERROR_CODES.NOT_FOUND,
      });
    }

    // Permission: original uploader can always delete; otherwise the caller
    // must be an active member of the tenant the image is attached to.
    // For USER-scoped images, only the user themselves can delete.
    const isUploader = image.uploadedBy === userId;

    if (!isUploader) {
      if (image.userId) {
        // Personal user image — only uploader (== that user) may delete.
        // Treat as not-found to avoid leaking existence.
        this.logger.warn(`Unauthorized delete attempt user=${userId} fileId=${fileId}`);
        throw new NotFoundException({
          success: false,
          error: "Image not found",
          code: ERROR_CODES.NOT_FOUND,
        });
      }

      const tenantId =
        image.tenantId ??
        (image.productId
          ? await this.lookupEntityTenant("PRODUCT", image.productId)
          : image.categoryId
          ? await this.lookupEntityTenant("CATEGORY", image.categoryId)
          : image.ingredientId
          ? await this.lookupEntityTenant("INGREDIENT", image.ingredientId)
          : image.reviewId
          ? await this.lookupEntityTenant("REVIEW", image.reviewId)
          : null);

      if (!tenantId) {
        // No tenant linkage AND not uploaded by this user → reject.
        this.logger.warn(`Unauthorized delete attempt user=${userId} fileId=${fileId}`);
        throw new NotFoundException({
          success: false,
          error: "Image not found",
          code: ERROR_CODES.NOT_FOUND,
        });
      }

      await this.assertActiveMember(userId, tenantId);
    }

    if (this.imagekit) {
      try {
        await this.imagekit.files.delete(image.fileId);

        this.logger.log(`Deleted from ImageKit fileId=${fileId}`);
      } catch (err) {
        this.logger.error(
          `ImageKit delete failed fileId=${fileId}`,
          err as any,
        );
      }
    }

    await this.prisma.image.delete({
      where: { id: image.id },
    });

    this.logger.log(`Deleted DB record imageId=${image.id}`);

    return {
      success: true,
      message: "Image deleted",
    };
  }

  // =========================================================
  // LINK ORPHAN IMAGES TO A NEWLY-CREATED ENTITY
  // =========================================================

  /**
   * Attach a batch of previously-uploaded images to an entity that didn't
   * exist when the upload happened. Used by the new-product flow: the user
   * uploads photos into the form before they hit "Create", which means the
   * Image rows are saved with `productId: null`. After `createProduct`
   * returns an id, the client calls this to link them.
   *
   * Auth:
   *  - caller must be an active member of the target tenant (the same
   *    membership check used for confirmUpload).
   *  - each image must already be uploaded by the same user (no cross-user
   *    image grabbing).
   *  - images must not already be linked to a DIFFERENT entity (idempotent
   *    re-linking to the same entity is allowed).
   */
  async linkToEntity(
    userId: string | undefined,
    input: {
      fileIds:    string[];
      entityType: string;
      entityId:   string;
    },
  ) {
    if (!userId) {
      throw new UnauthorizedException({
        success: false,
        error: "Authentication required",
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    if (!input.entityType || !input.entityId) {
      throw new BadRequestException({
        success: false,
        error: "entityType and entityId are required",
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }
    if (!Array.isArray(input.fileIds) || input.fileIds.length === 0) {
      return { success: true, linked: 0 };
    }

    await this.assertEntityAccess(userId, {
      entityType: input.entityType,
      entityId:   input.entityId,
    });

    const images = await this.prisma.image.findMany({
      where:  { fileId: { in: input.fileIds } },
      select: {
        id: true,
        fileId: true,
        uploadedBy: true,
        userId: true,
        tenantId: true,
        productId: true,
        categoryId: true,
        ingredientId: true,
        reviewId: true,
      },
    });

    const foreignKeyField =
      input.entityType === "PRODUCT"    ? "productId"
      : input.entityType === "CATEGORY"   ? "categoryId"
      : input.entityType === "INGREDIENT" ? "ingredientId"
      : input.entityType === "REVIEW"     ? "reviewId"
      : input.entityType === "TENANT"     ? "tenantId"
      : null;

    if (!foreignKeyField) {
      throw new BadRequestException({
        success: false,
        error: `Cannot link images to ${input.entityType}`,
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    }

    const idsToLink: string[] = [];
    for (const img of images) {
      if (img.uploadedBy && img.uploadedBy !== userId) {
        throw new ForbiddenException({
          success: false,
          error: "Cannot link an image uploaded by a different user",
          code: ERROR_CODES.FORBIDDEN,
        });
      }
      const currentLink = (img as any)[foreignKeyField] as string | null;
      if (currentLink && currentLink !== input.entityId) {
        throw new BadRequestException({
          success: false,
          error: "Image is already linked to a different entity",
          code: ERROR_CODES.VALIDATION_ERROR,
        });
      }
      idsToLink.push(img.id);
    }

    if (idsToLink.length === 0) {
      return { success: true, linked: 0 };
    }

    const result = await this.prisma.image.updateMany({
      where: { id: { in: idsToLink } },
      data:  { [foreignKeyField]: input.entityId },
    });

    this.logger.log(
      `Linked ${result.count} images to ${input.entityType}:${input.entityId} for user=${userId}`,
    );

    return { success: true, linked: result.count };
  }

  // =========================================================
  // OWNERSHIP / AUTH-Z
  // =========================================================

  /**
   * Authorises a media operation against the caller's user identity.
   * Returns the resolved tenantId that the upload/listing should be scoped to
   * (or null for purely personal user scopes like AVATAR).
   *
   * Throws on any of:
   *   - missing userId
   *   - user tries to act on a USER entity that isn't themselves
   *   - user is not an active member of the target tenant
   *   - tenant-scoped entity (PRODUCT/CATEGORY/INGREDIENT/REVIEW) belongs to a
   *     tenant the user isn't a member of
   *   - unscoped upload with no tenant + no entity (would dump into the global
   *     /mikrochop/uploads folder)
   */
  private async assertEntityAccess(
    userId: string | undefined,
    input: OwnershipInput,
  ): Promise<{ resolvedTenantId: string | null }> {
    if (!userId) {
      throw new UnauthorizedException({
        success: false,
        error: "Authentication required",
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }

    // USER scope: only allow self-uploads. entityId is the target user.
    if (input.entityType === "USER") {
      if (input.entityId && input.entityId !== userId) {
        throw new ForbiddenException({
          success: false,
          error: "Cannot upload to another user's profile",
          code: ERROR_CODES.FORBIDDEN,
        });
      }
      return { resolvedTenantId: null };
    }

    // TENANT scope: entityId IS the tenantId. Verify active membership.
    if (input.entityType === "TENANT") {
      const targetTenantId = input.entityId ?? input.tenantId;
      if (!targetTenantId) {
        throw new BadRequestException({
          success: false,
          error: "tenantId is required for TENANT uploads",
          code: ERROR_CODES.VALIDATION_ERROR,
        });
      }
      await this.assertActiveMember(userId, targetTenantId);
      return { resolvedTenantId: targetTenantId };
    }

    // Tenant-scoped resource (PRODUCT/CATEGORY/INGREDIENT/REVIEW).
    if (
      input.entityType &&
      (TENANT_SCOPED_ENTITIES as readonly string[]).includes(input.entityType)
    ) {
      // If entityId is provided, derive tenantId from the entity itself and
      // ignore whatever the client claimed in input.tenantId — never trust it.
      let resolvedTenantId: string | null = null;

      if (input.entityId) {
        resolvedTenantId = await this.lookupEntityTenant(
          input.entityType as TenantScopedEntity,
          input.entityId,
        );
        if (!resolvedTenantId) {
          throw new NotFoundException({
            success: false,
            error: `${input.entityType} not found`,
            code: ERROR_CODES.NOT_FOUND,
          });
        }
      } else if (input.tenantId) {
        // New-resource flow: no entityId yet (e.g. uploading product images
        // before the product is created). Use the client-supplied tenantId
        // and verify the caller is a member.
        resolvedTenantId = input.tenantId;
      } else {
        // Fallback: confirmUpload is two HTTP calls away from upload-url, and
        // older clients (or stripped-DTO gateways) may not forward tenantId.
        // If the caller has exactly one tenant they could possibly be
        // targeting, infer it instead of bouncing them with a 400. Owner
        // tenants (via Tenant.ownerId) count too — same safety net as getMe.
        const candidates = await this.findCallerTenantIds(userId);
        if (candidates.length === 1) {
          resolvedTenantId = candidates[0];
          this.logger.debug(
            `Inferred tenantId=${resolvedTenantId} for user=${userId} (no entityId / tenantId supplied)`,
          );
        } else if (candidates.length === 0) {
          throw new BadRequestException({
            success: false,
            error: "You are not a member of any tenant",
            code: ERROR_CODES.VALIDATION_ERROR,
          });
        } else {
          throw new BadRequestException({
            success: false,
            error: "Multiple tenants — specify tenantId or entityId",
            code: ERROR_CODES.VALIDATION_ERROR,
          });
        }
      }

      await this.assertActiveMember(userId, resolvedTenantId);
      return { resolvedTenantId };
    }

    // Unknown / unscoped: only allow if explicitly tenant-targeted.
    if (input.tenantId) {
      await this.assertActiveMember(userId, input.tenantId);
      return { resolvedTenantId: input.tenantId };
    }

    throw new BadRequestException({
      success: false,
      error: "Upload must be scoped to a user, tenant, or tenant-owned entity",
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }

  /**
   * Returns the de-duplicated set of tenantIds this user could possibly be
   * acting on — active memberships AND owned tenants. Used by
   * assertEntityAccess as a fallback when the client didn't supply a tenantId
   * (e.g. the new-product flow that uploads images before the product exists,
   * or a gateway whose DTO stripped the field).
   */
  private async findCallerTenantIds(userId: string): Promise<string[]> {
    const [memberships, owned] = await Promise.all([
      this.prisma.tenantMember.findMany({
        where:  { userId, status: "ACTIVE" },
        select: { tenantId: true },
      }),
      this.prisma.tenant.findMany({
        where:  { ownerId: userId },
        select: { id: true },
      }),
    ]);

    const set = new Set<string>();
    for (const m of memberships) set.add(m.tenantId);
    for (const t of owned) set.add(t.id);
    return [...set];
  }

  private async assertActiveMember(userId: string, tenantId: string): Promise<void> {
    const member = await this.prisma.tenantMember.findUnique({
      where:  { tenantId_userId: { tenantId, userId } },
      select: { status: true, role: true },
    });

    if (!member || member.status !== "ACTIVE") {
      // Owner safety net: if the user owns the tenant via Tenant.ownerId but
      // their membership row is missing/inactive (legacy data — see
      // diagnose-tenant.mjs), still permit. This mirrors the same safety net
      // in auth-service's getMe.
      const owned = await this.prisma.tenant.findFirst({
        where:  { id: tenantId, ownerId: userId },
        select: { id: true },
      });
      if (owned) return;

      throw new ForbiddenException({
        success: false,
        error: "You are not an active member of this tenant",
        code: ERROR_CODES.FORBIDDEN,
      });
    }
  }

  private async lookupEntityTenant(
    entityType: TenantScopedEntity,
    entityId: string,
  ): Promise<string | null> {
    switch (entityType) {
      case "PRODUCT":
        return (
          (
            await this.prisma.product.findUnique({
              where:  { id: entityId },
              select: { tenantId: true },
            })
          )?.tenantId ?? null
        );
      case "CATEGORY":
        return (
          (
            await this.prisma.category.findUnique({
              where:  { id: entityId },
              select: { tenantId: true },
            })
          )?.tenantId ?? null
        );
      case "INGREDIENT":
        return (
          (
            await this.prisma.ingredient.findUnique({
              where:  { id: entityId },
              select: { tenantId: true },
            })
          )?.tenantId ?? null
        );
      case "REVIEW":
        return (
          (
            await this.prisma.review.findUnique({
              where:  { id: entityId },
              select: { tenantId: true },
            })
          )?.tenantId ?? null
        );
    }
  }

  // =========================================================
  // HELPERS
  // =========================================================
  // Tenant-centric ImageKit layout — every store's media stays together:
  //
  //   /mikrochop/tenants/{tenantId}/logo
  //   /mikrochop/tenants/{tenantId}/cover
  //   /mikrochop/tenants/{tenantId}/products/{productId}
  //   /mikrochop/tenants/{tenantId}/categories/{categoryId}
  //   /mikrochop/tenants/{tenantId}/ingredients/{ingredientId}
  //   /mikrochop/tenants/{tenantId}/reviews/{reviewId}
  //   /mikrochop/tenants/{tenantId}/users/{userId}
  //
  // When the entity doesn't exist yet (e.g. the new-product flow uploads
  // before the product id is known) the image lands in the parent collection
  // folder (…/products) instead of a per-entity subfolder. Folders are fixed
  // at upload time, so this only affects newly uploaded media.
  private resolveFolder(
    input: GetUploadUrlInput,
    uploadedByUserId?: string,
  ): string {
    if (input.folder) return input.folder;

    const root = "/mikrochop";
    // Namespace everything under the tenant when we have one; otherwise fall
    // back to a global bucket (e.g. a marketplace customer's avatar).
    const base = input.tenantId ? `${root}/tenants/${input.tenantId}` : root;

    // collection, or collection/{id} when the id is known.
    const sub = (collection: string, id?: string) =>
      `${base}/${id ? `${collection}/${id}` : collection}`;

    switch (input.entityType) {
      case "TENANT": {
        const dir =
          input.purpose === "LOGO"
            ? "logo"
            : input.purpose === "COVER"
              ? "cover"
              : "branding";
        return `${base}/${dir}`;
      }

      // entityId for existing entities; pendingEntityId for the new-* flows that
      // reserve the id up front so the file lands in the right per-entity folder.
      case "PRODUCT":    return sub("products",    input.entityId ?? input.pendingEntityId);
      case "CATEGORY":   return sub("categories",  input.entityId ?? input.pendingEntityId);
      case "INGREDIENT": return sub("ingredients", input.entityId ?? input.pendingEntityId);
      case "REVIEW":     return sub("reviews",     input.entityId ?? input.pendingEntityId);
      case "USER":       return sub("users", input.entityId ?? uploadedByUserId);

      default:           return `${base}/uploads`;
    }
  }

  // Demote any existing MAIN images for an entity inside an open transaction
  // so the create that follows can land in the same atomic write. Use the
  // Prisma TransactionClient type from the namespace to stay schema-safe.
  private async demoteExistingMainTx(
    tx: Parameters<Parameters<typeof this.prisma.$transaction>[0]>[0],
    entityType: string,
    entityId: string,
  ) {
    const where: any = { purpose: "MAIN" };

    if (entityType === "USER") where.userId = entityId;
    if (entityType === "TENANT") where.tenantId = entityId;
    if (entityType === "PRODUCT") where.productId = entityId;
    if (entityType === "CATEGORY") where.categoryId = entityId;
    if (entityType === "REVIEW") where.reviewId = entityId;
    if (entityType === "INGREDIENT") where.ingredientId = entityId;

    await tx.image.updateMany({
      where,
      data: { purpose: "GALLERY" },
    });
  }

  async health(): Promise<{ status: 'operational' | 'down'; latency: string | null }> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'operational', latency: `${Date.now() - start}ms` };
    } catch {
      return { status: 'down', latency: null };
    }
  }
}
