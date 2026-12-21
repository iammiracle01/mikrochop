import type {
  FastifyReply,
  FastifyRequest,
  } from 'fastify';
import type { CookieSerializeOptions } from '@fastify/cookie';


export interface CookieReplyMethods {
  setCookie(
    name: string,
    value: string,
    options?: CookieSerializeOptions,
  ): this;
  clearCookie(
    name: string,
    options?: CookieSerializeOptions,
  ): this;
  unsignCookie(value: string): {
    valid: boolean;
    renew: boolean;
    value: string | null;
  };
}

// ─── User Types ───────────────────────────────────────────────────────────────

export interface RequestUser {
  id: string;
  email: string;
  role: string;
  adminRole?: string;
  tokenId?: string;    
  sessionId?: string;
  memberId?: string;  
}

export interface TenantContext {
  tenantId:   string;
  memberId:   string;
  tenantRole: string;
}
// ─── App Types ────────────────────────────────────────────────────────────────

export type AppRequest = FastifyRequest<{
  Headers: Record<string, string>;
}> & {
  user: RequestUser;
  tenantId?:   string;    
  memberId?:   string;     
  tenantRole?: string;   
  cookies: Record<string, string>;
  unsignCookie(value: string): {
    valid: boolean;
    renew: boolean;
    value: string | null;
  };
};


export type AppReply = FastifyReply & CookieReplyMethods;