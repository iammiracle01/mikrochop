import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { FastifyRequest, FastifyReply } from 'fastify';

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
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx    = context.switchToHttp();
    const req    = ctx.getRequest<FastifyRequest>();
    const res    = ctx.getResponse<FastifyReply>();
    const { method, url, body, query, ip } = req;
    const now    = Date.now();

    const maskedBody  = maskData(body as Record<string, unknown>);
    const maskedQuery = maskData(query as Record<string, unknown>);

    const hasBody  = body  && Object.keys(body  as object).length > 0;
    const hasQuery = query && Object.keys(query as object).length > 0;

    this.logger.log(
      `→ ${method} ${url}` +
      (hasQuery ? ` | query: ${JSON.stringify(maskedQuery)}` : '') +
      (hasBody  ? ` | body: ${JSON.stringify(maskedBody)}`  : '') +
      ` | ip: ${ip}`,
    );

    return next.handle().pipe(
      tap((result) => {
        const ms = Date.now() - now;
        this.logger.log(
          `← ${method} ${url} ${res.statusCode} +${ms}ms` +
          (result !== undefined ? ` | res: ${JSON.stringify(maskData(result))}` : ''),
        );
      }),
      catchError((err) => {
        const ms     = Date.now() - now;
        const status = err?.status ?? err?.statusCode ?? 500;
        const msg    = err?.message ?? 'Internal error';

        this.logger.error(`← ${method} ${url} ${status} ${msg} +${ms}ms`);

        return throwError(() => err);
      }),
    );
  }
}