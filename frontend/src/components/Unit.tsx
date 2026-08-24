import React, { useState, useRef, useEffect } from 'react';
import style from '../assets/styles/components/Unit.module.css';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import axios from 'axios';
import { usePostUnit } from '../hooks/mutations/usePostUnit';

import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';

export default function Unit() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();

    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';
    let unitRef = useRef<HTMLInputElement>(null);
    let zeroAllowedRef = useRef<HTMLInputElement>(null);

    const [message, setMessage] = useState<string>('');
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);

    // #####  2. STATE  #######

    // #####  3. API / MUTATIONS  #####

    const postUnit = usePostUnit(axiosPrivate, token);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);
    // #####  5. EVENT HANDLERS  #####

    async function handleSave(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const textUnit = unitRef.current?.value;
        const zeroAllowed = zeroAllowedRef?.current?.checked;

        if (textUnit) {
            try {
                await postUnit.mutateAsync({
                    unit: textUnit,
                    zeroAllowed: zeroAllowed ?? false,
                });
            } catch (err) {
                if (!axios.isAxiosError(err)) {
                    return showMessage('Neočakávaná chyba v aplikácii.', true);
                }

                if (err.response) {
                    const status = err.response.status;
                    const serverData = err.response.data;
                    switch (status) {
                        case 400:
                            return showMessage(
                                serverData?.unit || serverData?.message || 'Neplatné údaje.',
                                true
                            );
                        case 401:
                            return showMessage('Relácia vypršala, prihláste sa znova.', true);
                        case 409:
                            return showMessage('Táto jednotka už v databáze existuje.', true);
                        case 500:
                            return showMessage('Chyba na strane servera. Skúste neskôr.', true);
                        default:
                            return showMessage(
                                `Chyba (${status}): ${serverData?.message || 'Skúste to znova.'}`,
                                true
                            );
                    }
                }
                if (err.request) {
                    return showMessage(
                        'Server neodpovedá. Skontrolujte internetové pripojenie.',
                        true
                    );
                }

                return showMessage('Požiadavku nebolo možné odoslať.', true);
            } finally {
                if (unitRef.current) unitRef.current.value = '';
                if (zeroAllowedRef.current) zeroAllowedRef.current.checked = false;
            }
        } else {
            if (unitRef.current) unitRef.current.value = '';
            if (zeroAllowedRef.current) zeroAllowedRef.current.checked = false;

            showMessage(`Vložte novu jednotku.`, true);
        }
    }

    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
    }
    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }
    return (
        <>
            <div className={style.main}>
                <form className={style.form} onSubmit={handleSave}>
                    <label className={style.unitLabel} htmlFor="jednotka">
                        Jednotka
                    </label>
                    <input
                        type="text"
                        className={style.inputUnit}
                        id="jednotka"
                        placeholder="Vložiť.."
                        ref={unitRef}
                        aria-required="true"
                        aria-invalid="true"
                    ></input>
                    <input
                        type="checkbox"
                        aria-label="Checkbox pre jednotku"
                        className={style.checkboxUnit}
                        ref={zeroAllowedRef}
                        id="zeroAllowed"
                        defaultChecked={false}
                    />
                    <label className={style.inputZeroButton} htmlFor="zeroAllowed"></label>
                    <label className={style.inputZeroLabel} htmlFor="zeroAllowed">
                        Zero
                    </label>

                    <button className={style.button}>Uložiť</button>
                </form>
            </div>
            <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                <Message
                    item={message}
                    isError={isError}
                    setModalFlag={handleCloseModalMessage}
                ></Message>
            </ModalMessage>
        </>
    );
}
