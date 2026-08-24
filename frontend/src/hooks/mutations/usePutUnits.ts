import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPutUnits } from '../use-post';
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { IUnit } from '../../types/foodTypes';
import { Dispatch, SetStateAction } from 'react';

interface IMutationContext {
    previousUnits: IUnit[] | undefined;
    queryKey: (string | undefined)[];
}
export const usePutUnits = (
    axiosPrivate: AxiosInstance,
    showMessage: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    controller: AbortController,
    token: string
) => {
    const queryClient = useQueryClient();
    const queryKey = ['unit', token];
    return useMutation<AxiosResponse<IUnit>, Error, IUnit[], IMutationContext>({
        mutationFn: (units) => createPutUnits(axiosPrivate, controller, units),
        onMutate: async (updatedUnits: IUnit[]) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousUnits = queryClient.getQueryData<IUnit[] | undefined>(queryKey);
            queryClient.setQueryData(queryKey, updatedUnits);
            return { previousUnits, queryKey };
        },
        onError: (err, variables, context) => {
            setIsSaving(false);
            console.error('Error Put Unit:', err);
            if (axios.isAxiosError(err)) {
                const serverMsg = err.response?.data?.detail;
                showMessage(serverMsg || `Problem so serverom.`, true);
                if (context) {
                    queryClient.setQueryData(context.queryKey, context.previousUnits);
                }
            }
        },
        onSettled: (data, error, variables, context) => {
            setIsSaving(false);
            if ((data && data.status !== 200) || (data && data.statusText !== 'OK')) {
                throw new Error();
            }
            queryClient.invalidateQueries({
                queryKey: queryKey,
            });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['foods'], exact: false });
        },
    });
};
