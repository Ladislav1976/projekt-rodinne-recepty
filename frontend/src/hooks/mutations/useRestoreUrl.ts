import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRestoreUrl } from '../use-post';
import { AxiosInstance } from 'axios';
interface IMutationVariables {
    id: number | string;
    deleted_at?: string | null;
}
export const useRestoreUrl = (
    axiosPrivate: AxiosInstance,
    showMessage: (message: string, isError: boolean) => void,
    setIsSaving: (flag: boolean) => void,
    foodId: number | null
) => {
    const queryClient = useQueryClient();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (url) => createRestoreUrl(axiosPrivate, url),

        onError: (err) => {
            console.error('Error Restore Url :', err);
            setIsSaving(false);
            showMessage('Dáta sa nepodarilo obnoviť.', true);
            throw err;
        },
        onSuccess: async (data) => {
            setIsSaving(false);
            await queryClient.removeQueries({
                queryKey: ['foods', foodId],
                exact: false,
            });

            await showMessage('Dáta boli obnovené.', false);
        },
    });
};
