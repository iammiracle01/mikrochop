import {
  Catch,
  RpcExceptionFilter,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';

/**
 * Catches ALL exceptions in a microservice handler and converts them
 * into a structured error payload that the gateway can deserialize.
 *
 * Without this, NestJS microservices send raw untyped error objects
 * that the gateway can't map back to proper HTTP status codes.
 */
@Catch()
export class AllExceptionsFilter implements RpcExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): Observable<never> {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message    = 'Internal server error';
    let error      = 'INTERNAL_ERROR';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const r = response as Record<string, any>;
        message = r['message'] ?? message;
        error   = r['error']   ?? error;
      }

      error = this.getErrorCode(statusCode, exception);

    } else if (exception instanceof Error) {
      if (exception.message?.includes('Operation has timed out')) {
        statusCode = HttpStatus.REQUEST_TIMEOUT;
        message    = 'Database operation timed out. Please try again.';
        error      = 'DB_TIMEOUT';
        this.logger.warn(`DB timeout: ${exception.message.slice(0, 120)}`);
      } else {
        message = exception.message;
        this.logger.error(`Unhandled error: ${exception.message}`, exception.stack);
      }
    }

    return throwError(() =>
      new RpcException({ statusCode, message, error }),
    );
  }

  private getErrorCode(statusCode: number, exception: HttpException): string {
    const name = exception.constructor.name;

    const map: Record<string, string> = {
      NotFoundException:            'NOT_FOUND',
      BadRequestException:          'BAD_REQUEST',
      UnauthorizedException:        'UNAUTHORIZED',
      ForbiddenException:           'FORBIDDEN',
      ConflictException:            'CONFLICT',
      UnprocessableEntityException: 'UNPROCESSABLE',
    };

    return map[name] ?? `HTTP_${statusCode}`;
  }
}