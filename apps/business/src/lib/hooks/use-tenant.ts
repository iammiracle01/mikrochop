'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast }                       from 'sonner';
import { useAuthStore }                from '../stores/auth-store';
import { authApi }                     from '../api/auth-api';
import { tenantApi }                   from '../api/tenant-api';
import { getAuthError }                from './use-auth';
import type { CreateTenantInput }      from '@mikrochop/shared';
import { useRouter } from "next/navigation";

export function useCreateTenant() {
  const router      = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTenantInput) =>
      tenantApi.create(data),

    onSuccess: async (response) => {
      const tenant = response.tenant;

      try {
        const me = await authApi.getMe();
        useAuthStore.getState().setMe(me);
        queryClient.setQueryData(['auth', 'me'], me);

        // Set the newly created tenant as active
        useAuthStore.getState().setActiveTenant(tenant.id);

        await queryClient.prefetchQuery({
          queryKey: ['tenant', tenant.id, 'bootstrap'],
          queryFn:  () => tenantApi.getBootstrap(tenant.id),
          staleTime: 10 * 60_000,
        });
      } catch { /* non-critical — dashboard layout retries */ }

      toast.success(`${tenant.name} is ready!`);
      router.push('/dashboard');
    },

    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });
}

export function useCheckSlug() {
  return useMutation({
    mutationFn: (slug: string) => tenantApi.checkSlug(slug),
  });
}
