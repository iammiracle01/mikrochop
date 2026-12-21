import { ClientProxy }             from '@nestjs/microservices';
import { RequestTimeoutException } from '@nestjs/common';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
import { handleRpcError }          from './rpc-error.helper';

export const DEFAULT_RPC_TIMEOUT = 30_000;

/**
 * Send a message to a microservice via RabbitMQ with:
 * - Timeout (prevents infinite hangs / unacked messages)
 * - RPC error mapping (converts microservice errors to HTTP exceptions)
 *
 * @param client   - The injected ClientProxy
 * @param pattern  - Message pattern (e.g. AUTH_PATTERNS.LOGIN)
 * @param payload  - Data to send
 * @param ms       - Timeout in milliseconds (default 20s)
 */
export function rpc<T = any>(
  client:   ClientProxy,
  pattern:  string,
  payload:  Record<string, any>,
  ms        = DEFAULT_RPC_TIMEOUT,
): Promise<T> {
  return firstValueFrom<T>(
    client.send<T>(pattern, payload).pipe(timeout(ms)),
  ).catch((err: unknown) => {
    if (err instanceof TimeoutError) {
      throw new RequestTimeoutException(
        `Service did not respond within ${ms / 1_000}s. Please try again.`,
      );
    }
    return handleRpcError(err);
  });
}