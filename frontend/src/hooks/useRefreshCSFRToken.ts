import api from '../api/axios';
import axios from 'axios';

import { useLocation, useNavigate } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';

export default function useRefreshCSFRToken() {
    const { setAuth } = useAuthStore.getState();
    const navigate = useNavigate();
    const location = useLocation();
    const refresh = async () => {
        try {
            const response = await api.post('csrf-cookie', {});
            setAuth({
                accessToken: response?.data?.access?.access,
                userRes: response?.data?.user,
                csrfToken: response.headers['x-csrftoken'],
            });

            return {
                accessToken: response.data.access.access,
                csrfToken: response.headers['x-csrftoken'],
            };
        } catch (err) {
            if (axios.isAxiosError(err)) {
                if (err?.response?.status === 401) {
                    navigate({
                        to: '/login' as any,
                        state: { from: location.pathname, ...location.search } as any,
                        replace: true,
                    });
                }
            }
        }
    };

    return refresh;
}
