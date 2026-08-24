import { useMutation } from '@tanstack/react-query';
import { createPostPasswordChange } from '../use-post';

import axios from 'axios';

import { PasswordChangeProps } from '../../types/foodTypes';
import useAxiosPrivate from '../useAxiosPrivate';

interface IMutationVariables {
    old_password: string;
    password: string;
    confirm_password: string;
}

export const usePostPasswordChange = (props: PasswordChangeProps) => {
    const {
        resetOldPwd,
        resetPwd,
        resetMatchPwd,

        setIsSaving,
        handlePswChangeSuccess,
    } = props;
    const axiosPrivate = useAxiosPrivate();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (pswChange) => createPostPasswordChange(axiosPrivate, pswChange),

        onError: (err) => {
            console.error('Error Login User:', err);
            setIsSaving(false);

            if (!axios.isAxiosError(err)) {
                return handlePswChangeSuccess('Neočakávaná chyba v aplikácii.', true);
            }

            const response = err.response;
            const status = response?.status;
            const data = response?.data as any;

            if (!response) {
                return handlePswChangeSuccess('Problém so serverom', true);
            }

            const backendMessage = data?.message;

            if (backendMessage) {
                return handlePswChangeSuccess(`${backendMessage}`, true);
            }

            handlePswChangeSuccess(`Chyba prihlásenia (Status: ${status})`, true);
        },
        onSuccess: async (response) => {
            resetOldPwd();
            resetPwd();
            resetMatchPwd();
            setIsSaving(false);
            handlePswChangeSuccess(response?.data?.message || 'Nové heslo bolo uložené.', false);
        },
    });
};
