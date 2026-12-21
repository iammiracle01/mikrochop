export interface JwtPayload {
  sub: string;
  /** Null for phone-first marketplace users who haven't added an email yet. */
  email: string | null;
  role: string;
  adminRole?: string | null;
  jti: string;
}

export interface JwtRefreshPayload extends JwtPayload {
  sid: string; 
}