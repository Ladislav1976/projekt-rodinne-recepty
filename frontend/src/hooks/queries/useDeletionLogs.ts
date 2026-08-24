import { useQuery } from '@tanstack/react-query';
import { getDataPrivateParams } from '../use-get';
import { AxiosInstance } from 'axios';
import { PaginationPanelForDeletionLogs } from '../../types/foodTypes';

export const useDeletionLogs = (
    axiosPrivate: AxiosInstance,
    params: PaginationPanelForDeletionLogs,
    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['deletion-logs', params, token],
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
