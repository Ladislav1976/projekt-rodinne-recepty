import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createPostTagGroup } from '../use-post';
import axios, { AxiosInstance } from 'axios';
import { ITagGroup } from '../../types/foodTypes';
interface IMutationContext {
    tempId: string;
    previousTags: ITagGroup[] | undefined;
    queryKey: (string | string)[];
}
interface IMutationVariables {
    groupName: string;
}
export const usePostTagGroup = (axiosPrivate: AxiosInstance, token: string) => {
    const queryClient = useQueryClient();
    const queryKey = ['tagGroups', token];
    return useMutation<any, Error, IMutationVariables, IMutationContext>({
        mutationFn: (groupName) => createPostTagGroup(axiosPrivate, groupName),
        onMutate: async (newTag) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousTags = queryClient.getQueryData<ITagGroup[]>(queryKey);
            const tempId = `temp-${Date.now()}`;
            const newTagsWithId = {
                ...newTag,
                id: tempId,
            };
            queryClient.setQueryData(queryKey, (old: ITagGroup[] | undefined) => {
                const currentTags = Array.isArray(old) ? old : [];
                return [...currentTags, newTagsWithId];
            });
            return { tempId, previousTags, queryKey };
        },

        onError: (error, newTag, context) => {
            console.error('Error Post tagGroup :', error);
            if (axios.isAxiosError(error)) {
                if (context?.previousTags) {
                    queryClient.setQueryData(context.queryKey, context.previousTags);
                }
            }
        },
        onSettled: (data, error, newTag, context) => {
            if (data?.data && context) {
                queryClient.setQueryData(context.queryKey, (old: ITagGroup[] | undefined) => {
                    if (!Array.isArray(old)) return [data.data];
                    return old.map((unit) =>
                        String(unit.id) === String(context.tempId) ? data.data : unit
                    );
                });
            }
            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
        },
    });
};
