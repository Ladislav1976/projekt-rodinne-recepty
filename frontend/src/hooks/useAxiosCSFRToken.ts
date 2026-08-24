import { axiosPrivate as axiosCSFRToken } from '../api/axios';
import { useEffect } from 'react';
import useRefreshCSFRToken from './useRefreshCSFRToken';

import { AxiosInstance } from 'axios';
import { useAuthStore } from '../zustand/useAuthStore';

export default function useAxiosCSFRToken(): AxiosInstance {
    const refresh = useRefreshCSFRToken();

    const auth = useAuthStore.getState();

    useEffect(() => {
        const requestIntercept = axiosCSFRToken.interceptors.request.use(
            (config) => {
                if (!config.headers['Authorization']) {
                    config.headers['X-CSRFToken'] = auth.csrfToken;
                }
                return config;
            },
            (error) => Promise.reject(error)
        );
        const responseIntercept = axiosCSFRToken.interceptors.response.use(
            (response) => response,
            async (error) => {
                const prevRequest = error?.config;
                if (error?.response?.status === 403 && !prevRequest.sent) {
                    prevRequest.sent = true;
                    const result = await refresh();
                    if (result && result.csrfToken) {
                        const newCSRFToken = result.csrfToken;
                        prevRequest.headers['X-CSRFToken'] = newCSRFToken;

                        return axiosCSFRToken(prevRequest);
                    }
                }
                return Promise.reject(error);
            }
        );

        return () => {
            axiosCSFRToken.interceptors.request.eject(requestIntercept);
            axiosCSFRToken.interceptors.response.eject(responseIntercept);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [auth, refresh]);
    return axiosCSFRToken;
}
