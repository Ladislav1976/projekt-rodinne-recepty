import { getDataPrivateID } from '../use-get';
import { useQuery } from '@tanstack/react-query';
import { AxiosInstance } from 'axios';
export const useFood = (
    ID: number,
    axiosPrivate: AxiosInstance,
    isSaving: boolean,
    params: { is_deleted: boolean },
    token: string
) => {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    return useQuery({
        queryKey: ['foods', ID, params, token],
        queryFn: ({ queryKey, signal }) => getDataPrivateID(axiosPrivate, queryKey, params, signal),
        enabled: !isSaving && !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 10 * (60 * 1000),
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        placeholderData: (previousData) => previousData,
    });
};
