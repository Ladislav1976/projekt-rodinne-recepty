import { useQuery } from '@tanstack/react-query';
import { getDataPrivateParams } from '../use-get';
import { AxiosInstance } from 'axios';
import { TContainer } from '../../types/foodTypes';

export const useFoods = (axiosPrivate: AxiosInstance, params: TContainer, token: string) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['foodsList', params, token],
        queryFn: ({ queryKey, signal }) =>
            getDataPrivateParams(axiosPrivate, queryKey, params, signal),
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 10 * (60 * 1000),
        gcTime: 15 * (60 * 1000),
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        placeholderData: (previousData) => previousData,
    });
};
