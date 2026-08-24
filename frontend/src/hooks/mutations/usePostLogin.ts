import { useMutation } from '@tanstack/react-query';
import { createPostLogin } from '../use-post';
import { useNavigate } from '@tanstack/react-router';
import { Dispatch, SetStateAction } from 'react';
import axios from 'axios';
import { usePersistStore } from '../../zustand/usePersistStore';
import { useAppStore } from '../../zustand/useAppStore';
import { useAuthStore } from '../../zustand/useAuthStore';

interface IMutationVariables {
    email: string;
    password: string;
}

interface IUsePostLogin {
    navigateTo: string;
    navigateSearch: Record<string, any>;
    setIsLoading: Dispatch<SetStateAction<boolean>>;
    handlerSetErrMessage: (message: string) => void;
}
export const usePostLogin = (props: IUsePostLogin) => {
    const { navigateTo, navigateSearch, setIsLoading, handlerSetErrMessage } = props;

    const navigate = useNavigate();
    const pStore = usePersistStore.getState();
    const auth = useAuthStore.getState();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: createPostLogin,

        onError: (err) => {
            console.error('Error Login User:', err);
            setIsLoading(false);

            if (!axios.isAxiosError(err)) {
                return handlerSetErrMessage('Neočakávaná chyba v aplikácii.');
            }

            const response = err.response;
            const status = response?.status;
            const data = response?.data as any;

            if (!response) {
                return handlerSetErrMessage('Server neodpovedá. Skontrolujte pripojenie.');
            }

            if (status === 404) {
                return handlerSetErrMessage(`Cieľová adresa nebola nájdená.`);
            }
            if (status === 403) {
                return handlerSetErrMessage(`Prístup zamietnutý.`);
            }
            if (status === 401) {
                return handlerSetErrMessage(`Nesprávne meno alebo heslo.`);
            }
            if (status && status >= 500) {
                return handlerSetErrMessage('Interná chyba servera. Skúste to neskôr.');
            }

            const backendMessage = data?.message || data?.detail;

            if (backendMessage && typeof data === 'string') {
                return handlerSetErrMessage(`${backendMessage}`);
            }

            if (data && typeof data === 'object') {
                const errors = Object.values(data);
                if (errors.length > 0) {
                    const firstError = errors[0];
                    if (Array.isArray(firstError)) {
                        return handlerSetErrMessage(`${firstError[0]}`);
                    }
                    if (typeof firstError === 'string') {
                        return handlerSetErrMessage(`${firstError}`);
                    }
                }
            }

            handlerSetErrMessage(`Chyba prihlásenia (Status: ${status})`);
        },
        onSuccess: async (response) => {
            const accessToken = response?.data?.access_token;
            const userRes = response?.data?.user;
            const csrfToken = response?.headers['x-csrftoken'];
            const { setPage, setPageSize, setOrdering } = useAppStore.getState();
            auth.setAuth({ userRes: userRes, accessToken: accessToken, csrfToken: csrfToken });
            pStore.setRememberMe('true');

            setPage(1);
            setPageSize(20);
            setOrdering('date');
            setIsLoading(false);
            navigate({ to: navigateTo, search: { ...navigateSearch }, replace: true });
        },
    });
};
