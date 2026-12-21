import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap, catchError, throwError } from 'rxjs';

const SENSITIVE_KEYS = ['password', 'token', 'secret', 'otp', 'pin', 'cvv', 'ssn'];

function maskData(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data;

  return Object.fromEntries(
    Object.entries(data as Record<string, unknown>).map(([k, v]) => [
      k,
      SENSITIVE_KEYS.includes(k.toLowerCase()) ? '***' : v,
    ]),
  );
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('RabbitMQ');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const pattern = context.getHandler().name;
    const raw     = context.switchToRpc().getData();
    const data    = maskData(raw);
    const now     = Date.now();

    this.logger.log(`→ [${pattern}] payload: ${JSON.stringify(data)}`);

    return next.handle().pipe(
      tap((result) => {
        const ms = Date.now() - now;
        this.logger.log(
          `← [${pattern}] 200 OK +${ms}ms` +
          (result !== undefined ? ` | result: ${JSON.stringify(maskData(result))}` : ''),
        );
      }),
      catchError((err) => {
        const ms     = Date.now() - now;
        const status = err?.status ?? err?.statusCode ?? 500;
        const msg    = err?.message ?? 'Internal error';

        this.logger.error(`← [${pattern}] ${status} ${msg} +${ms}ms`);

        return throwError(() => err);
      }),
    );
  }
}