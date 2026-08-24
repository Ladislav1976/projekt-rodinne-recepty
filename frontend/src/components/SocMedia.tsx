import React, { useState, useRef, useEffect } from 'react';
import style from '../assets/styles/components/SocMedia.module.css';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import axios from 'axios';

import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
import { usePostSocMedia } from '../hooks/mutations/usePostSocMedia';

export default function SocMedia() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();

    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';
    let socMediaRef = useRef<HTMLInputElement>(null);

    const [message, setMessage] = useState<string>('');
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);

    // #####  2. STATE  #######

    // #####  3. API / MUTATIONS  #####

    const postSocMedia = usePostSocMedia(axiosPrivate, token);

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
        const textSocMedia = socMediaRef.current?.value;

        if (textSocMedia) {
            try {
                await postSocMedia.mutateAsync({
                    social_media: textSocMedia,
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
                            return showMessage('Táto sociálna sieť už v databáze existuje.', true);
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
                if (socMediaRef.current) socMediaRef.current.value = '';
            }
        } else {
            if (socMediaRef.current) socMediaRef.current.value = '';

            showMessage(`Vložte novu sociálnu sieť.`, true);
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
                    <label className={style.socMediaLabel} htmlFor="socMedia">
                        Sociálna sieť
                    </label>
                    <input
                        type="text"
                        id="socMedia"
                        placeholder="Vložiť.."
                        ref={socMediaRef}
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
