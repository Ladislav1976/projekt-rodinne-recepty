import { InputAttributes } from '../types/foodTypes';
import useLocalStorage from './useLocalStorage';
import { ChangeEvent } from 'react';

const useInput = <T>(key: string, initValue: T) => {
    const [value, setValue] = useLocalStorage<T>(key, initValue);

    const reset = () => setValue(initValue);

    const attributeObj: InputAttributes<T> = {
        value,
        onChange: (e: ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) =>
            setValue(e.target.value as unknown as T),
    };

    return [value, reset, attributeObj] as const;
};

export default useInput;
