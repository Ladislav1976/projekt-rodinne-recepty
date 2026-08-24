import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 10,

            retry: (failureCount, error: any) => {
                if (error?.response?.status === 500 || failureCount < 3) {
                    return true;
                }
                return false;
            },
            retryDelay: 1000,
        },
    },
});
