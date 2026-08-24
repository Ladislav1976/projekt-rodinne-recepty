import { useMutation } from '@tanstack/react-query';
import { createPostImageFood } from '../use-post';
import { AxiosInstance } from 'axios';

export const usePostImage = (axiosPrivate: AxiosInstance) => {
    return useMutation<any, Error, FormData>({
        mutationFn: (formData) => createPostImageFood(axiosPrivate, formData),

        onError: (err) => {
            console.error('Error Post Image :', err);
        },
    });
};
