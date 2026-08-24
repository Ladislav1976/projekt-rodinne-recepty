import { useMemo } from 'react';

import { AxiosInstance } from 'axios';
import { IAuth, ITopicsFormatted, TContainerSpeakEasy } from '../../types/foodTypes';
import { useFoodsFiltersData } from './useFoodsFiltersData';
import { useTopics } from './useTopics';

export const useTopicsListDownload = (
    axiosPrivate: AxiosInstance,
    params: TContainerSpeakEasy,
    auth: IAuth | null
) => {
    const token = auth?.accessToken || '';

    const topicsQf = useTopics(axiosPrivate, params, token);

    const foodsFiltersDataQf = useFoodsFiltersData(axiosPrivate, token);

    const isLoading = topicsQf.isLoading || foodsFiltersDataQf.isLoading;
    const isFetching = topicsQf.isFetching || foodsFiltersDataQf.isFetching;
    const isError = topicsQf.isError || foodsFiltersDataQf.isError;
    const isSuccess = topicsQf.isSuccess && foodsFiltersDataQf.isSuccess;

    const formattedData: ITopicsFormatted = useMemo(() => {
        if (!topicsQf.data || !foodsFiltersDataQf.data) return null;

        return {
            ...topicsQf.data,
            results: topicsQf.data.results,
            tagsQf: foodsFiltersDataQf.data.tagsQf || [],
            usersQf: foodsFiltersDataQf.data.usersQf || [],
            tagGroupQf: foodsFiltersDataQf.data.tagGroupQf || [],
            total_foods_count: foodsFiltersDataQf.data.total_foods_count || 0,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, topicsQf.data, auth?.userRes?.id, auth?.userRes?.role]);

    return {
        data: formattedData,
        isLoading,
        isSuccess,
        isError,
        isFetching,
    };
};
