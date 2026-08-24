import { AxiosInstance } from 'axios';
import { getDataPrivateParams } from '../use-get';
import { useQuery } from '@tanstack/react-query';
import { PaginationPanelForLoginHistory } from '../../types/foodTypes';
export const useLoginHistory = (
    axiosPrivate: AxiosInstance,
    params: PaginationPanelForLoginHistory,
    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['login-history', params, token],
        queryFn: ({ queryKey, signal }) =>
            getDataPrivateParams(axiosPrivate, queryKey, params, signal),
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 0,
        refetchOnMount: true,
        placeholderData: (previousData) => previousData,
    });
};
