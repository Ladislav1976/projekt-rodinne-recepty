import { useEffect, useRef, useState } from 'react';

import { faCheck, faSpinner, faTimes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import style from '../assets/styles/pages/RegisterNewAccount.module.css';

import CSRFToken from './CSFRToken';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';

import PanelAdmin from '../components/PanelAdmin';
import { useNavigate } from '@tanstack/react-router';
import { useAppStore } from '../zustand/useAppStore';
import { usePostRegisterNewAccount } from '../hooks/mutations/usePostRegisterNewAccount';
import { useAuthStore } from '../zustand/useAuthStore';
import { TContainer } from '../types/foodTypes';

const USER_REGEX = /^[A-z][A-z0-9-_]{3,23}$/;
const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

export default function RegisterNewAccount() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';
    const { page, pageSize, ordering } = useAppStore.getState();

    const first_name_Ref = useRef<HTMLInputElement>(null);
    const emailRef = useRef<HTMLInputElement>(null);

    const navigate = useNavigate();
    const { errMsg, setErrMsg } = useAppStore();

    const params: TContainer = {
        ordering: ordering,
        page: page,
        page_size: pageSize,
        is_deleted: false,
        search: undefined,
        foodTags: undefined,
        user__id__in: undefined,
    };

    // #####  2. STATE  #######

    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [message, setMessage] = useState<string>('');

    const [first_name, setFirst_name] = useState<string>('');
    const [last_name, setLast_name] = useState<string>('');

    const [email, setEmail] = useState<string>('');
    const [validFirst_name, setValidFirst_name] = useState<boolean>(false);
    const [validLast_name, setValidLast_name] = useState<boolean>(false);
    const [validEmail, setValidEmail] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####
    const registerNewAccount = usePostRegisterNewAccount({
        showMessage,
        setFirst_name,
        setLast_name,
        setEmail,
        setIsLoading,
        params,
        token,
    });
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (!isMobile) {
            first_name_Ref?.current?.focus();
        }
    }, [isMobile]);

    useEffect(() => {
        setValidFirst_name(USER_REGEX.test(first_name));
    }, [first_name]);

    useEffect(() => {
        setValidLast_name(USER_REGEX.test(last_name));
    }, [last_name]);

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
    }

    function handleNavigate(
        to: string,
        params: { id?: string | undefined },
        search: any,
        replace: boolean
    ) {
        navigate({
            to: to,
            params: params,
            search: {
                ...search,
            },
            replace: replace,
        });
    }
    function showMessage(
        message: string,
        isError: boolean,
        params?: [to: string, params: Record<string, unknown>, search: TContainer, replace: boolean]
    ) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);

        if (!isError) {
            setTimeout(() => {
                setMessage('');
                setErrMsg('');
                setModalMessageFlag(false);
                if (params) {
                    handleNavigate(...params);
                }
            }, 3000);
        }
    }

    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }
    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsLoading(true);

        const v1 = USER_REGEX.test(first_name);
        const v2 = USER_REGEX.test(last_name);
        const v3 = EMAIL_REGEX.test(email);
        if (!v1 || !v2 || !v3) {
            showMessage('Invalid Entry', true);
            return;
        }
        registerNewAccount.mutate({
            first_name: auth?.userRes?.first_name || '',
            last_name: auth?.userRes?.last_name || '',
            email: auth?.userRes?.email || '',
            target_first_name: first_name,
            target_last_name: last_name,
            target_email: email,
        });
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.submitContainer}>
                    <PanelAdmin />
                    <form onSubmit={handleSubmit} className={style.form}>
                        <h3>Registrácia</h3>
                        <CSRFToken />
                        <div className={style.inputContainer}>
                            <label className={style.label} htmlFor="KrstnéMeno">
                                Meno:
                                <FontAwesomeIcon
                                    icon={faCheck}
                                    className={validFirst_name ? style.valid : style.hide}
                                />
                                <FontAwesomeIcon
                                    icon={faTimes}
                                    className={
                                        validFirst_name || !first_name ? style.hide : style.invalid
                                    }
                                />
                            </label>
                            <div className={style.inputBox}>
                                <input
                                    type="text"
                                    className={style.input}
                                    id="KrstnéMeno"
                                    ref={first_name_Ref}
                                    autoComplete="given-name"
                                    onChange={(e) => setFirst_name(e.target.value)}
                                    value={first_name}
                                    required
                                    aria-invalid={validFirst_name ? 'false' : 'true'}
                                />
                            </div>
                            <label className={style.label} htmlFor="Priezvisko">
                                Priezvisko:
                                <FontAwesomeIcon
                                    icon={faCheck}
                                    className={validLast_name ? style.valid : style.hide}
                                />
                                <FontAwesomeIcon
                                    icon={faTimes}
                                    className={
                                        validLast_name || !last_name ? style.hide : style.invalid
                                    }
                                />
                            </label>
                            <div className={style.inputBox}>
                                <input
                                    type="text"
                                    className={style.input}
                                    id="Priezvisko"
                                    autoComplete="family-name"
                                    onChange={(e) => setLast_name(e.target.value)}
                                    value={last_name}
                                    required
                                    aria-invalid={validLast_name ? 'false' : 'true'}
                                />
                            </div>
                            <label className={style.label} htmlFor="email">
                                Email:
                                <FontAwesomeIcon
                                    icon={faCheck}
                                    className={validEmail ? style.valid : style.hide}
                                />
                                <FontAwesomeIcon
                                    icon={faTimes}
                                    className={validEmail || !email ? style.hide : style.invalid}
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
                            <div className={isLoading ? style.loadingContainer : style.offScreen}>
                                <FontAwesomeIcon
                                    className={style.loadingIcon}
                                    icon={faSpinner}
                                    id="inpFileIcon"
                                    spin
                                ></FontAwesomeIcon>
                            </div>
                        </div>
                        <button
                            className={style.button}
                            disabled={
                                !validFirst_name || !validLast_name || !validEmail ? true : false
                            }
                        >
                            Odoslať
                        </button>
                    </form>
                </div>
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
