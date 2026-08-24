import { useMemo } from 'react';
import { useFood } from './useFood';
import { AxiosInstance } from 'axios';
import { IFoodFormatted, IIngredients } from '../../types/foodTypes';

export const useFoodDownload = (
    ID: number,
    axiosPrivate: AxiosInstance,
    isSaving: boolean,
    params: { is_deleted: boolean },
    token: string
) => {
    const foodQf = useFood(ID, axiosPrivate, isSaving, params, token);

    const isLoading = foodQf.isLoading;
    const isFetching = foodQf.isFetching;
    const isError = foodQf.isError;

    const formattedData: IFoodFormatted | null = useMemo(
        () => {
            if (!foodQf.data || !foodQf.data.unitsQf || !foodQf.data.tagGroupQf) return null;
            const data = foodQf.data;

            function ensureArray<T>(data: T[] | undefined | null): T[];
            function ensureArray<T>(data: T | undefined | null): T[];
            function ensureArray<T>(data: any): T[] {
                if (!data) return [];

                return Array.isArray(data) ? data.flat() : [data];
            }

            const imagesArray = ensureArray(data.images);
            const stepsArray = ensureArray(data.steps);
            const tagsArray = Array.isArray(data.foodTags) ? data.foodTags : [];
            const urlsArray = ensureArray(data.urls);
            const ingredientGroupArray = ensureArray(data.ingredientsGroup);
            const unitsArray = ensureArray(data?.unitsQf);
            const tagGroupsArray = ensureArray(data?.tagGroupQf);

            return {
                id: data?.id,
                name: data?.name || '',
                date: data?.date || '',
                userCont: data?.user_details,
                user: data?.user_details
                    ? {
                          ...data?.user_details,
                          statusDelete: false,
                      }
                    : 0,

                tags: tagsArray,

                steps: stepsArray.map((element) => ({
                    ...element,
                    id: element.id || 0,
                    step: element.step || '',
                    statusDelete: false,
                })),

                images: imagesArray
                    .map((element) => ({
                        ...element,
                        statusDelete: false,
                    }))
                    .sort((a, b) => a.position - b.position),
                urls: urlsArray.map((element) => ({
                    ...element,
                    statusDelete: false,
                })),
                ingredientsGroup: ingredientGroupArray.map((group, i) => {
                    return {
                        ...group,
                        statusDelete: false,
                        ingredients: group.ingredients.map((element: IIngredients) => {
                            return {
                                id: element.id,
                                quantity: element.quantity ? element.quantity : 0,
                                ingredientName:
                                    element.ingredientName && !Array.isArray(element.ingredientName)
                                        ? element.ingredientName
                                        : { id: '', ingredient: '' },
                                units:
                                    element.units && !Array.isArray(element.units)
                                        ? element.units
                                        : { id: 0, unit: '', position: 0 },
                                position: element.position || 0,
                                statusDelete: false,
                                is_deleted: !!element.is_deleted,
                                deleted_at: element.deleted_at ? element.deleted_at : null,
                            };
                        }),
                    };
                }),

                is_deleted: !!data?.is_deleted,
                deleted_at: data?.deleted_at ? data?.deleted_at : null,
                unitsQf: unitsArray,
                tagGroupQf: tagGroupsArray,
            };
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [foodQf.data]
    );

    return {
        data: formattedData,
        isLoading,
        isFetching,
        isError,
        refetch: foodQf.refetch,
    };
};
