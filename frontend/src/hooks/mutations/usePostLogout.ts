import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPostLogout } from '../use-post';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { Dispatch, SetStateAction } from 'react';
import axios from 'axios';
import { usePersistStore } from '../../zustand/usePersistStore';
import { useAppStore } from '../../zustand/useAppStore';
import { useAuthStore } from '../../zustand/useAuthStore';
import useAxiosPrivate from '../useAxiosPrivate';

interface IMutationVariables {
    email: string;
}

interface IUsePostLogout {
    setErrMsg: (message: string) => void;
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>;
    setIsSaving: Dispatch<SetStateAction<boolean>>;
}
export const usePostLogout = (props: IUsePostLogout) => {
    const { setErrMsg, setModalLoadingFlag, setIsSaving } = props;

    const auth = useAuthStore.getState();
    const useUI = useAppStore.getState();
    const pStore = usePersistStore.getState();
    const axiosPrivate = useAxiosPrivate();

    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const location = useLocation();
    const controller = new AbortController();
    return useMutation<any, Error, IMutationVariables>({
        mutationFn: (logout) => createPostLogout(axiosPrivate, controller, logout),

        onError: (err) => {
            console.error('Error Logout User:', err);
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (axios.isAxiosError(err)) {
                const response = err.response;
                if (!response) {
                    setErrMsg('Porucha servera');
                } else {
                    const data = response.data as { detail?: string };
                    const message = data.detail || 'Odhlásenie zlyhalo';
                    setErrMsg(message);
                }
            }
        },
        onSuccess: async (data) => {
            setIsSaving(false);
            setModalLoadingFlag(false);
            if (data.status === 200) {
                auth.clearAuth();
                useUI.clearUseUI();
                pStore.clearPersist();
                queryClient.removeQueries();
                queryClient.clear();
                window.localStorage.clear();
                window.sessionStorage.clear();

                navigate({
                    to: '/login',
                    search: { from: location.pathname, ...location.search },
                    replace: true,
                });
            }
        },
    });
};
