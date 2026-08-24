import React, { useState, useRef, useEffect } from 'react';
import style from '../assets/styles/components/TagGroup.module.css';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import axios from 'axios';
import { usePostTagGroup } from '../hooks/mutations/usePostTagGroup';

import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';

export default function TagGroup() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const axiosPrivate = useAxiosPrivate();

    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    let groupNameRef = useRef<HTMLInputElement>(null);

    const [message, setMessage] = useState<string>('');
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);

    // #####  2. STATE  #######

    // #####  3. API / MUTATIONS  #####

    const postTagGroup = usePostTagGroup(axiosPrivate, token);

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
        const textGroup = groupNameRef?.current?.value;

        if (textGroup) {
            try {
                await postTagGroup.mutateAsync({
                    groupName: textGroup,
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
                            return showMessage('Táto kategória už v databáze existuje.', true);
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
                if (groupNameRef.current) groupNameRef.current.value = '';
            }
        } else {
            showMessage('Vložte novú kategóriu', true);
        }
    }

    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        setTimeout(() => {
            setModalMessageFlag(false);
            setMessage('');
            setErrMsg('');
        }, 3000);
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
                    <label className={style.label} htmlFor="Kategória">
                        Kategória
                    </label>
                    <input
                        type="text"
                        className={style.inputTagGroup}
                        id="Kategória"
                        placeholder="Vložiť"
                        ref={groupNameRef}
                        aria-required="true"
                        aria-invalid="true"
                    ></input>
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
