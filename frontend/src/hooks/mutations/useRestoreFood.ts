import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createRestoreFood } from '../use-post';
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { IFood, TContainer } from '../../types/foodTypes';
import { Dispatch, SetStateAction } from 'react';

interface IMutationVariables {
    id: number;
}
export const useRestoreFood = (
    axiosPrivate: AxiosInstance,
    setIsSaving: Dispatch<SetStateAction<boolean>>,

    handleRestoreSuccess: (message: string, isError: boolean) => void,
    paramsView: { is_deleted: boolean },
    paramsFoods: TContainer,
    token: string
) => {
    const queryClient = useQueryClient();

    return useMutation<AxiosResponse<IFood>, Error, IMutationVariables>({
        mutationFn: (id) => createRestoreFood(axiosPrivate, id, paramsView),

        onError: (error) => {
            console.error('Error Post Food :', error);
            let userFriendlyMsg = 'Recept sa nepodarilo uložiť. Skúste to neskôr.';

            if (axios.isAxiosError(error)) {
                const status = error.response?.status;

                if (status === 404) {
                    userFriendlyMsg = 'Recept sa nenašiel.';
                } else if (status === 403) {
                    userFriendlyMsg = 'Nemáte oprávnenie na túto akciu.';
                } else if (status && status >= 500) {
                    userFriendlyMsg = 'Chyba na strane servera. Skúste to neskôr.';
                } else if (!status) {
                    userFriendlyMsg = 'Nie ste pripojený k internetu alebo server neodpovedá.';
                }
            }

            handleRestoreSuccess(userFriendlyMsg, true);
        },
        onSuccess: async (data: AxiosResponse<IFood>) => {
            setIsSaving(false);
            const foodData = data?.data;

            queryClient.removeQueries({
                queryKey: ['foodsList'],
                exact: false,
            });
            await queryClient.prefetchQuery({
                queryKey: ['foodsList', paramsFoods, token],
            });
            queryClient.removeQueries({
                queryKey: ['foods', foodData.id, paramsView, token],
            });
            if (data && data.status === 200) {
                handleRestoreSuccess('Dáta boli obnovené.', false);
            } else {
                return;
            }
        },
    });
};
