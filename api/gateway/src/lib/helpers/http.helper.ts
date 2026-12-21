
import { AUTH_ERROR_MESSAGES, AUTH_ERROR_CODES } from "@mikrochop/shared";
import { HttpException, ConflictException, UnauthorizedException, HttpStatus, BadRequestException } from "@nestjs/common";

export function toHttpException(code: string, fallbackMessage: string): HttpException {
  const message = AUTH_ERROR_MESSAGES[code as keyof typeof AUTH_ERROR_MESSAGES]
    ?? fallbackMessage;

  switch (code) {
    case AUTH_ERROR_CODES.EMAIL_EXISTS:
    case AUTH_ERROR_CODES.USERNAME_TAKEN:
    case AUTH_ERROR_CODES.PHONE_EXISTS:
    case AUTH_ERROR_CODES.PHONE_IN_USE:
    case AUTH_ERROR_CODES.PROVIDER_CONFLICT:
      return new ConflictException(message);

    case AUTH_ERROR_CODES.INVALID_CREDENTIALS:
    case AUTH_ERROR_CODES.ACCOUNT_BANNED:
    case AUTH_ERROR_CODES.ACCOUNT_SUSPENDED:
    case AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED:
    case AUTH_ERROR_CODES.TOKEN_INVALID:
    case AUTH_ERROR_CODES.TOKEN_EXPIRED:
    case AUTH_ERROR_CODES.OAUTH_CODE_INVALID:
      return new UnauthorizedException(message);

    case AUTH_ERROR_CODES.RATE_LIMITED:
    case AUTH_ERROR_CODES.TOO_MANY_ATTEMPTS:
    case AUTH_ERROR_CODES.COOLDOWN_ACTIVE:
      return new HttpException(
        { statusCode: 429, message },
        HttpStatus.TOO_MANY_REQUESTS,
      );

    default:
      return new BadRequestException(message);
  }
}