import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRestoreImageFood } from '../use-post';
import { AxiosInstance } from 'axios';
interface IMutationVariables {
    id: number | string;
    imageForm: FormData;
}
export const useRestoreImage = (
    axiosPrivate: AxiosInstance,
    showMessage: (message: string, isError: boolean) => void,
    setIsSaving: (flag: boolean) => void,
    foodId: number | null,
    controller: AbortController
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (putFormdata) => createRestoreImageFood(axiosPrivate, putFormdata, controller),

        onError: (err) => {
            console.error('Error Restore Image :', err);
            setIsSaving(false);
            showMessage('Fotografiu sa nepodarilo obnoviť.', true);
            throw err;
        },
        onSuccess: async () => {
            setIsSaving(false);
            await queryClient.removeQueries({
                queryKey: ['foods', foodId],
                exact: false,
            });

            await showMessage('Fotografia bola obnovená.', false);
        },
    });
};
