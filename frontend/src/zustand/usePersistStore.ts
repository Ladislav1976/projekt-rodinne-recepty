import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface PersistState {
    rememberMe: string;

    setRememberMe: (val: string) => void;

    clearPersist: () => void;
}

export const usePersistStore = create<PersistState>()(
    persist(
        (set) => ({
            rememberMe: 'false',
            setRememberMe: (val) => set({ rememberMe: val }),

            clearPersist: () => {
                usePersistStore.persist.clearStorage();
                set({ rememberMe: 'false' });
            },
        }),
        {
            name: 'ui-storage',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
