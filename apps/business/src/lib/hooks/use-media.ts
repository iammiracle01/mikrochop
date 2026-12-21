import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import {
  ImagePurpose,
  MediaEntityType,
  SavedMedia,
  uploadMediaDirect,
  uploadProductImage,
} from '@/lib/api/media';

export function useUploadMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMediaDirect,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['media', variables.entityType, variables.entityId],
      });
    },
  });
}

export function useUploadProductImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadProductImage,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['media', 'PRODUCT', variables.productId],
      });

      queryClient.invalidateQueries({
        queryKey: ['product', variables.productId],
      });

      queryClient.invalidateQueries({
        queryKey: ['products'],
      });
    },
  });
}

export function useMediaList(params: {
  entityType?: MediaEntityType;
  entityId?: string;
  purpose?: ImagePurpose;
}) {
  return useQuery({
    queryKey: ['media', params.entityType, params.entityId, params.purpose],
    enabled: !params.entityType || !!params.entityId,
    queryFn: async () => {
      const { data } = await api.get<{ data: SavedMedia[] }>('/media', {
        params,
      });

      return data.data;
    },
  });
}