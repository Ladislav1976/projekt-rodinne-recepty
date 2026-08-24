import { useQuery } from '@tanstack/react-query';
import { getDataPrivate } from '../use-get';
import { AxiosInstance } from 'axios';

export const useFoodsFiltersData = (
    axiosPrivate: AxiosInstance,

    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['foodsList-filters-data', token],
        queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 10 * (60 * 1000),
        gcTime: 15 * (60 * 1000),
        refetchOnMount: true,
        placeholderData: (previousData) => previousData,
    });
};
