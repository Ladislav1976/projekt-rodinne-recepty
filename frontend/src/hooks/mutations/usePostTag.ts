import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createPostFoodTag } from '../use-post';
import axios, { AxiosInstance } from 'axios';
import { IFoodTags, ITagGroup } from '../../types/foodTypes';
interface IMutationContext {
    tempId: string;
    previousTagGroups: ITagGroup[] | undefined;
    queryKey: (string | string)[];
}
interface IMutationVariables {
    group: string;
    foodTag: string;
}
export const usePostTag = (axiosPrivate: AxiosInstance, token: string) => {
    const queryClient = useQueryClient();
    const queryKey = ['tagGroups', token];
    return useMutation<any, Error, IMutationVariables, IMutationContext>({
        mutationFn: (foodTag) => createPostFoodTag(axiosPrivate, foodTag),
        onMutate: async (newFoodTag) => {
            await queryClient.cancelQueries({ queryKey: queryKey });
            const previousTagGroups = queryClient.getQueryData<ITagGroup[]>(queryKey);
            const tempId = `temp-${Date.now()}`;
            const newFoodTagWithId = {
                ...newFoodTag,
                id: tempId,
            };

            queryClient.setQueryData(queryKey, (oldGroups: ITagGroup[] | undefined) => {
                if (!Array.isArray(oldGroups)) return [];
                return oldGroups.map((group) => {
                    if (String(group.id) === String(newFoodTag.group)) {
                        return {
                            ...group,
                            tags: [...(group.tags || []), newFoodTagWithId],
                        };
                    }
                    return group;
                });
            });

            return { tempId, previousTagGroups, queryKey };
        },
        onError: (error, variable, context) => {
            console.error('Error Post FoodTag :', error);
            if (axios.isAxiosError(error)) {
                if (context?.previousTagGroups) {
                    queryClient.setQueryData(context.queryKey, context.previousTagGroups);
                }
            }
        },
        onSettled: (data, error, newFoodTag, context) => {
            if (data?.data && context) {
                queryClient.setQueryData(context.queryKey, (oldGroups: ITagGroup[]) => {
                    if (!Array.isArray(oldGroups)) return [];
                    return oldGroups.map((group: ITagGroup) => {
                        if (String(group.id) === newFoodTag.group) {
                            return {
                                ...group,
                                tags: [
                                    ...(group.tags || []).map((tag: IFoodTags) =>
                                        String(tag.id) === context.tempId ? data.data : tag
                                    ),
                                ],
                            };
                        }
                        return group;
                    });
                });
            }
            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['foodsList'], exact: false });
        },
    });
};
