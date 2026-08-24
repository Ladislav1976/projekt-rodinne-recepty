import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPostTopic } from '../use-post';
import { AxiosInstance, AxiosResponse } from 'axios';
import { ITopic } from '../../types/foodTypes';
import { Dispatch, SetStateAction } from 'react';
interface IMutationContext {
    tempId: string;
    previousTopics: ITopic[] | undefined;
    queryKey: (string | string)[];
}
interface IMutationVariables {
    topic: string;
    message: string;
    foodTags: number[];
}
export const usePostTopic = (
    axiosPrivate: AxiosInstance,
    setTopic: Dispatch<SetStateAction<string>>,
    setMessage: Dispatch<SetStateAction<string>>,
    showMessage: (message: string, isError: boolean) => void,
    handleSaveSuccess: (message: string, isError: boolean) => void,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>,
    token: string
) => {
    const queryClient = useQueryClient();
    const queryKey = ['topics', token];
    return useMutation<AxiosResponse<ITopic>, Error, IMutationVariables, IMutationContext>({
        mutationFn: ({ topic, message, foodTags }) =>
            createPostTopic(axiosPrivate, topic, message, foodTags),

        onError: (err, variable, context) => {
            console.error('Error Post Topic :', err);
            setModalLoadingFlag(false);
            showMessage('Dáta sa nepodarilo uložiť.', true);
        },

        onSuccess: (data: AxiosResponse<ITopic>, context) => {
            queryClient.setQueryData(queryKey, data?.data);
            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['topicsList'], exact: false });
            handleSaveSuccess('Nová téma bola vytvorená', false);
        },
    });
};
