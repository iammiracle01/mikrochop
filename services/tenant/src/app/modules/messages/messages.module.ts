import { Module } from '@nestjs/common';
import { MessagesController } from './messages.controller';
import { MessagesService }    from './messages.service';
import { TenantModule }       from '../tenant/tenant.module';

@Module({ imports: [TenantModule], controllers: [MessagesController], providers: [MessagesService] })
export class MessagesModule {}
