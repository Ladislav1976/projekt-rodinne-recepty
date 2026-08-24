import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRestoreStep } from '../use-post';
import { AxiosInstance } from 'axios';
interface IMutationVariables {
    id: number | string;
    deleted_at?: string | null;
}
export const useRestoreStep = (
    axiosPrivate: AxiosInstance,
    showMessage: (message: string, isError: boolean) => void,
    setIsSaving: (flag: boolean) => void,
    foodId: number | null
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (step) => createRestoreStep(axiosPrivate, step),

        onError: (err) => {
            console.error('Error Restore Step :', err);
            setIsSaving(false);
            showMessage('Dáta sa nepodarilo obnoviť.', true);
            throw err;
        },
        onSuccess: async () => {
            setIsSaving(false);
            await queryClient.removeQueries({
                queryKey: ['foods', foodId],
                exact: false,
            });

            await showMessage('Dáta boli obnovené.', false);
        },
    });
};
