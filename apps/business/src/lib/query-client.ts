import { QueryClient } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

export function createAppQueryClient(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime:            5 * 60_000,
        gcTime:               30 * 60_000,
        refetchOnWindowFocus: false,
        retry:                1,
        retryDelay:           1_000,
      },
    },
  });

  if (typeof window !== 'undefined') {
    const persister = createAsyncStoragePersister({
      storage:     window.localStorage,
      key:         'mikrochop-query-cache',
      serialize:   (data) => JSON.stringify({ v: 3, ...data }),
      deserialize: (str)  => {
        try {
          const parsed = JSON.parse(str);
          if (parsed.v !== 3) {
            return { clientState: { queries: [], mutations: [] } };
          }
          return parsed;
        } catch {
          return { clientState: { queries: [], mutations: [] } };
        }
      },
    });

    persistQueryClient({
      queryClient,
      persister,
      maxAge: 30 * 60_000,
    });
  }

  return queryClient;
}