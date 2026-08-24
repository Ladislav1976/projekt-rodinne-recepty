import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createPutUser } from '../use-post';

import { AxiosInstance } from 'axios';
import { Dispatch, SetStateAction } from 'react';
import { IUserForm } from '../../types/foodTypes';
import { useAuthStore } from '../../zustand/useAuthStore';

interface IMutationVariables {
    id: number;
    userForm: FormData | IUserForm;
}

interface IUsePutUser {
    axiosPrivate: AxiosInstance;
    controller: AbortController;

    token: string | null;
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>;
    handlePutUserResponse: (isError: boolean) => void;
}
export const usePutUser = ({
    axiosPrivate,
    controller,

    token,
    setModalLoadingFlag,
    handlePutUserResponse,
}: IUsePutUser) => {
    const queryClient = useQueryClient();

    const auth = useAuthStore.getState();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (user) => createPutUser(axiosPrivate, controller, user),

        onSuccess: (data, updatedUser) => {
            const savedUser = data?.data;
            const id = data?.data.id;

            if (!savedUser) {
                throw new Error('Server nevrátil žiadne údaje.');
            }

            if (savedUser) {
                if (auth?.userRes?.id === savedUser.id) {
                    auth.setAuth({
                        userRes: savedUser,
                    });
                }
                queryClient.invalidateQueries({
                    queryKey: ['users-complete', String(id), token],
                    exact: false,
                });
                queryClient.invalidateQueries({ queryKey: ['users-ex-superuser'], exact: false });

                setModalLoadingFlag(false);
                handlePutUserResponse(false);
            }
        },
        onError: (err, newUser, context) => {
            console.error('Error Put User :', err);
            const id = newUser.id;
            const queryKey = ['users', String(id), token];

            queryClient.invalidateQueries({ queryKey: queryKey });
            queryClient.invalidateQueries({ queryKey: ['users-ex-superuser'], exact: false });
            handlePutUserResponse(true);
            setModalLoadingFlag(false);
        },
    });
};
