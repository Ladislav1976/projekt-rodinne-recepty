import { useRef, useState, useEffect } from 'react';

import style from '../assets/styles/pages/Login.module.css';

import CSRFToken from './CSFRToken';

import Cookies from 'js-cookie';
import api from '../api/axios';
import axios from 'axios';
import receptyLogo from '../image/rodinne_recepty_logo.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faSpinner, faTimes } from '@fortawesome/free-solid-svg-icons';
import { faEnvelope } from '@fortawesome/free-regular-svg-icons';
import { Link, useNavigate } from '@tanstack/react-router';

const RESET_URL = 'forgot-password';

const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

export default function Reset() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const navigate = useNavigate();
    const emailRef = useRef<HTMLInputElement>(null);
    const errRef = useRef<HTMLParagraphElement>(null);
    const successRef = useRef<HTMLInputElement>(null);

    // #####  2. STATE  #######

    const [email, setEmail] = useState<string>('');
    const [errMsg, setErrMsg] = useState<string>('sssssss  , ahoj');
    const [successMsg, setSuccessMsg] = useState<React.ReactNode>();

    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isTablet, setIsTablet] = useState<boolean>(window.innerWidth <= 1024);
    const [validEmail, setValidEmail] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (!isTablet) {
            emailRef?.current?.focus();
        }
    }, [isTablet]);

    useEffect(() => {
        setValidEmail(EMAIL_REGEX.test(email));
    }, [email]);

    useEffect(() => {
        setErrMsg('');
    }, [email]);

    useEffect(() => {
        const handleResize = () => setIsTablet(window.innerWidth <= 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // #####  5. EVENT HANDLERS  #####

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        setIsLoading(true);
        const emailObject = JSON.stringify({ email: email });
        const v1 = EMAIL_REGEX.test(email);
        if (!v1) {
            setErrMsg('Invalid Entry');
            return;
        }
        try {
            const res = await api.post(RESET_URL, emailObject, {
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRFToken': Cookies.get('csrftoken'),
                },
            });
            if (res.status >= 200 && res.status < 300) {
                if (res.data?.success === false) {
                    setErrMsg(res.data?.message || 'Nastala chyba');
                } else {
                    successMsgShow(res.data?.message || 'Operácia úspešná');
                }
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const serverMsg = err?.response?.data?.message || `Problém so serverom.`;
                setErrMsg(serverMsg);
            } else {
                setErrMsg('Nastala neočakávaná chyba.');
            }

            errRef?.current?.focus();
        } finally {
            setIsLoading(false);
        }
    }
    function successMsgShow(message: string) {
        // setSuccessMsg(<Success />);
        setSuccessMsg(message);

        setTimeout(() => {
            navigate({ to: '/login', replace: true });
        }, 4000);
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.layerMain}>
                    <div className={style.mainBox}>
                        <div className={style.lineLogo}>
                            <div className={style.lineGrey}>Rodinne recepty</div>
                            <div className={style.lineTrans}></div>
                        </div>
                        <div className={style.receptyLogo}>
                            <img src={receptyLogo} alt="" />
                        </div>
                        <div className={style.bottomContainer}>
                            <p>Chcete sa prihlásiť?</p>
                            <Link to="/login" className={style.resetLink}>
                                Prihlásiť sa
                            </Link>
                        </div>
                        <div className={style.loginContainer}>
                            <div className={style.topBox}>
                                <h1>Zmena hesla</h1>
                                {successMsg ? (
                                    <p
                                        ref={successRef}
                                        className={successMsg ? style.sucMsg : style.offscreen}
                                        aria-live="assertive"
                                    >
                                        {successMsg}
                                    </p>
                                ) : errMsg ? (
                                    <p
                                        ref={errRef}
                                        className={errMsg ? style.errMsg : style.offscreen}
                                        aria-live="assertive"
                                    >
                                        {errMsg}
                                    </p>
                                ) : (
                                    <p>
                                        Zadajte svoju e-mailovú adresu, na ktorú Vám obratom zašleme
                                        inštrukcie na zmenu hesla.
                                    </p>
                                )}
                            </div>
                            <div className={isLoading ? style.loadingContainer : style.hide}>
                                <FontAwesomeIcon
                                    className={style.loadingIcon}
                                    icon={faSpinner}
                                    spin
                                ></FontAwesomeIcon>
                            </div>
                            <form className={style.form} onSubmit={handleSubmit}>
                                <CSRFToken />

                                <div className={style.inputContainer}>
                                    <div className={style.inputBox}>
                                        <label className={style.label} htmlFor="email">
                                            Email:
                                            <FontAwesomeIcon
                                                icon={faCheck}
                                                className={validEmail ? style.valid : style.hide}
                                            />
                                            <FontAwesomeIcon
                                                icon={faTimes}
                                                className={
                                                    validEmail || !email
                                                        ? style.hide
                                                        : style.invalid
                                                }
                                            />
                                        </label>
                                        <input
                                            type="email"
                                            className={style.input}
                                            id="email"
                                            ref={emailRef}
                                            placeholder="Vložte svoj email"
                                            autoComplete="email"
                                            onChange={(e) => setEmail(e.target.value)}
                                            value={email}
                                            required
                                            aria-invalid={validEmail ? 'false' : 'true'}
                                        />
                                        <div className={style.icon}>
                                            <FontAwesomeIcon icon={faEnvelope} />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        className={style.button}
                                        disabled={!validEmail ? true : false}
                                    >
                                        Odoslať
                                    </button>
                                </div>
                            </form>
                        </div>
                        <div className={style.photo}></div>
                    </div>
                </div>
            </div>
        </>
    );
}
