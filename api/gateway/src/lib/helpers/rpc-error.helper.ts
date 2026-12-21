import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

interface RpcErrorPayload {
  statusCode: number;
  message:    string;
  error:      string;
}

/**
 * Converts the structured error payload from a microservice
 * back into the correct NestJS HTTP exception.
 *
 * Usage:
 *   const result = await firstValueFrom(client.send(...)).catch(handleRpcError);
 */
export function handleRpcError(err: unknown): never {
  // RabbitMQ wraps the error — unwrap it
  const payload = extractPayload(err);

  if (!payload) {
    throw new HttpException('Service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
  }

  const { statusCode, message } = payload;

  switch (statusCode) {
    case 400: throw new BadRequestException(message);
    case 401: throw new UnauthorizedException(message);
    case 403: throw new ForbiddenException(message);
    case 404: throw new NotFoundException(message);
    case 409: throw new ConflictException(message);
    default:  throw new HttpException(message, statusCode ?? 500);
  }
}

function extractPayload(err: unknown): RpcErrorPayload | null {
  if (!err || typeof err !== 'object') return null;

  const e = err as Record<string, any>;

  // RabbitMQ RpcException wraps error in .error or .message
  const inner = e['error'] ?? e['message'] ?? e;

  if (typeof inner === 'object' && inner !== null && 'statusCode' in inner) {
    return inner as RpcErrorPayload;
  }

  // Sometimes the payload is JSON stringified
  if (typeof inner === 'string') {
    try {
      const parsed = JSON.parse(inner);
      if ('statusCode' in parsed) return parsed as RpcErrorPayload;
    } catch {
      // not JSON
    }
  }

  return null;
}