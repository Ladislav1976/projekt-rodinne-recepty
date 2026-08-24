import { AxiosInstance } from 'axios';
import qs from 'qs';
import {
    PaginationPanelForDeletionLogs,
    PaginationPanelForLoginHistory,
    PaginationPanelForUsers,
    TContainer,
} from '../types/foodTypes';

export async function getDataPrivate(
    axiosPrivate: AxiosInstance,
    queryKey: string[],
    signal?: AbortSignal
) {
    const res = await axiosPrivate.get(`${queryKey[0]}/`, { signal });
    return res.data;
}

export async function getDataPrivateID(
    axiosPrivate: AxiosInstance,
    queryKey: (string | number | { is_deleted: boolean } | null)[],
    params?: { is_deleted?: boolean | null },
    signal?: AbortSignal
) {
    const res = await axiosPrivate
        .get(`${queryKey[0]}/${queryKey[1]}/`, {
            params: params,
            paramsSerializer: (params) => {
                return qs.stringify(params, { arrayFormat: 'repeat' });
            },
            signal,
        })
        .then((res) => res.data);

    return res;
}

export async function getDataPrivateParams(
    axiosPrivate: AxiosInstance,
    queryKey: (
        | string
        | TContainer
        | PaginationPanelForDeletionLogs
        | PaginationPanelForLoginHistory
        | PaginationPanelForUsers
    )[],
    param:
        | TContainer
        | PaginationPanelForDeletionLogs
        | PaginationPanelForLoginHistory
        | PaginationPanelForUsers
        | number,
    signal?: AbortSignal
) {
    const res = await axiosPrivate
        .get(`${queryKey[0]}/`, {
            params: param,
            paramsSerializer: (params) => {
                return qs.stringify(params, { arrayFormat: 'repeat' });
            },
            signal,
        })
        .then((res) => res.data);

    return res;
}

export async function getDataPrivateInfiniteScrolling(
    axiosPrivate: AxiosInstance,
    queryKey: (
        | string
        | TContainer
        | PaginationPanelForDeletionLogs
        | PaginationPanelForLoginHistory
        | PaginationPanelForUsers
    )[],
    pageParam: number,
    debouncedUserSearch: string,
    signal?: AbortSignal
) {
    const paramsFoods = {
        page: pageParam,
        page_size: 5,
        userSearch: debouncedUserSearch,
    };

    const res = await axiosPrivate
        .get(`${queryKey[0]}/`, {
            params: paramsFoods,
            paramsSerializer: (params) => {
                return qs.stringify(params, { arrayFormat: 'repeat' });
            },
            signal,
        })
        .then((res) => res.data);

    return res;
}

export async function fetchDataPrivateParams(
    axiosPrivate: AxiosInstance,
    queryKey: (string | TContainer)[],
    param: TContainer,
    signal?: AbortSignal
) {
    const res = await axiosPrivate
        .get(`${queryKey[0]}/`, {
            params: param,
            paramsSerializer: (params) => {
                return qs.stringify(params, { arrayFormat: 'repeat' });
            },
            signal,
        })
        .then((res) => res.data);

    return res;
}
