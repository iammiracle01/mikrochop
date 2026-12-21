import { LoginInput } from "../schemas/auth.schema";

export type LoginPayload = LoginInput & {
  ipAddress?: string;
  userAgent?: string;
};
export interface OAuthLoginPayload {
    provider: 'GOOGLE';
    providerId: string;
    email: string;
    firstName?: string; 
    lastName?: string; 
    avatar?: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface RefreshTokensPayload {
    userId: string;
    sessionId: string;
    ipAddress?: string;
    userAgent?: string;
}

