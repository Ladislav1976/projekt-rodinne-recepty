import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createDeleteUnit } from '../use-post';
import axios, { AxiosInstance } from 'axios';
import { Dispatch, SetStateAction } from 'react';
interface IMutationVariables {
    id: number;
}
export const useDeleteUnit = (
    axiosPrivate: AxiosInstance,
    handleFoodDeleteSuccess: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (step) => createDeleteUnit(axiosPrivate, step),
        onError: (error) => {
            console.error('Error Delete Unit :', error);
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (axios.isAxiosError(error)) {
                const serverMsg =
                    error?.response?.data?.detail ||
                    error?.response?.data?.message ||
                    `Problém so serverom.`;
                handleFoodDeleteSuccess(serverMsg, true);
            }
        },
        onSuccess: (data, deletedUnit) => {
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (data && data.status === 204) {
                handleFoodDeleteSuccess('Dáta boli vymazané.', false);
            } else {
                return;
            }
            queryClient.invalidateQueries({ queryKey: ['unit'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['foods'], exact: false });
        },
    });
};
