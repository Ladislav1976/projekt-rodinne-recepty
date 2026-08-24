import { useMutation } from '@tanstack/react-query';
import { createDeleteImageFood } from '../use-post';
import { AxiosInstance } from 'axios';
import { IPutData } from '../../types/foodTypes';

export const useDeleteImage = (axiosPrivate: AxiosInstance) => {
    return useMutation<any, Error, IPutData>({
        mutationFn: (image) => createDeleteImageFood(axiosPrivate, image),
        onError: (error) => {
            console.error('Error Delete image :', error);
        },
    });
};
