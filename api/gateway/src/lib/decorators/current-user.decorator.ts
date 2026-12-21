import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
    (data: string | undefined, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        const user = request.user;
        return data ? user?.[data] : user;
    },
);


export const CurrentMember = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    const context = {
      tenantId:   request.tenantId,
      memberId:   request.memberId,
      tenantRole: request.tenantRole,
    };

    if (!data) return context;
    return context[data as keyof typeof context];
  },
);