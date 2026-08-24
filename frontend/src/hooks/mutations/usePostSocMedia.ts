import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPostSocMedia } from '../use-post';
import { AxiosInstance, AxiosResponse } from 'axios';
import { ISocMedia } from '../../types/foodTypes';
interface IMutationContext {
    tempId: string;
    previousSocMedia: ISocMedia[] | undefined;
    queryKey: (string | string)[];
}
interface IMutationVariables {
    social_media: string;
}
export const usePostSocMedia = (axiosPrivate: AxiosInstance, token: string) => {
    const queryClient = useQueryClient();
    const queryKey = ['soc-media', token];
    return useMutation<AxiosResponse<ISocMedia>, Error, IMutationVariables, IMutationContext>({
        mutationFn: ({ social_media }) => createPostSocMedia(axiosPrivate, { social_media }),
        onMutate: async (newSocMedia) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousSocMedia = queryClient.getQueryData<ISocMedia[]>(queryKey);
            const tempId = `temp-${Date.now()}`;
            const newSocMediaWithId = {
                ...newSocMedia,
                id: tempId,
            };
            queryClient.setQueryData(queryKey, (old: ISocMedia[] | undefined) => {
                const currentSocMedia = Array.isArray(old) ? old : [];
                return [...currentSocMedia, newSocMediaWithId];
            });
            return { tempId, previousSocMedia, queryKey };
        },
        onError: (err, variable, context) => {
            console.error('Error Post Soc Media :', err);
            if (context) {
                queryClient.setQueryData(context.queryKey, context.previousSocMedia);
            }
        },
        onSettled: (data, error, variable, context) => {
            if (data?.data && context) {
                queryClient.setQueryData(context.queryKey, (old: ISocMedia[] | undefined) => {
                    if (!Array.isArray(old)) return [data.data];
                    return old.map((media: ISocMedia) =>
                        String(media.id) === String(context.tempId) ? data.data : media
                    );
                });
            }
            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['users'], exact: false });
        },
    });
};
