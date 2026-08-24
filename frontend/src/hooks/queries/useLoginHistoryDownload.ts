// import { useMemo } from 'react';

// import { AxiosInstance } from 'axios';
// import {
//     ILoginHistoryDownload,
//     IUserDetails,
//     PaginationPanelForLoginHistory,
// } from '../../types/foodTypes';

// import { useLoginHistory } from './useLoginHistory';

// import { useUsersInclSuperuserInfiniteScrolling } from './useUsersInclSuperuserInfiniteScrolling';

// export const useLoginHistoryDownload = (
//     axiosPrivate: AxiosInstance,
//     params: PaginationPanelForLoginHistory,
//     debouncedUserSearch: string,
//     token: string
// ) => {
//     const historyQf = useLoginHistory(axiosPrivate, params, token);
//     const usersInclSuperuserQf = useUsersInclSuperuserInfiniteScrolling(
//         axiosPrivate,
//         debouncedUserSearch,
//         token
//     );
//     console.log('usersInclSuperuserQf', usersInclSuperuserQf);
//     const isLoading = historyQf.isLoading || usersInclSuperuserQf.isLoading;
//     const isFetching = historyQf.isFetching || usersInclSuperuserQf.isFetching;
//     const isError = historyQf.isError || usersInclSuperuserQf.isError;
//     const isSuccess = historyQf.isSuccess && usersInclSuperuserQf.isSuccess;

//     const formattedData: ILoginHistoryDownload = useMemo(() => {
//         if (!historyQf.data || !usersInclSuperuserQf.data) return null;

//         return {
//             ...historyQf.data,
//             results: historyQf.data.results,
//             usersQf: usersInclSuperuserQf.data.usersQf || ([] as IUserDetails[]),
//             activities: usersInclSuperuserQf.data.activities || [],
//         };
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [isLoading, historyQf.data]);

//     return {
//         data: formattedData,
//         isLoading,
//         isSuccess,
//         isError,
//         isFetching,
//     };
// };
