import { useMutation } from '@tanstack/react-query';
import { createPutImageFood } from '../use-post';
import { IPutData } from '../../types/foodTypes';
import { AxiosInstance } from 'axios';

export const usePutImage = (axiosPrivate: AxiosInstance, controller: AbortController) => {
    return useMutation<any, Error, IPutData>({
        mutationFn: (putFormdata) => createPutImageFood(axiosPrivate, putFormdata, controller),

        onError: (err) => {
            console.error('Error Put image :', err);
        },
    });
};
