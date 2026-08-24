import { AxiosInstance } from 'axios';
import { getDataPrivateID } from '../use-get';
import { useQuery } from '@tanstack/react-query';

export const useUser = (
    ID: string,
    isSaving: boolean,
    axiosPrivate: AxiosInstance,
    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['users-complete', ID, token],
        queryFn: ({ queryKey, signal }) =>
            getDataPrivateID(axiosPrivate, queryKey, undefined, signal),
        placeholderData: (previousData) => previousData,
        enabled: !!token && !!ID && !isSaving,
        retry: 3,
        retryDelay: 1000,
        staleTime: 5 * 60 * 1000,
    });
};
