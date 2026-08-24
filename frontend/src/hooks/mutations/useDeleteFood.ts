import { createDeleteFood } from '../use-post';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import axios, { AxiosInstance } from 'axios';
import { Dispatch, SetStateAction } from 'react';

interface IMutationVariables {
    id: number | string;
    deleted_at?: string | null;
}
export const useDeleteFood = (
    axiosPrivate: AxiosInstance,
    handleDeleteSuccess: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>,
    paramsFoods: {
        ordering: string;
        page: number | string;
        page_size: number | string;
        is_deleted: boolean;
    },

    token: string
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (food) => createDeleteFood(axiosPrivate, food),
        onError: (error) => {
            console.error('Error Delete Food :', error);
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (axios.isAxiosError(error)) {
                const serverMsg =
                    error?.response?.data?.detail ||
                    error?.response?.data?.message ||
                    `Problém so serverom.`;
                handleDeleteSuccess(serverMsg, true);
            }
        },
        onSuccess: async (data, foodDeleted) => {
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (data && data.status === 204) {
                handleDeleteSuccess('Dáta boli vymazané.', false);
            } else {
                return;
            }
            await queryClient.cancelQueries({ queryKey: ['foods', String(foodDeleted.id)] });
            queryClient.removeQueries({ queryKey: ['foods', String(foodDeleted.id)] });
            await queryClient.invalidateQueries({
                queryKey: ['foodsList'],
                exact: false,
            });
        },
    });
};
