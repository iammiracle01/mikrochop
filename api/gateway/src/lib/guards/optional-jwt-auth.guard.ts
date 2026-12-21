import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Optional JWT auth: if a valid access token is present, the user is attached
 * to the request; if not, the request still proceeds (no 401). Used on public
 * endpoints that behave differently for signed-in users — e.g. placing a
 * storefront order, where a logged-in customer is linked to the tenant's CRM
 * while guests can still order anonymously.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest(_err: any, user: any) {
    return user || null;
  }
}
