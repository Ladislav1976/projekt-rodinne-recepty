import { useRef, useState, useEffect } from 'react';

import style from '../assets/styles/pages/Login.module.css';

import { Link, useLocation } from '@tanstack/react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import useInput from '../hooks/useInput';
import receptyLogo from '../image/rodinne_recepty_logo.png';
import { faEye, faEyeSlash, faEnvelope } from '@fortawesome/free-regular-svg-icons';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { usePostLogin } from '../hooks/mutations/usePostLogin';

const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

export default function Login() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const location = useLocation();

    const sr = location.search as Record<string, any>;
    const { from: pathname, ...searchParams } = sr;
    const navigateTo = pathname || '/';

    const emailRef = useRef<HTMLInputElement>(null);
    const errRef = useRef<HTMLParagraphElement>(null);

    // #####  2. STATE  #######

    const [email, , emailAttribs] = useInput('email', '');
    const [pwd, setPwd] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isTablet, setIsTablet] = useState<boolean>(window.innerWidth <= 1024);
    const [showPwd, setShowPwd] = useState<boolean>(false);
    const [errMsg, setErrMsg] = useState<string>('');
    const [validEmail, setValidEmail] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####

    const login = usePostLogin({
        navigateTo: navigateTo,
        navigateSearch: searchParams,
        setIsLoading,
        handlerSetErrMessage,
    });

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
    }, [email, pwd]);

    useEffect(() => {
        if (!isTablet) {
            errRef?.current?.focus();
        }
    }, [errMsg, isTablet]);

    useEffect(() => {
        const handleResize = () => setIsTablet(window.innerWidth <= 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // #####  5. EVENT HANDLERS  #####

    const togglePwdVisibility = () => {
        setShowPwd((prev) => !prev);
    };

    function handlerSetErrMessage(message: string) {
        setErrMsg(message);
        setTimeout(() => {
            setErrMsg('');
        }, 5000);
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsLoading(true);
        const v1 = EMAIL_REGEX.test(email);
        if (!v1) {
            setErrMsg('Invalid Entry');
            return;
        }
        login.mutate({ email: email, password: pwd });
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
                            <img src={receptyLogo} alt="Rodinné recepty - logo" />
                        </div>
                        <div className={style.loginContainer}>
                            <p
                                ref={errRef}
                                className={errMsg ? style.errMsg : style.offscreen}
                                aria-live="assertive"
                            >
                                {errMsg}
                            </p>
                            <div className={style.topBox}>
                                <h1>Vitajte späť!</h1>
                                <h4>Prihláste sa</h4>
                                <div className={isLoading ? style.loadingContainer : style.hide}>
                                    <FontAwesomeIcon
                                        className={style.loadingIcon}
                                        icon={faSpinner}
                                        spin
                                    ></FontAwesomeIcon>
                                </div>
                            </div>
                            <form className={style.form} onSubmit={handleSubmit}>
                                <div className={style.inputContainer}>
                                    <div className={style.inputBox}>
                                        <label htmlFor="email" className={style.visuallyHidden}>
                                            Emailová adresa
                                        </label>
                                        <input
                                            type="email"
                                            className={style.input}
                                            id="email"
                                            ref={emailRef}
                                            aria-label="Emailová adresa"
                                            placeholder="Vložte svoj email"
                                            autoComplete="email"
                                            {...emailAttribs}
                                            required
                                            aria-invalid={validEmail ? 'false' : 'true'}
                                        />
                                        <div className={style.icon}>
                                            <FontAwesomeIcon icon={faEnvelope} />
                                        </div>
                                    </div>
                                    <div className={style.inputBox}>
                                        <label htmlFor="Heslo" className={style.visuallyHidden}>
                                            Heslo
                                        </label>
                                        <input
                                            key={showPwd ? 'text' : 'password'}
                                            type={showPwd ? 'text' : 'password'}
                                            className={style.input}
                                            aria-label="Heslo"
                                            id="Heslo"
                                            onChange={(e) => setPwd(e.target.value)}
                                            value={pwd}
                                            required
                                            autoComplete="current-password"
                                        />
                                        <div className={style.icon} id="eye">
                                            <FontAwesomeIcon
                                                icon={showPwd ? faEye : faEyeSlash}
                                                onClick={togglePwdVisibility}
                                                style={{
                                                    color: showPwd ? 'limegreen' : 'inherit',
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        className={style.button}
                                        disabled={!validEmail || isLoading}
                                    >
                                        Odoslať
                                    </button>
                                </div>
                            </form>
                        </div>
                        <div className={style.bottomContainer}>
                            <p>Zabudli ste svoje heslo?</p>
                            <Link to="/reset" className={style.resetLink}>
                                Zmeniť heslo
                            </Link>
                        </div>
                        <div className={style.photo}></div>
                    </div>
                </div>
            </div>
        </>
    );
}
