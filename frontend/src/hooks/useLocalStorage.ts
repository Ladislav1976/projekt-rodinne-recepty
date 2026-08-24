import { useState, useEffect, Dispatch, SetStateAction } from 'react';

const getLocalValue = <T>(key: string, initValue: T | (() => T)): T => {
    if (typeof window === 'undefined')
        return typeof initValue === 'function' ? (initValue as () => T)() : initValue;

    const localItem = localStorage.getItem(key);
    if (localItem !== null) {
        try {
            return JSON.parse(localItem);
        } catch (e) {
            console.error('Chyba pri prevode údaju z localStorage do JSON formatu:', key);
        }
    }

    if (typeof initValue === 'function') return (initValue as () => T)();

    return initValue;
};

const useLocalStorage = <T>(key: string, initValue: T): [T, Dispatch<SetStateAction<T>>] => {
    const [value, setValue] = useState<T>(() => {
        return getLocalValue<T>(key, initValue);
    });

    useEffect(() => {
        localStorage.setItem(key, JSON.stringify(value));
    }, [key, value]);

    return [value, setValue];
};

export default useLocalStorage;
