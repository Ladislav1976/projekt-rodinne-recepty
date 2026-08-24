import api from '../api/axios';
import axios from 'axios';

import { useLocation, useNavigate } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
export default function useRefreshToken() {
    const { setPage, setPageSize, setOrdering } = useAppStore.getState();
    const { setAuth } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const refresh = async (signal?: AbortSignal) => {
        try {
            const response = await api.post('token-refresh', { signal });
            setAuth({
                accessToken: response?.data?.access?.access,
                userRes: response?.data?.user,
                csrfToken: response?.headers['x-csrftoken'],
            });

            setPage(1);
            setPageSize(20);
            setOrdering('date');

            return {
                accessToken: response.data.access.access,
                csrfToken: response.headers['x-csrftoken'],
            };
        } catch (err) {
            if (axios.isAxiosError(err)) {
                if (err?.response?.status === 401) {
                    navigate({
                        to: '/login' as any,
                        search: { from: location.pathname, ...location.search } as any,
                        replace: true,
                    });
                }
            }
        }
    };

    return refresh;
}
