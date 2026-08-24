import { create } from 'zustand';
import { IUserDetails } from '../types/foodTypes';

type AppState = {
    errMsg: string | null;
    setErrMsg: (msg: string | null) => void;
    userCont: IUserDetails | null;
    setUserCont: (data: IUserDetails | null) => void;
    page: number;
    setPage: (data: number) => void;
    pageSize: number;
    setPageSize: (data: number) => void;
    ordering: string;
    setOrdering: (data: string) => void;
    toggleDelLogs: boolean;
    setToggleDelLogs: (tg: boolean) => void;
    clearErrMsg: () => void;
    clearUserCont: () => void;
    clearPage: () => void;
    clearPageSize: () => void;
    clearOrdering: () => void;
    clearToggleDelLogs: () => void;
    clearUseUI: () => void;
};

export const useAppStore = create<AppState>((set) => ({
    errMsg: '',
    userCont: null,
    page: 1,
    pageSize: 20,
    ordering: 'date',

    toggleDelLogs: false,

    setErrMsg: (msg) => set({ errMsg: msg }),
    clearErrMsg: () => set({ errMsg: null }),

    setUserCont: (data) => set({ userCont: data }),
    clearUserCont: () => set({ userCont: null }),

    setPage: (data) => set({ page: data }),
    clearPage: () => set({ page: 1 }),

    setPageSize: (data) => set({ pageSize: data }),
    clearPageSize: () => set({ pageSize: 20 }),

    setOrdering: (data) => set({ ordering: data }),
    clearOrdering: () => set({ ordering: 'date' }),

    setToggleDelLogs: (tg) => set({ toggleDelLogs: tg }),
    clearToggleDelLogs: () => set({ toggleDelLogs: false }),

    clearUseUI: () =>
        set({
            errMsg: null,
            userCont: null,
            page: 1,
            pageSize: 20,
            ordering: 'date',
            toggleDelLogs: false,
        }),
}));
