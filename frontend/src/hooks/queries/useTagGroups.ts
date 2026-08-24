import { AxiosInstance } from 'axios';
import { getDataPrivate } from '../use-get';
import { useQuery } from '@tanstack/react-query';
export const useTagGroups = (axiosPrivate: AxiosInstance, isSaving: boolean, token: string) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['tagGroups', token],
        queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
        enabled: !isSaving,
        retry: 3,
        retryDelay: 1000,
        placeholderData: (previousData) => previousData,
    });
};
