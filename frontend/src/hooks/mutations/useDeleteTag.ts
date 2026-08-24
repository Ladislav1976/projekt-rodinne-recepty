import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createDeleteTag } from '../use-post';
import axios, { AxiosInstance } from 'axios';
import { Dispatch, SetStateAction } from 'react';
interface IMutationVariables {
    id: number;
}
export const useDeleteTag = (
    axiosPrivate: AxiosInstance,
    handleFoodDeleteSuccess: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>
) => {
    const queryClient = useQueryClient();

    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (step) => createDeleteTag(axiosPrivate, step),
        onError: (error) => {
            console.error('Error Delete Tag :', error);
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
        onSuccess: (data, variable) => {
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (data && data.status === 204) {
                handleFoodDeleteSuccess('Dáta boli vymazané.', false);
            } else {
                return;
            }
            queryClient.invalidateQueries({ queryKey: ['tagGroups'] });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['foods'], exact: false });
        },
    });
};
