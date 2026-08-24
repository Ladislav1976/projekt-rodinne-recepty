import React, { useState, useEffect, useRef } from 'react';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import style from '../assets/styles/pages/SubmitFood.module.css';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faTimes, faBackward, faSpinner } from '@fortawesome/free-solid-svg-icons';
import Message from '../reports/Message';
import ModalMessage from '../modals/ModalMessage';
import { useFoodDownload } from '../hooks/queries/useFoodDownload';
import { FoodProps } from '../types/foodTypes';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';

const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
const FROM_REGEX = /^\/recept\/\d+$/;
export default function SubmitFood(props: FoodProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const { id } = useParams({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id/email',
    });

    const { from } = useSearch({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id/email',
    });

    let ID = parseInt(id || '1');

    const axiosPrivate = useAxiosPrivate();

    // const goBack = () => router.history.back();
    const navigate = useNavigate();
    const auth = useAuthStore.getState();
    const token = auth.accessToken || '';

    const { errMsg, setErrMsg } = useAppStore();

    const emailRef = useRef<HTMLInputElement>(null);

    // #####  2. STATE  #######

    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [validEmail, setValidEmail] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####

    const goBack = () => {
        navigate({ to: from && FROM_REGEX.test(from) ? from : '/recepty' });
    };

    const paramsView = {
        is_deleted: false,
    };
    const itemsDw = useFoodDownload(ID, axiosPrivate, isSaving, paramsView, token);

    const [emailMessage, setEmailMessage] = useState<string>(
        `Vážený/á,\n\nna základe dohody Vám zasielam podrobný recept z portálu RodinnéRecepty.sk.\n\nVerím, že Vám tento recept urobí radosť a výsledok bude chutiť celej rodine.\n\n
S pozdravom,\n${auth?.userRes?.first_name} ${auth?.userRes?.last_name}`
    );
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        if (!isMobile) {
            emailRef?.current?.focus();
        }
    }, [isMobile]);

    useEffect(() => {
        setValidEmail(EMAIL_REGEX.test(email));
    }, [email]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (errMsg) {
            showErrMessageLogout(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    // #####  5. EVENT HANDLERS  #####
    function showErrMessageLogout(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        if (isError) {
            setTimeout(() => {
                setMessage('');
                setErrMsg('');
                setModalMessageFlag(false);
            }, 3000);
        }
    }

    function showMessage(message: string, isError: boolean, goBack?: () => void) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        setTimeout(() => {
            if (!isError) {
                setModalMessageFlag(false);
                setMessage('');
                setErrMsg('');
                setIsSaving(false);
                if (goBack) {
                    goBack();
                }
            }
        }, 3000);
    }

    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setIsSaving(false);
        setModalMessageFlag(false);
    }
    async function sendEmail(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!validEmail) {
            showMessage('Neplatna email adresa!', true);
            return;
        }
        setIsLoading(true);

        const data = {
            from_email: auth?.userRes?.email,
            to_email: email,
            message: emailMessage,
        };

        try {
            const response = await axiosPrivate.post(`recipe-submit/${itemsDw?.data?.id}/`, data, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            if (response) {
                showMessage('Email bol úspešne odoslaný!', false, goBack);
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                showMessage(`Chyba pri odosielaní.`, true);
            }
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.panel}>
                    {isMobile ? (
                        <div className={style.buttonBox}>
                            <button className={style.foodButton} onClick={() => goBack()}>
                                <FontAwesomeIcon icon={faBackward} />
                            </button>
                        </div>
                    ) : (
                        <div className={style.buttonBox}>
                            <button className={style.foodButton} onClick={() => goBack()}>
                                Späť
                            </button>
                        </div>
                    )}
                </div>

                <>
                    <div className={style.submitContainer}>
                        <form className={style.form} onSubmit={sendEmail} id="food_form">
                            <h2>Odoslať recept</h2>
                            <div className={style.inputContainer}>
                                <label className={style.label} htmlFor="email">
                                    Email :
                                    <FontAwesomeIcon
                                        icon={faCheck}
                                        className={validEmail ? style.valid : style.hide}
                                    />
                                    <FontAwesomeIcon
                                        icon={faTimes}
                                        className={
                                            validEmail || !email ? style.offScreen : style.invalid
                                        }
                                    />
                                </label>
                                <div className={style.inputBox}>
                                    <input
                                        type="email"
                                        className={style.input}
                                        id="email"
                                        ref={emailRef}
                                        placeholder="meno.priezvisko@gmail.com"
                                        autoComplete="email"
                                        onChange={(e) => setEmail(e.target.value)}
                                        value={email}
                                        required
                                        aria-invalid={validEmail ? 'false' : 'true'}
                                    />
                                </div>
                                <label className={style.label} htmlFor="emailNotes">
                                    Správa:
                                </label>
                                <div className={style.inputBox}>
                                    <textarea
                                        id="emailNotes"
                                        autoComplete="off"
                                        onChange={(e) => setEmailMessage(e.target.value)}
                                        value={emailMessage}
                                        rows={10}
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className={style.button}
                                disabled={!validEmail ? true : false}
                            >
                                Odoslať
                                <span> &#10095; </span>
                            </button>
                        </form>
                    </div>
                    <div className={isLoading ? style.loadingContainer : style.offScreen}>
                        <FontAwesomeIcon
                            className={style.loadingIcon}
                            icon={faSpinner}
                            id="inpFileIcon"
                            spin
                        ></FontAwesomeIcon>
                    </div>
                </>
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
