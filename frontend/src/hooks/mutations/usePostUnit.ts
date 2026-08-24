import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPostUnit } from '../use-post';
import { AxiosInstance, AxiosResponse } from 'axios';
import { IUnit } from '../../types/foodTypes';
interface IMutationContext {
    tempId: string;
    previousUnits: IUnit[] | undefined;
    queryKey: (string | string)[];
}
interface IMutationVariables {
    unit: string;
    zeroAllowed: boolean;
}
export const usePostUnit = (axiosPrivate: AxiosInstance, token: string) => {
    const queryClient = useQueryClient();
    const queryKey = ['unit', token];
    return useMutation<AxiosResponse<IUnit>, Error, IMutationVariables, IMutationContext>({
        mutationFn: ({ unit, zeroAllowed }) => createPostUnit(axiosPrivate, { unit, zeroAllowed }),
        onMutate: async (newUnit) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousUnits = queryClient.getQueryData<IUnit[]>(queryKey);
            const tempId = `temp-${Date.now()}`;
            const newUnitWithId = {
                ...newUnit,
                id: tempId,
            };
            queryClient.setQueryData(queryKey, (old: IUnit[] | undefined) => {
                const currentUnits = Array.isArray(old) ? old : [];
                return [...currentUnits, newUnitWithId];
            });
            return { tempId, previousUnits, queryKey };
        },
        onError: (err, variable, context) => {
            console.error('Error Post Unit :', err);
            if (context) {
                queryClient.setQueryData(context.queryKey, context.previousUnits);
            }
        },
        onSettled: (data, error, newUrl, context) => {
            if (data?.data && context) {
                queryClient.setQueryData(context.queryKey, (old: IUnit[] | undefined) => {
                    if (!Array.isArray(old)) return [data.data];
                    return old.map((unit: IUnit) =>
                        String(unit.id) === String(context.tempId) ? data.data : unit
                    );
                });
            }
            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
        },
    });
};
