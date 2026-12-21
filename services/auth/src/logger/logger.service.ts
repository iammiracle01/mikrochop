import {
  Inject,
  Injectable,
  LoggerService as NestLoggerService,
  Optional,
} from '@nestjs/common';
import pino from 'pino';

@Injectable()
export class AppLogger implements NestLoggerService {
  private logger: pino.Logger;

  constructor(@Optional() @Inject('LOGGER_CONTEXT') context?: string) {
    this.logger = pino({
      name: context || 'Mikrochop',
      level: process.env['LOG_LEVEL'] || 'info',
      ...(process.env['NODE_ENV'] === 'development' && {
        transport: { target: 'pino-pretty', options: { colorize: true } },
      }),
    });
  }

  log(message: string, ...args: unknown[]) {
    this.logger.info(args.length ? { args } : {}, message);
  }

  error(message: string, trace?: string, ...args: unknown[]) {
    this.logger.error({ trace, ...(args.length && { args }) }, message);
  }

  warn(message: string, ...args: unknown[]) {
    this.logger.warn(args.length ? { args } : {}, message);
  }

  debug(message: string, ...args: unknown[]) {
    this.logger.debug(args.length ? { args } : {}, message);
  }

  verbose(message: string, ...args: unknown[]) {
    this.logger.trace(args.length ? { args } : {}, message);
  }
}