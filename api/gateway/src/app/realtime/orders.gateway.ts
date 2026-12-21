import { Inject } from '@nestjs/common';
import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ClientProxy } from '@nestjs/microservices';
import { AUTH_SERVICE, TENANT_SERVICE, AUTH_PATTERNS, TENANT_PATTERNS } from '@mikrochop/shared';
import { rpc } from '../../lib/helpers/rpc-helper';

type OrderEvent = { type: 'created' | 'status' | 'cancelled'; orderId: string; status?: string };

/**
 * Realtime order events for the Kitchen Display / POS terminals.
 * Clients connect with their access token, then `join` a tenant room (after a
 * membership check). The gateway controllers push events here on order changes.
 */
@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class OrdersGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;

  constructor(
    @Inject(AUTH_SERVICE)   private readonly authClient:   ClientProxy,
    @Inject(TENANT_SERVICE) private readonly tenantClient: ClientProxy,
  ) {}

  async handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string) ||
      (client.handshake.headers?.authorization as string)?.replace(/^Bearer\s+/i, '');
    if (!token) return client.disconnect();

    try {
      const res: any = await rpc(this.authClient, AUTH_PATTERNS.INTERNAL_VALIDATE_TOKEN, { token });
      const userId = res?.id ?? res?.userId ?? res?.sub ?? res?.user?.id;
      if (!userId || res?.status === 'ERROR') return client.disconnect();
      client.data.userId = userId;
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { tenantId?: string }) {
    const userId = client.data.userId as string | undefined;
    const tenantId = body?.tenantId;
    if (!userId || !tenantId) return { ok: false };

    // Only let a user subscribe to a tenant they belong to.
    const member: any = await rpc(this.tenantClient, TENANT_PATTERNS.MEMBER_GET_BY_USER, { tenantId, userId }).catch(() => null);
    if (!member || member.status === 'ERROR') return { ok: false };

    // Leave any previously joined tenant rooms, then join this one.
    for (const room of client.rooms) if (room.startsWith('tenant:')) client.leave(room);
    client.join(`tenant:${tenantId}`);
    return { ok: true };
  }

  /** Push an order event to everyone watching a tenant. */
  emitOrder(tenantId: string, event: OrderEvent) {
    if (!this.server) return;
    this.server.to(`tenant:${tenantId}`).emit('order', event);
  }
}
