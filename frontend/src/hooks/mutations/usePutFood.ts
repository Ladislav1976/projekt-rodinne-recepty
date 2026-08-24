import { createPutFood } from '../use-post';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { AxiosInstance, AxiosResponse } from 'axios';
import { IFood } from '../../types/foodTypes';

interface IMutationVariables {
    id: number;
    name: string;
    date: string;
    foodTags: number[];
    user: number;
    steps: { step: string; position: number }[];
    urls: { url: string; urlName: string }[];
    ingredientsGroup: any[];
}
export const usePutFood = (
    axiosPrivate: AxiosInstance,
    params: { is_deleted: boolean },
    setModalLoadingFlag: (flag: boolean) => void,
    showMessage: (message: string, isError: boolean) => void,
    makeImagesRecord: (data: any) => void,
    token: string | null
) => {
    const queryClient = useQueryClient();

    return useMutation<AxiosResponse<IFood>, Error, IMutationVariables>({
        mutationFn: (food) => createPutFood(axiosPrivate, food),

        onError: (err) => {
            console.error('Error Put Food :', err);
            setModalLoadingFlag(false);
            showMessage('Dáta sa nepodarilo uložiť.', true);
            throw err;
        },
        onSuccess: (data: AxiosResponse<IFood>) => {
            const queryKey = ['foods', data?.data?.id, params, token];

            queryClient.setQueryData(queryKey, data?.data);
            makeImagesRecord(data?.data);
        },
    });
};
