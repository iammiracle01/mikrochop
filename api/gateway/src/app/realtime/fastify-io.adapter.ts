import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';

/**
 * Fastify-aware Socket.IO adapter.
 *
 * The stock `IoAdapter` captures `app.getHttpServer()`, which on Fastify hands
 * back the Fastify *instance* — not a Node `http.Server` — so engine.io's
 * `server.listeners('request')` throws "server.listeners is not a function" at
 * startup. We instead attach Socket.IO to the raw Node server exposed at
 * `fastifyInstance.server`, which is valid by the time the adapter builds the
 * IO server during `app.listen()`. Fastify and Socket.IO then share one server.
 */
export class FastifyIoAdapter extends IoAdapter {
  constructor(private readonly app: NestFastifyApplication) {
    super(app);
  }

  override createIOServer(_port: number, options?: ServerOptions): Server {
    const httpServer = this.app.getHttpAdapter().getInstance().server;
    return new Server(httpServer, {
      cors: { origin: true, credentials: true },
      ...options,
    });
  }
}
