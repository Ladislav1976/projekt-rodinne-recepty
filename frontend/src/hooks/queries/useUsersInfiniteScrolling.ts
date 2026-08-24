import { AxiosInstance } from 'axios';
import { getDataPrivateInfiniteScrolling } from '../use-get';
import { InfiniteData, useInfiniteQuery } from '@tanstack/react-query';
import { IAuth, IUsersExSuperuserPages } from '../../types/foodTypes';

export const useUsersExclSuperuserInfiniteScrolling = (
    axiosPrivate: AxiosInstance,
    debouncedUserSearch: string,
    auth: IAuth | null
) => {
    const token = auth?.accessToken || '';

    return useInfiniteQuery<
        IUsersExSuperuserPages,
        Error,
        InfiniteData<IUsersExSuperuserPages>,
        ['users-ex-superuser', string, string],
        number
        // eslint-disable-next-line @tanstack/query/exhaustive-deps
    >({
        queryKey: ['users-ex-superuser', debouncedUserSearch, token],
        queryFn: ({ queryKey, signal, pageParam }) =>
            getDataPrivateInfiniteScrolling(
                axiosPrivate,
                queryKey,
                pageParam,
                debouncedUserSearch,
                signal
            ),
        initialPageParam: 1,
        getNextPageParam: (lastPage, allPages) => {
            if (lastPage.currentPage < lastPage.TotalNumOfPages) {
                return lastPage.currentPage + 1;
            }
            return undefined;
        },
        enabled: !!token,
        retry: 3,
        retryDelay: 1000,
        staleTime: 5 * 60 * 1000,
    });
};
