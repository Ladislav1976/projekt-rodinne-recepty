import axios from 'axios';
import { useAuthStore } from '../zustand/useAuthStore';
const BASE_URL = process.env.REACT_APP_API_URL;
// const BASE_URL = 'http://localhost:8000/api';

const apiInstance = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
});
export default apiInstance;

export const axiosPrivate = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true,
});

axiosPrivate.interceptors.request.use((config) => {
    const auth = useAuthStore.getState();
    if (auth.accessToken) {
        config.headers['Authorization'] = `Bearer ${auth.accessToken}`;
        config.headers['X-CSRFToken'] = auth.csrfToken;
    }
    return config;
});

axiosPrivate.interceptors.response.use(
    (res) => res,
    async (error) => {
        const prevRequest = error?.config;
        if (error?.response?.status === 401 && !prevRequest.sent) {
            prevRequest.sent = true;
            try {
                const response = await apiInstance.post('token-refresh');
                const { access, user } = response.data;
                const csrf = response.headers['x-csrftoken'];

                useAuthStore.getState().setAuth({
                    accessToken: access.access,
                    userRes: user,
                    csrfToken: csrf,
                });

                prevRequest.headers['Authorization'] = `Bearer ${access.access}`;
                prevRequest.headers['X-CSRFToken'] = csrf;
                return axiosPrivate(prevRequest);
            } catch (refreshError) {
                useAuthStore.getState().clearAuth();
                throw refreshError;
            }
        }
        return Promise.reject(error);
    }
);
