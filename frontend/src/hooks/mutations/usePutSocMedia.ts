import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPutSocMedia } from '../use-post';
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ISocMedia } from '../../types/foodTypes';
import { Dispatch, SetStateAction } from 'react';

interface IMutationContext {
    previousSocMedia: ISocMedia[] | undefined;
    queryKey: (string | undefined)[];
}
export const usePutSocMedia = (
    axiosPrivate: AxiosInstance,
    showMessage: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    controller: AbortController,
    token: string
) => {
    const queryClient = useQueryClient();
    const queryKey = ['soc-media', token];
    return useMutation<AxiosResponse<ISocMedia>, Error, ISocMedia[], IMutationContext>({
        mutationFn: (socMedia) => createPutSocMedia(axiosPrivate, controller, socMedia),
        onMutate: async (updatedSocMedia: ISocMedia[]) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousSocMedia = queryClient.getQueryData<ISocMedia[] | undefined>(queryKey);
            queryClient.setQueryData(queryKey, updatedSocMedia);
            return { previousSocMedia, queryKey };
        },
        onError: (err, variables, context) => {
            setIsSaving(false);
            console.error('Error Put Soc Media:', err);
            if (axios.isAxiosError(err)) {
                const serverMsg = err.response?.data?.detail;
                showMessage(serverMsg || `Problem so serverom.`, true);
                if (context) {
                    queryClient.setQueryData(context.queryKey, context.previousSocMedia);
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

            // queryClient.invalidateQueries({ queryKey: ['soc-media'], exact: false });
        },
    });
};
