import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createPostFood } from '../use-post';
import { AxiosInstance, AxiosResponse } from 'axios';
import { IFood } from '../../types/foodTypes';
interface IMutationVariables {
    name: string;
    date: string;
    foodTags: number[];
    user: number;
    steps: { step: string; position: number }[];
    urls: { url: string; urlName: string }[];
    ingredientsGroup: any[];
}
export const usePostFood = (
    axiosPrivate: AxiosInstance,
    setModalLoadingFlag: (flag: boolean) => void,
    showMessage: (message: string, isError: boolean) => void,
    makeImagesRecord: (data: any) => void,
    token: string | null
) => {
    const queryClient = useQueryClient();
    return useMutation<AxiosResponse<IFood>, Error, IMutationVariables>({
        mutationFn: (food) => createPostFood(axiosPrivate, food),

        onError: (err, newFood, context) => {
            console.error('Error Post Food :', err);
            setModalLoadingFlag(false);
            showMessage('Dáta sa nepodarilo uložiť.', true);
            throw err;
        },
        onSuccess: (data: AxiosResponse<IFood>, context) => {
            const queryKey = ['foods', data?.data?.id, token];

            queryClient.setQueryData(queryKey, data?.data);
            makeImagesRecord(data?.data);
        },
    });
};
