import { AxiosInstance } from 'axios';
import { getDataPrivate } from '../use-get';
import { useQuery } from '@tanstack/react-query';
export const useSocMedia = (axiosPrivate: AxiosInstance, isSaving: boolean, token: string) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['soc-media', token],
        queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
        enabled: !isSaving,
        placeholderData: (previousData) => previousData,
        retry: 3,
        retryDelay: 1000,
        staleTime: 10 * (60 * 1000),
        gcTime: 15 * (60 * 1000),
        refetchOnMount: true,
    });
};
