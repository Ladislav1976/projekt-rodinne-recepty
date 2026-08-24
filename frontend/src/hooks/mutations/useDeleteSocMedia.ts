import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createDeleteSocMedia } from '../use-post';
import axios, { AxiosInstance } from 'axios';
import { Dispatch, SetStateAction } from 'react';
interface IMutationVariables {
    id: number;
}
export const useDeleteSocMedia = (
    axiosPrivate: AxiosInstance,
    handleDeleteSuccess: (message: string, isError: boolean) => void,
    setIsSaving: Dispatch<SetStateAction<boolean>>,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (socMedia) => createDeleteSocMedia(axiosPrivate, socMedia),
        onError: (error) => {
            console.error('Error Delete Social Media :', error);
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
        onSuccess: (data, variable) => {
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (data && data.status === 204) {
                handleDeleteSuccess('Dáta boli vymazané.', false);
            } else {
                return;
            }
            queryClient.invalidateQueries({ queryKey: ['soc-media'], exact: false });
            // queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
            // queryClient.invalidateQueries({ queryKey: ['foods'], exact: false });
        },
    });
};
