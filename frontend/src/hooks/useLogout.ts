import Cookies from 'js-cookie';
import axios from 'axios';

import useAxiosPrivate from './useAxiosPrivate';
import { Dispatch, SetStateAction } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
import { usePersistStore } from '../zustand/usePersistStore';
import { ApiResponse } from '../types/foodTypes';

const useLogout = (
    setErrMsg: (message: string) => void,
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>,
    setIsSaving: Dispatch<SetStateAction<boolean>>
) => {
    const auth = useAuthStore.getState();
    const useUI = useAppStore.getState();
    const pStore = usePersistStore.getState();
    const axiosPrivate = useAxiosPrivate();
    const LOGOUT_URL = 'logout';

    const navigate = useNavigate();

    const location = useLocation();
    const controller = new AbortController();

    const logout = async () => {
        try {
            const response = await axiosPrivate.post<ApiResponse>(
                LOGOUT_URL,
                { email: auth?.userRes?.email },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': Cookies.get('csrftoken'),
                    },
                    withCredentials: true,
                    signal: controller.signal,
                }
            );

            setIsSaving(false);
            setModalLoadingFlag(false);
            if (response.status === 200) {
                auth.clearAuth();
                useUI.clearUseUI();
                pStore.clearPersist();
                navigate({
                    to: '/login',
                    search: { from: location.pathname, ...location.search },
                    replace: true,
                });
            }
        } catch (err) {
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
        }
    };

    return logout;
};

export default useLogout;
