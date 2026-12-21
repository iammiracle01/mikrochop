// app/dashboard/products/[id]/edit/page.tsx
"use client";

/**
 * Edit product — same shape as /new (2-column with sticky right sidebar).
 *
 * Pre-populates from useProduct. Field changes are tracked locally and
 * persisted on submit via useUpdateProduct.
 *
 * Image management is live (not deferred to save):
 *  - Add: uploadMedia with entityId = productId so the row is linked on confirm
 *  - Remove: api.delete(/media/{fileId}) immediately
 *  - Reorder / set MAIN: tracked locally; sent as part of the update payload
 *    so the backend's reorderImages step updates purpose + sortOrder
 */

import { useState, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Plus,
  Loader2,
  X,
  Star,
  ImageIcon,
  ChevronDown,
  Check,
  ArrowLeft,
  AlertTriangle,
  Trash2,
  Save,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import type { SavedMedia } from "@/lib/api/media";
import { api } from "@/lib/api/client";
import { useUploadMedia } from "@/lib/hooks/use-media";
import { useProductImages } from "@/lib/hooks/use-product-images";
import {
  useBootstrapCategories,
  useProduct,
  useUpdateProduct,
  useDeleteProduct,
} from "@/lib/hooks/use-dashboard";

import { ImageUploadDropzone } from "@/components/image-dropzone";

import type {
  AvailableDay,
  Product,
  ProductStatus,
} from "../../_components/product-primitives";
import { isValidStatus } from "../../_components/product-primitives";
import { EditSkeleton } from "./_components/edit-skeleton";

// ─── Form state ─────────────────────────────────────────────────────────────

export interface VariantItem {
  id?: string;
  name: string;
  price: string;
  sku: string;
  calories: string;
  prepTime: string;
  sortOrder: number;
  isActive: boolean;
  isNew?: boolean;
  isDeleted?: boolean;
}

export interface IngredientItem {
  linkId?: string;
  ingredientId: string;
  ingredientName: string;
  unit: string;
  quantity: string;
  isNew?: boolean;
  isDeleted?: boolean;
}

export interface FormState {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  status: ProductStatus;
  isAvailable: boolean;
  isFeatured: boolean;
  prepTime: string;
  calories: string;
  spiceLevel: number;
  availableFrom: string;
  availableUntil: string;
  availableDays: AvailableDay[];
  sortOrder: string;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  isHalal: boolean;
  isKosher: boolean;
  allergens: string[];
  variants: VariantItem[];
  ingredients: IngredientItem[];
  images: SavedMedia[];
}

// Aliases used by sub-components
export type VariantFormItem = VariantItem;
export type IngredientFormItem = IngredientItem;

const STATUS_OPTIONS: { value: ProductStatus; label: string; description: string }[] = [
  { value: "ACTIVE",       label: "Active",       description: "Live and orderable." },
  { value: "OUT_OF_STOCK", label: "Out of stock", description: "Shown but not orderable." },
  { value: "SEASONAL",     label: "Seasonal",     description: "Available during periods." },
  { value: "INACTIVE",     label: "Archived",     description: "Hidden from marketplace." },
];

const DIETARY_FLAGS: { key: keyof FormState; label: string; description: string }[] = [
  { key: "isVegetarian", label: "Vegetarian",  description: "No meat" },
  { key: "isVegan",      label: "Vegan",       description: "No animal products" },
  { key: "isGlutenFree", label: "Gluten-free", description: "No gluten" },
  { key: "isHalal",      label: "Halal",       description: "Islamic dietary" },
  { key: "isKosher",     label: "Kosher",      description: "Jewish dietary" },
];

const COMMON_ALLERGENS = [
  "Milk", "Eggs", "Fish", "Shellfish", "Tree nuts", "Peanuts", "Wheat", "Soy", "Sesame",
];

const SPICE_LEVELS = [
  { value: 0, label: "None" },
  { value: 1, label: "Mild" },
  { value: 2, label: "Medium" },
  { value: 3, label: "Hot" },
  { value: 4, label: "Very hot" },
];

const DAYS: { key: AvailableDay; label: string }[] = [
  { key: "MON", label: "Mon" },
  { key: "TUE", label: "Tue" },
  { key: "WED", label: "Wed" },
  { key: "THU", label: "Thu" },
  { key: "FRI", label: "Fri" },
  { key: "SAT", label: "Sat" },
  { key: "SUN", label: "Sun" },
];

function buildInitial(p: Product, images: SavedMedia[]): FormState {
  return {
    name:           p.name ?? "",
    description:    p.description ?? "",
    categoryId:     (p as any).category?.id ?? (p as any).categoryId ?? "",
    price:          p.price != null ? String(p.price) : "",
    compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : "",
    costPrice:      p.costPrice != null ? String(p.costPrice) : "",
    status:         isValidStatus(p.status) ? (p.status as ProductStatus) : "ACTIVE",
    isAvailable:    p.isAvailable !== false,
    isFeatured:     p.isFeatured === true,
    prepTime:       p.prepTime != null ? String(p.prepTime) : "",
    calories:       p.calories != null ? String(p.calories) : "",
    spiceLevel:     p.spiceLevel ?? 0,
    availableFrom:  p.availableFrom ?? "",
    availableUntil: p.availableUntil ?? "",
    availableDays:  (p.availableDays ?? []) as AvailableDay[],
    sortOrder:      p.sortOrder != null ? String(p.sortOrder) : "0",
    isVegetarian:   p.isVegetarian ?? false,
    isVegan:        p.isVegan ?? false,
    isGlutenFree:   p.isGlutenFree ?? false,
    isHalal:        p.isHalal ?? false,
    isKosher:       p.isKosher ?? false,
    allergens:      p.allergens ?? [],
    variants: ((p as any).variants ?? []).map((v: any) => ({
      id:        v.id,
      name:      v.name ?? "",
      price:     v.price != null ? String(v.price) : "",
      sku:       v.sku ?? "",
      calories:  v.calories != null ? String(v.calories) : "",
      prepTime:  v.prepTime != null ? String(v.prepTime) : "",
      sortOrder: v.sortOrder ?? 0,
      isActive:  v.isActive !== false,
    })),
    ingredients: ((p as any).ingredients ?? []).map((g: any) => ({
      linkId:         g.id,
      ingredientId:   g.ingredient?.id ?? g.ingredientId ?? "",
      ingredientName: g.ingredient?.name ?? "",
      unit:           g.ingredient?.unit ?? "",
      quantity:       g.quantity != null ? String(g.quantity) : "",
    })),
    images,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════════════

export default function EditProductPage() {
  const router    = useRouter();
  const params    = useParams();
  const productId = String(params?.id ?? "");

  const { data: product, isLoading, error, refetch } = useProduct(productId) as {
    data:      Product | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const { images: serverImages, isLoading: imagesLoading } = useProductImages(
    productId,
    product?.imageUrl,
  );

  const categories    = useBootstrapCategories() ?? [];
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const uploadMedia   = useUploadMedia();

  const [form, setForm] = useState<FormState | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Initialise form when product + images are loaded
  useEffect(() => {
    if (product && !form) {
      // Filter fake fallback rows from useProductImages
      const realImages = (serverImages ?? []).filter((i: any) => i.id && i.id !== "fallback");
      setForm(buildInitial(product, realImages));
    }
  }, [product, serverImages, form]);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  // ── Image handlers ────────────────────────────────────────────────────
  const handleUploadImage = async (file: File) => {
    if (!form) return;
    setSubmitError(null);
    try {
      setUploadProgress(0);
      const result = await uploadMedia.mutateAsync({
        file,
        entityType: "PRODUCT",
        entityId:   productId,    // ← attaches immediately (product exists)
        purpose:    form.images.length === 0 ? "MAIN" : "GALLERY",
        sortOrder:  form.images.length,
        onProgress: (p) => setUploadProgress(p),
      });
      set("images", [...form.images, result.media]);
    } catch (err: any) {
      setSubmitError(err?.message ?? "Upload failed");
    } finally {
      setUploadProgress(null);
    }
  };

  const removeImage = async (fileId: string) => {
    if (!form) return;
    // Optimistic local remove
    set("images", form.images.filter((x) => x.fileId !== fileId));
    try {
      setDeletingId(fileId);
      await api.delete(`/media/${fileId}`);
    } catch {
      // Best-effort. Image already removed locally.
    } finally {
      setDeletingId(null);
    }
  };

  const setMainImage = (fileId: string) => {
    if (!form) return;
    set(
      "images",
      form.images.map((img) => ({
        ...img,
        purpose:
          img.fileId === fileId
            ? "MAIN"
            : img.purpose === "MAIN"
              ? "GALLERY"
              : img.purpose,
      })),
    );
  };

  // ── Allergen handlers ──────────────────────────────────────────────────
  const toggleAllergen = (label: string) => {
    if (!form) return;
    set(
      "allergens",
      form.allergens.includes(label)
        ? form.allergens.filter((a) => a !== label)
        : [...form.allergens, label],
    );
  };

  // ── Variant / ingredient handlers ──────────────────────────────────────
  const addVariant = () => {
    if (!form) return;
    set("variants", [
      ...form.variants,
      {
        name: "", price: "", sku: "", calories: "", prepTime: "",
        sortOrder: form.variants.length, isActive: true, isNew: true,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<VariantItem>) => {
    if (!form) return;
    set(
      "variants",
      form.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    );
  };

  const removeVariant = (idx: number) => {
    if (!form) return;
    const v = form.variants[idx];
    if (v.isNew) {
      // never persisted — drop locally
      set("variants", form.variants.filter((_, i) => i !== idx));
    } else {
      // mark for soft-delete in payload
      set(
        "variants",
        form.variants.map((x, i) =>
          i === idx ? { ...x, isDeleted: true } : x,
        ),
      );
    }
  };

  const addIngredient = () => {
    if (!form) return;
    set("ingredients", [
      ...form.ingredients,
      { ingredientId: "", ingredientName: "", unit: "", quantity: "", isNew: true },
    ]);
  };

  const updateIngredient = (idx: number, patch: Partial<IngredientItem>) => {
    if (!form) return;
    set(
      "ingredients",
      form.ingredients.map((g, i) => (i === idx ? { ...g, ...patch } : g)),
    );
  };

  const removeIngredient = (idx: number) => {
    if (!form) return;
    const g = form.ingredients[idx];
    if (g.isNew) {
      set("ingredients", form.ingredients.filter((_, i) => i !== idx));
    } else {
      set(
        "ingredients",
        form.ingredients.map((x, i) =>
          i === idx ? { ...x, isDeleted: true } : x,
        ),
      );
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────
  const canSubmit =
    !!form &&
    form.name.trim().length > 0 &&
    form.price.trim().length > 0 &&
    parseFloat(form.price) > 0 &&
    !updateProduct.isPending;

  const handleSubmit = () => {
    if (!form || !canSubmit) return;
    setSubmitError(null);

    const hasExplicitMain = form.images.some((img) => img.purpose === "MAIN");
    const imagesPayload = form.images.map((img, idx) => ({
      fileId:    img.fileId,
      purpose:   (img.purpose === "MAIN" || (!hasExplicitMain && idx === 0)
        ? "MAIN"
        : "GALLERY") as "MAIN" | "GALLERY",
      sortOrder: idx,
    }));

    const deletedVariantIds = form.variants
      .filter((v) => v.isDeleted && !v.isNew && v.id)
      .map((v) => v.id!);

    const variantsPayload = form.variants
      .filter((v) => !v.isDeleted && !(v.isNew && v.isDeleted))
      .map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        name:      v.name.trim(),
        price:     parseFloat(v.price || "0"),
        sortOrder: v.sortOrder,
        isActive:  v.isActive,
        ...(v.sku.trim() ? { sku: v.sku.trim() } : {}),
        ...(v.calories ? { calories: parseInt(v.calories, 10) } : {}),
        ...(v.prepTime ? { prepTime: parseInt(v.prepTime, 10) } : {}),
      }));

    const deletedIngredientIds = form.ingredients
      .filter((g) => g.isDeleted && !g.isNew && g.linkId)
      .map((g) => g.linkId!);

    const ingredientsPayload = form.ingredients
      .filter((g) => !g.isDeleted && g.ingredientId && g.quantity)
      .map((g) => ({
        ingredientId: g.ingredientId,
        quantity:     parseFloat(g.quantity),
      }));

    updateProduct.mutate(
      {
        productId,
        data: {
          name:         form.name.trim(),
          price:        parseFloat(form.price),
          status:       form.status,
          isAvailable:  form.isAvailable,
          isFeatured:   form.isFeatured,
          isVegetarian: form.isVegetarian,
          isVegan:      form.isVegan,
          isGlutenFree: form.isGlutenFree,
          isHalal:      form.isHalal,
          isKosher:     form.isKosher,
          allergens:    form.allergens,
          sortOrder:    form.sortOrder ? parseInt(form.sortOrder, 10) : 0,
          ...(form.categoryId ? { categoryId: form.categoryId } : {}),
          ...(form.description.trim() ? { description: form.description.trim() } : { description: "" }),
          ...(form.compareAtPrice ? { compareAtPrice: parseFloat(form.compareAtPrice) } : {}),
          ...(form.costPrice ? { costPrice: parseFloat(form.costPrice) } : {}),
          ...(form.prepTime ? { prepTime: parseInt(form.prepTime, 10) } : {}),
          ...(form.calories ? { calories: parseInt(form.calories, 10) } : {}),
          spiceLevel:   form.spiceLevel,
          ...(form.availableFrom ? { availableFrom: form.availableFrom } : {}),
          ...(form.availableUntil ? { availableUntil: form.availableUntil } : {}),
          availableDays: form.availableDays,
          ...(variantsPayload.length > 0 ? { variants: variantsPayload } : {}),
          ...(deletedVariantIds.length > 0 ? { deletedVariantIds } : {}),
          ...(ingredientsPayload.length > 0 ? { ingredients: ingredientsPayload } : {}),
          ...(deletedIngredientIds.length > 0 ? { deletedIngredientIds } : {}),
          ...(imagesPayload.length > 0 ? { images: imagesPayload } : {}),
        } as any,
      },
      {
        onSuccess: () => {
          router.push(`/dashboard/products/${productId}`);
        },
        onError: (e: any) => {
          setSubmitError(e?.message ?? "Could not update product");
        },
      },
    );
  };

  const handleDelete = () => {
    deleteProduct.mutate({ productId } as any, {
      onSuccess: () => router.push("/dashboard/products"),
    });
  };

  // ── Loading / error ────────────────────────────────────────────────────
  if (isLoading || imagesLoading || !form) return <EditSkeleton />;

  if (error || !product) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Couldn't load product
        </p>
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <RefreshCw size={12} /> Try again
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard/products")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  // Derived
  const priceNum = parseFloat(form.price || "0");
  const costNum  = parseFloat(form.costPrice || "0");
  const margin   = priceNum > 0 && costNum > 0
    ? Math.round(((priceNum - costNum) / priceNum) * 100)
    : null;

  const activeDietLabels = DIETARY_FLAGS
    .filter((d) => form[d.key])
    .map((d) => d.label);

  const requirements = [
    { label: "Name",               ok: form.name.trim().length > 0, required: true  },
    { label: "Price > 0",          ok: priceNum > 0,                required: true  },
    { label: "At least one photo", ok: form.images.length > 0,      required: false },
    { label: "Category selected",  ok: form.categoryId !== "",      required: false },
    { label: "Description added",  ok: form.description.trim().length > 0, required: false },
    { label: "Cost price set",     ok: costNum > 0,                 required: false },
  ];

  // ═════════════════════════════════════════════════════════════════════════
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-7">
        <button
          type="button"
          onClick={() => router.push(`/dashboard/products/${productId}`)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          Back to product
        </button>

        <button
          type="button"
          onClick={() => setDeleteConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete product
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Editing
        </p>
        <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          {form.name || product.name || "Untitled product"}
        </h1>
        <p className="mt-2 text-[13px] text-text-secondary max-w-md leading-relaxed">
          Changes save when you click "Save changes" at the bottom. Image
          uploads and deletions persist immediately.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        {/* ── MAIN COLUMN ─────────────────────────────────────────── */}
        <div className="min-w-0">

      {/* ── 01. Basics ──────────────────────────────────────────── */}
      <FormSection number="01" title="Basics">
        <Field label="Name" required>
          <input
            type="text"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Jollof Rice with Beef"
            maxLength={120}
            className={inputCls}
          />
          <CharCount value={form.name.length} max={120} />
        </Field>

        <Field label="Description">
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="What makes this dish special?"
            rows={3}
            maxLength={500}
            className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
          />
          <CharCount value={form.description.length} max={500} />
        </Field>

        <Field label="Category">
          <Select
            value={form.categoryId}
            onChange={(v) => set("categoryId", v)}
            placeholder="Choose a category…"
            options={[
              { value: "", label: "No category" },
              ...categories.map((c: any) => ({ value: c.id, label: c.name })),
            ]}
          />
        </Field>
      </FormSection>

      {/* ── 02. Photos ──────────────────────────────────────────── */}
      <FormSection number="02" title="Photos" subtitle="Live updates — uploads and deletions persist immediately.">
        <ImageUploadDropzone
          value={null}
          disabled={uploadMedia.isPending}
          uploadProgress={uploadProgress}
          onChange={handleUploadImage}
        />

        {form.images.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-4">
            {form.images.map((image, idx) => {
              const isMain = image.purpose === "MAIN" || (idx === 0 && !form.images.some((i) => i.purpose === "MAIN"));
              const isDeleting = deletingId === image.fileId;
              return (
                <div
                  key={image.fileId}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border bg-sunken aspect-square",
                    isMain ? "border-text-primary/40 ring-1 ring-text-primary/20" : "border-border-subtle",
                  )}
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />

                  {isMain && (
                    <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/95 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-primary border border-border-subtle">
                      <Star size={9} strokeWidth={2.5} className="fill-text-primary" />
                      Main
                    </div>
                  )}

                  <div className="absolute inset-0 flex items-end justify-between gap-1 p-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-black/40 to-transparent">
                    {!isMain ? (
                      <button
                        type="button"
                        onClick={() => setMainImage(image.fileId)}
                        className="inline-flex items-center gap-1 rounded-full bg-background/95 backdrop-blur-sm border border-border-subtle px-2 py-1 text-[10px] font-semibold text-text-primary hover:bg-background transition-colors"
                      >
                        <Star size={9} strokeWidth={2.25} />
                        Set as main
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(image.fileId)}
                      disabled={isDeleting}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border border-border-subtle text-critical hover:bg-critical hover:text-background transition-colors disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <Trash2 size={11} strokeWidth={2.25} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </FormSection>

      {/* ── 03. Pricing ─────────────────────────────────────────── */}
      <FormSection number="03" title="Pricing">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Selling price" required>
            <PriceInput value={form.price} onChange={(v) => set("price", v)} />
          </Field>
          <Field label="Compare-at price">
            <PriceInput value={form.compareAtPrice} onChange={(v) => set("compareAtPrice", v)} />
            <p className="text-[10.5px] text-text-disabled mt-1">Shown crossed-out</p>
          </Field>
          <Field label="Cost price">
            <PriceInput value={form.costPrice} onChange={(v) => set("costPrice", v)} />
            <p className="text-[10.5px] text-text-disabled mt-1">Internal · for margin</p>
          </Field>
        </div>

        {margin !== null && (
          <div className="mt-4 flex items-center gap-2 text-[12px]">
            <span className="text-text-tertiary">Margin</span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                margin >= 30 ? "text-growth" : margin >= 10 ? "text-text-primary" : "text-critical",
              )}
            >
              {margin}%
            </span>
            <span className="text-text-disabled">
              ({formatCurrency(priceNum - costNum)} per item)
            </span>
          </div>
        )}
      </FormSection>

      {/* ── 04. Prep & timing ───────────────────────────────────── */}
      <FormSection number="04" title="Prep & timing" optional>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Prep time">
            <UnitInput value={form.prepTime} onChange={(v) => set("prepTime", v)} unit="min" />
          </Field>
          <Field label="Calories">
            <UnitInput value={form.calories} onChange={(v) => set("calories", v)} unit="kcal" />
          </Field>
          <Field label="Spice level">
            <Select
              value={String(form.spiceLevel)}
              onChange={(v) => set("spiceLevel", Number(v))}
              options={SPICE_LEVELS.map((s) => ({ value: String(s.value), label: s.label }))}
            />
          </Field>
          <Field label="Sort order">
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => set("sortOrder", e.target.value)}
              min={0}
              className={inputCls}
            />
          </Field>
        </div>

        <div className="mt-6 pt-6 border-t border-border-subtle space-y-4">
          <div>
            <p className="text-[12px] font-semibold text-text-primary">Availability window</p>
            <p className="text-[11px] text-text-tertiary mt-0.5">
              Leave empty for always available.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="From">
              <input
                type="time"
                value={form.availableFrom}
                onChange={(e) => set("availableFrom", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Until">
              <input
                type="time"
                value={form.availableUntil}
                onChange={(e) => set("availableUntil", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Days">
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const active = form.availableDays.includes(d.key);
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() =>
                      set(
                        "availableDays",
                        active
                          ? form.availableDays.filter((x) => x !== d.key)
                          : [...form.availableDays, d.key],
                      )
                    }
                    className={cn(
                      "inline-flex h-8 items-center px-3 rounded-full text-[11.5px] font-semibold transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
      </FormSection>

      {/* ── 05. Dietary & allergens ─────────────────────────────── */}
      <FormSection number="05" title="Dietary & allergens" optional>
        <div>
          <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2.5">
            Dietary
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DIETARY_FLAGS.map((d) => {
              const active = !!form[d.key];
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => set(d.key, !active as any)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                    active
                      ? "border-text-primary/30 bg-card"
                      : "border-border-subtle bg-card hover:bg-hover",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 mt-0.5 items-center justify-center rounded-md border shrink-0 transition-colors",
                      active ? "border-text-primary bg-primary" : "border-border-default",
                    )}
                  >
                    {active && <Check size={10} strokeWidth={3} className="text-primary-foreground" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-text-primary">{d.label}</p>
                    <p className="text-[10.5px] text-text-tertiary mt-0.5">{d.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2.5">
            Allergens to disclose
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_ALLERGENS.map((a) => {
              const active = form.allergens.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAllergen(a)}
                  className={cn(
                    "inline-flex items-center gap-1 h-8 px-3 rounded-full text-[11.5px] font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  {a}
                  {active && <X size={10} strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </div>
      </FormSection>

      {/* ── 06. Variants ────────────────────────────────────────── */}
      <FormSection number="06" title="Variants" optional>
        {form.variants.filter((v) => !v.isDeleted).length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-5 py-8 text-center">
            <p className="text-[12.5px] text-text-tertiary">No variants yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {form.variants.map((v, idx) =>
              v.isDeleted ? null : (
                <div key={idx} className="rounded-xl border border-border-subtle bg-card p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) => updateVariant(idx, { name: e.target.value })}
                        placeholder="Name (e.g. Small)"
                        className={cn(inputCls, "col-span-2")}
                      />
                      <PriceInput value={v.price} onChange={(value) => updateVariant(idx, { price: value })} />
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                        placeholder="SKU"
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-disabled hover:text-critical hover:bg-critical/10 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
        <button
          type="button"
          onClick={addVariant}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
        >
          <Plus size={12} strokeWidth={2.5} />
          Add variant
        </button>
      </FormSection>

      {/* ── 07. Ingredients ─────────────────────────────────────── */}
      <FormSection number="07" title="Ingredients" optional>
        {form.ingredients.filter((g) => !g.isDeleted).length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-5 py-8 text-center">
            <p className="text-[12.5px] text-text-tertiary">No ingredients yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {form.ingredients.map((g, idx) =>
              g.isDeleted ? null : (
                <div key={idx} className="rounded-xl border border-border-subtle bg-card p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 grid grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={g.ingredientName}
                        onChange={(e) => updateIngredient(idx, { ingredientName: e.target.value })}
                        placeholder="Ingredient"
                        className={inputCls}
                      />
                      <input
                        type="number"
                        value={g.quantity}
                        onChange={(e) => updateIngredient(idx, { quantity: e.target.value })}
                        placeholder="Qty"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={g.unit}
                        onChange={(e) => updateIngredient(idx, { unit: e.target.value })}
                        placeholder="Unit"
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-disabled hover:text-critical hover:bg-critical/10 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
        <button
          type="button"
          onClick={addIngredient}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
        >
          <Plus size={12} strokeWidth={2.5} />
          Add ingredient
        </button>
      </FormSection>

      {/* Submit error */}
      {submitError && (
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-4 py-3">
          <AlertTriangle size={13} className="text-critical mt-0.5 shrink-0" />
          <p className="text-[12px] text-critical leading-relaxed">{submitError}</p>
        </div>
      )}

        </div>
        {/* /MAIN COLUMN */}

        {/* ── SIDEBAR ─────────────────────────────────────────────── */}
        <aside className="lg:sticky lg:top-20 space-y-5">

          {/* Visibility */}
          <SidebarBlock title="How it appears">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-disabled mb-2">
              Status
            </p>
            <div className="space-y-1.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = form.status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => set("status", opt.value)}
                    className={cn(
                      "flex items-start gap-2.5 w-full rounded-lg border px-3 py-2 text-left transition-colors",
                      active
                        ? "border-text-primary/30 bg-card"
                        : "border-border-subtle bg-card hover:bg-hover",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 mt-0.5 items-center justify-center rounded-full border-2 shrink-0 transition-colors",
                        active ? "border-text-primary" : "border-border-default",
                      )}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-text-primary">{opt.label}</p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">{opt.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-border-subtle space-y-2">
              <ToggleRow
                active={form.isAvailable}
                title={form.isAvailable ? "Visible on menu" : "Hidden draft"}
                description={form.isAvailable ? "Customers can see this." : "Hidden, will not show."}
                onChange={(v) => set("isAvailable", v)}
              />
              <ToggleRow
                active={form.isFeatured}
                title={form.isFeatured ? "Featured" : "Standard listing"}
                description={form.isFeatured ? "Promoted on marketplace." : "Regular position."}
                onChange={(v) => set("isFeatured", v)}
              />
            </div>
          </SidebarBlock>

          {/* Preview */}
          <SidebarBlock title="Preview">
            <div className="overflow-hidden rounded-xl border border-border-subtle bg-card">
              <div className="aspect-[4/5] bg-sunken relative">
                {form.images.length > 0 ? (
                  <img
                    src={form.images.find((i) => i.purpose === "MAIN")?.url ?? form.images[0].url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-text-disabled gap-1.5">
                    <ImageIcon size={16} strokeWidth={1.5} />
                    <p className="text-[10.5px] font-semibold text-text-tertiary">No photo</p>
                  </div>
                )}
                {form.isFeatured && (
                  <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/95 backdrop-blur-sm border border-border-subtle px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-text-primary">
                    <Star size={8} strokeWidth={2.5} className="fill-text-primary" />
                    Featured
                  </div>
                )}
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={cn(
                      "text-[12px] font-semibold leading-tight truncate",
                      form.name.trim() ? "text-text-primary" : "text-text-disabled italic",
                    )}
                  >
                    {form.name.trim() || "Product name…"}
                  </p>
                  <p className="text-[12px] font-bold tabular-nums text-text-primary shrink-0">
                    {priceNum > 0 ? formatCurrency(priceNum) : "₦—"}
                  </p>
                </div>
                <p className="text-[10px] text-text-tertiary">
                  {form.status === "ACTIVE" && form.isAvailable
                    ? "Active"
                    : form.status === "OUT_OF_STOCK"
                      ? "Out of stock"
                      : form.status === "SEASONAL"
                        ? "Seasonal"
                        : "Hidden"}
                </p>
              </div>
            </div>
          </SidebarBlock>

          {/* Summary */}
          <SidebarBlock title="Summary">
            <dl className="text-[11.5px] space-y-1.5">
              <SummaryRow label="Photos" value={String(form.images.length)} />
              <SummaryRow label="Variants" value={String(form.variants.filter((v) => !v.isDeleted).length)} />
              <SummaryRow label="Ingredients" value={String(form.ingredients.filter((g) => !g.isDeleted).length)} />
              {activeDietLabels.length > 0 && (
                <SummaryRow label="Dietary" value={activeDietLabels.join(", ")} />
              )}
              {form.allergens.length > 0 && (
                <SummaryRow label="Allergens" value={`${form.allergens.length} listed`} />
              )}
            </dl>
          </SidebarBlock>

          {/* Requirements */}
          <SidebarBlock title="Requirements">
            <ul className="space-y-1.5">
              {requirements.map((r) => (
                <li key={r.label} className="flex items-center gap-2 text-[11.5px]">
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded-full border shrink-0",
                      r.ok
                        ? "bg-growth border-growth"
                        : r.required
                          ? "bg-card border-critical/40"
                          : "bg-card border-border-default",
                    )}
                  >
                    {r.ok && <Check size={8} strokeWidth={3} className="text-growth-foreground" />}
                  </span>
                  <span className={cn(r.ok ? "text-text-secondary line-through" : "text-text-primary")}>
                    {r.label}
                  </span>
                  {!r.required && (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-disabled ml-auto">
                      Optional
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </SidebarBlock>

        </aside>
      </div>

      {/* Bottom action bar */}
      <div className="mt-10 pt-5 border-t border-border-subtle flex items-center justify-between gap-3 sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 pb-5 z-20">
        <p className="text-[11px] text-text-disabled hidden sm:block">
          {canSubmit ? "Ready to save changes." : "Add a name and price > 0 to save."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push(`/dashboard/products/${productId}`)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors",
              canSubmit ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {updateProduct.isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} strokeWidth={2.5} />
            )}
            Save changes
          </button>
        </div>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={form.name || product.name || "this product"}
          isDeleting={deleteProduct.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// FORM PRIMITIVES
// ═══════════════════════════════════════════════════════════════════════════

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function FormSection({
  number, title, subtitle, optional, children,
}: {
  number: string; title: string; subtitle?: string; optional?: boolean; children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border-subtle py-8 first-of-type:border-t-0 first-of-type:pt-0">
      <header className="flex items-baseline gap-4 mb-5">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-[18px] font-extrabold leading-tight tracking-tight text-text-primary">
              {title}
            </h2>
            {optional && (
              <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-disabled">
                Optional
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[12px] text-text-tertiary mt-1 leading-relaxed">{subtitle}</p>
          )}
        </div>
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
        {label}
        {required && <span className="ml-1 text-critical">*</span>}
      </span>
      {children}
    </label>
  );
}

function CharCount({ value, max }: { value: number; max: number }) {
  return (
    <p className={cn("text-[10.5px] tabular-nums mt-1 text-right", value > max * 0.9 ? "text-critical" : "text-text-disabled")}>
      {value}/{max}
    </p>
  );
}

function PriceInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-semibold text-text-tertiary pointer-events-none">₦</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "0.00"}
        min={0}
        step="0.01"
        className={cn(inputCls, "pl-7 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none")}
      />
    </div>
  );
}

function UnitInput({ value, onChange, unit }: { value: string; onChange: (v: string) => void; unit: string }) {
  return (
    <div className="relative">
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={0}
        className={cn(inputCls, "pr-12 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none")}
      />
      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-text-disabled pointer-events-none">{unit}</span>
    </div>
  );
}

function Select({
  value, onChange, options, placeholder,
}: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, "pr-9 appearance-none cursor-pointer")}
      >
        {placeholder && value === "" && (
          <option value="" disabled>{placeholder}</option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
    </div>
  );
}

function ToggleRow({
  active, title, description, onChange,
}: {
  active: boolean; title: string; description: string; onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!active)}
      className={cn(
        "flex items-center justify-between gap-3 w-full rounded-xl border bg-card px-4 py-3 text-left transition-colors",
        active ? "border-text-primary/30" : "border-border-subtle hover:bg-hover",
      )}
    >
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-text-primary">{title}</p>
        <p className="text-[11px] text-text-tertiary mt-0.5">{description}</p>
      </div>
      <span className={cn("relative h-5 w-9 rounded-full transition-colors shrink-0", active ? "bg-primary" : "bg-border-default")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all", active ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );
}

function SidebarBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">{title}</h3>
      {children}
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-text-tertiary shrink-0">{label}</dt>
      <dd className="text-text-primary text-right truncate">{value}</dd>
    </div>
  );
}

function DeleteConfirm({
  name, isDeleting, onCancel, onConfirm,
}: {
  name: string; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">Delete this product?</h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be moved to trash.
          Existing orders won't be affected, but customers will no longer be able to order it.
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background hover:bg-critical/90 transition-colors disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} strokeWidth={2.25} />}
            Delete product
          </button>
        </div>
      </div>
    </>
  );
}
