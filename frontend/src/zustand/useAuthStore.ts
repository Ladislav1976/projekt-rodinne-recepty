import { create } from 'zustand';
import { IUserDetails } from '../types/foodTypes';

type AuthState = {
    accessToken: string;
    csrfToken: string | null;
    userRes: IUserDetails | null;

    setAuth: (data: Partial<AuthState>) => void;
    clearAuth: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
    accessToken: '',
    csrfToken: null,
    userRes: null,

    setAuth: (data) =>
        set((state) => ({
            ...state,
            ...data,
        })),

    clearAuth: () =>
        set({
            accessToken: '',
            csrfToken: null,
            userRes: null,
        }),
}));
