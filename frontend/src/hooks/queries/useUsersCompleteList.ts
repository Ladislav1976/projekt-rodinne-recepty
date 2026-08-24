import { AxiosInstance } from 'axios';
import { getDataPrivateParams } from '../use-get';
import { useQuery } from '@tanstack/react-query';
import { PaginationPanelForUsers } from '../../types/foodTypes';

export const useUsersCompleteList = (
    axiosPrivate: AxiosInstance,
    params: PaginationPanelForUsers,
    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['users-complete', params, token],
        queryFn: ({ queryKey, signal }) =>
            getDataPrivateParams(axiosPrivate, queryKey, params, signal),
        placeholderData: (previousData) => previousData,
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 5 * 60 * 1000,
        refetchOnMount: true,
    });
};
