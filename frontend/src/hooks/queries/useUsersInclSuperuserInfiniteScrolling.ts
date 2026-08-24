import { AxiosInstance } from 'axios';
import { getDataPrivateInfiniteScrolling } from '../use-get';
import { InfiniteData, useInfiniteQuery } from '@tanstack/react-query';
import { IUsersExSuperuserPages, IUsersInclSuperuserPages } from '../../types/foodTypes';

export const useUsersInclSuperuserInfiniteScrolling = (
    axiosPrivate: AxiosInstance,
    debouncedUserSearch: string,
    token: string
) => {
    return useInfiniteQuery<
        IUsersExSuperuserPages,
        Error,
        InfiniteData<IUsersInclSuperuserPages>,
        ['users-incl-superuser', string, string],
        number
        // eslint-disable-next-line @tanstack/query/exhaustive-deps
    >({
        queryKey: ['users-incl-superuser', debouncedUserSearch, token],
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
