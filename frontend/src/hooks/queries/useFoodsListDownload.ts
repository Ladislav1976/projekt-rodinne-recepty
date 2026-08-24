import { useFoods } from './useFoods';
import { useMemo } from 'react';

import { AxiosInstance } from 'axios';
import { IAuth, IFoodFromFoodsQf, IFoodsFormatted, TContainer } from '../../types/foodTypes';
import { useFoodsFiltersData } from './useFoodsFiltersData';

export const useFoodsListDownload = (
    axiosPrivate: AxiosInstance,
    params: TContainer,
    auth: IAuth | null
) => {
    const token = auth?.accessToken || '';

    const foodsQf = useFoods(axiosPrivate, params, token);
    const foodsFiltersDataQf = useFoodsFiltersData(axiosPrivate, token);

    const is_deleted = params.is_deleted === true ? true : false;

    const isLoading = foodsQf.isLoading || foodsFiltersDataQf.isLoading;
    const isFetching = foodsQf.isFetching || foodsFiltersDataQf.isFetching;
    const isError = foodsQf.isError || foodsFiltersDataQf.isError;
    const isSuccess = foodsQf.isSuccess && foodsFiltersDataQf.isSuccess;

    const formattedData: IFoodsFormatted = useMemo(() => {
        if (!foodsQf.data || !foodsFiltersDataQf.data) return null;

        const filteredResults =
            is_deleted === true
                ? (foodsQf?.data?.results || []).filter((food: IFoodFromFoodsQf) => {
                      const isOwner = food.user?.id === auth?.userRes?.id;
                      const isAdmin = auth?.userRes?.role === 'Editor';
                      return isOwner || isAdmin;
                  })
                : foodsQf.data.results;

        return {
            ...foodsQf.data,
            results: filteredResults,
            tagsQf: foodsFiltersDataQf.data.tagsQf || [],
            usersQf: foodsFiltersDataQf.data.usersQf || [],
            tagGroupQf: foodsFiltersDataQf.data.tagGroupQf || [],
            total_foods_count: foodsFiltersDataQf.data.total_foods_count || 0,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, foodsQf.data, is_deleted, auth?.userRes?.id, auth?.userRes?.role]);

    return {
        data: formattedData,
        isLoading,
        isSuccess,
        isError,
        isFetching,
    };
};
