import { useQueryClient, useMutation } from '@tanstack/react-query';
import { createRegisterNewAccount } from '../use-post';

import { TContainer } from '../../types/foodTypes';
import axios from 'axios';

import useAxiosPrivate from '../useAxiosPrivate';
interface IMutationVariables {
    first_name: string;
    last_name: string;
    email: string;
    target_first_name: string;
    target_last_name: string;
    target_email: string;
}

interface IUseRegisterNewAccount {
    showMessage: (
        message: string,
        isError: boolean,
        config?: [string, Record<string, unknown>, TContainer, boolean]
    ) => void;
    setFirst_name: (data: string) => void;
    setLast_name: (data: string) => void;
    setEmail: (data: string) => void;
    setIsLoading: (data: boolean) => void;
    params: TContainer;
    token: string;
}
export const usePostRegisterNewAccount = (props: IUseRegisterNewAccount) => {
    const { showMessage, setFirst_name, setLast_name, setEmail, setIsLoading, params, token } =
        props;
    const queryClient = useQueryClient();
    const queryKey = ['users-ex-superuser', token];
    const axiosPrivate = useAxiosPrivate();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (register) => createRegisterNewAccount(axiosPrivate, register),

        onError: (err) => {
            console.error('Error Login User:', err);
            setIsLoading(false);

            if (axios.isAxiosError(err)) {
                console.error(err);
                if (!err?.response) {
                    showMessage(`Problém so serverom.`, true);
                } else {
                    const errMsg =
                        err.response?.data?.message ||
                        err.response?.data?.detail ||
                        'Registrácia zlyhala.';
                    showMessage(`${errMsg}`, true);
                }
            }
            queryClient.invalidateQueries({ queryKey: queryKey });
        },
        onSuccess: async (data) => {
            setIsLoading(false);
            queryClient.invalidateQueries({ queryKey: queryKey });
            if (data?.status === 201) {
                const message = data?.data?.message;
                setFirst_name('');
                setLast_name('');
                setEmail('');
                showMessage(message, false, [`/recepty`, {}, params, true]);
            }
        },
    });
};
