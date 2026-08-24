import { useRef, useState, useEffect } from 'react';

import { faCheck, faTimes, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { faEye, faEyeSlash } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import style from '../assets/styles/pages/Login.module.css';
import api from '../api/axios';
import axios from 'axios';

import CSRFToken from './CSFRToken';
import Cookies from 'js-cookie';
import receptyLogo from '../image/rodinne_recepty_logo.png';
import { Dispatch, SetStateAction } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
const passwordChecks = {
    length: (p: string) => p.length >= 8,
    hasUpper: (p: string) => /[A-Z]/.test(p),
    hasLower: (p: string) => /[a-z]/.test(p),
    hasNumber: (p: string) => /[0-9]/.test(p),
    hasSpecial: (p: string) => /[!@#$%^&*]/.test(p),
};

const PWD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*()\-=_+[\]{};':"\\|,.<>/?]).{8,24}$/;
const RESET_URL = 'reset-password';

export default function ResetPassword() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const { token } = useSearch({
        from: '/reset-password',
    });

    const navigate = useNavigate();
    const errRef = useRef<HTMLParagraphElement>(null);
    const successRef = useRef<HTMLInputElement>(null);

    // #####  2. STATE  #######

    const [pwd, setPwd] = useState<string>('');
    const [showPwd, setShowPwd] = useState<boolean>(false);
    const [validPwd, setValidPwd] = useState<boolean>(false);

    const [matchPwd, setMatchPwd] = useState<string>('');
    const [showCnPwd, setShowCnPwd] = useState<boolean>(false);
    const [showInfo, setShowInfo] = useState<boolean>(false);
    const [validMatch, setValidMatch] = useState<boolean>(false);

    const [points, setPoints] = useState<number>(0);
    const [color, setColor] = useState<string>('');
    const [pwdStrength, setPwdStrength] = useState<string>('Žiadne heslo');

    const [errMsg, setErrMsg] = useState<string>('');
    const [successMsg, setSuccessMsg] = useState<string>('');

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        const currentPoints: number = Object.values(passwordChecks).filter((check) =>
            check(pwd)
        ).length;
        setPoints(currentPoints);

        if (pwd.length === 0) {
            setColor('rgb(253, 5, 5)');
            setPwdStrength('Veľmi slabé');
        } else if (currentPoints <= 2) {
            setColor('rgb(253, 63, 5)');
            setPwdStrength('Slabé');
        } else if (currentPoints <= 3) {
            setColor('rgb(253, 166, 5)');
            setPwdStrength('Stredné');
        } else if (currentPoints <= 4) {
            setColor('rgb(216, 253, 5)');
            setPwdStrength('Silné');
        } else {
            setColor('rgb(2, 170, 16)');
            setPwdStrength('Veľmi silné');
        }

        setValidPwd(currentPoints === 5);
        setValidMatch(pwd === matchPwd);
    }, [pwd, matchPwd]);

    useEffect(() => {
        setErrMsg('');
    }, [pwd, matchPwd]);

    // #####  5. EVENT HANDLERS  #####

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        const v1 = PWD_REGEX.test(pwd);
        if (!v1) {
            setErrMsg('Invalid Entry');
            return;
        }
        try {
            const response = await api.post(
                RESET_URL,

                {
                    password: pwd,
                    confirm_password: matchPwd,
                    reset_id: token,
                },

                {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': Cookies.get('csrftoken'),
                    },
                    withCredentials: true,
                }
            );

            if (response.data) {
                successMsgShow();
                setPwd('');
                setMatchPwd('');
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const serverMsg =
                    err?.response?.data?.message || err?.message || `Problém so serverom.`;
                setErrMsg(serverMsg);
            }

            errRef?.current?.focus();
        }
    }
    function successMsgShow() {
        setSuccessMsg('Heslo bolo zmenene!');

        setTimeout(() => {
            navigate({ to: '/login', replace: true });
        }, 3000);
    }
    const togglePwdVisibility = (set: Dispatch<SetStateAction<boolean>>) => {
        set((prev) => !prev);
    };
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
                            <div
                                ref={successRef}
                                className={successMsg ? style.sucMsg : style.offscreen}
                                aria-live="assertive"
                            >
                                {successMsg}
                            </div>
                            <div
                                ref={errRef}
                                className={errMsg ? style.errMsg : style.offscreen}
                                aria-live="assertive"
                            >
                                {errMsg}
                            </div>
                            <div className={style.topBox}>
                                <h1>Zmeniť heslo</h1>
                            </div>

                            <form className={style.form} onSubmit={handleSubmit}>
                                <CSRFToken />
                                <div className={style.inputContainer}>
                                    <div className={style.inputBox}>
                                        <label className={style.label} htmlFor="password">
                                            Nové heslo:
                                        </label>
                                        <FontAwesomeIcon
                                            icon={faInfoCircle}
                                            className={style.info}
                                            onClick={() => setShowInfo(!showInfo)}
                                        />
                                        <div
                                            id="status-heslo"
                                            className={`
                                    ${style.instructions} 
                                    ${showInfo ? style.isActive : ''}
                                        `}
                                        >
                                            <FontAwesomeIcon icon={faInfoCircle} />
                                            <strong>Požiadavky na heslo:</strong>
                                            <br /> 8 to 24 znakov, veľké a malé písmená, číslicu a
                                            špeciálny znak.
                                            <br />
                                            Povolené špeciálne znaky: &nbsp;
                                            <span aria-label="výkričník">!</span>
                                            <span aria-label="zavináč ">@</span>
                                            <span aria-label="mriežka">#</span>
                                            <span aria-label="značka dolára">$</span>
                                            <span aria-label="percento">%</span>
                                            <span aria-label="hviezdička">*</span>
                                        </div>
                                        <input
                                            type={showPwd ? 'text' : 'password'}
                                            className={style.input}
                                            id="password"
                                            onChange={(e) => setPwd(e.target.value)}
                                            value={pwd}
                                            required
                                            aria-invalid={validPwd ? 'false' : 'true'}
                                            aria-describedby="status-heslo"
                                        />
                                        <div className={style.semafor}>
                                            {[1, 2, 3, 4, 5].map((num: number) => (
                                                <div
                                                    id="status-heslo"
                                                    aria-label={pwdStrength}
                                                    key={num}
                                                    className={`${style.light}${
                                                        points >= num ? style.isActive : ''
                                                    }`}
                                                    style={{
                                                        backgroundColor:
                                                            points >= num ? color : 'grey',
                                                        opacity: points >= num ? 1 : 0.3,
                                                    }}
                                                ></div>
                                            ))}
                                        </div>
                                        <div
                                            className={style.icon}
                                            onClick={() => togglePwdVisibility(setShowPwd)}
                                            id="eye"
                                        >
                                            <FontAwesomeIcon
                                                icon={showPwd ? faEye : faEyeSlash}
                                                style={{
                                                    color: showPwd ? 'limegreen' : 'inherit',
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <div className={style.inputBox}>
                                        <label className={style.label} htmlFor="passwordConfirm">
                                            Potvrdiť heslo:
                                            <FontAwesomeIcon
                                                icon={faCheck}
                                                className={
                                                    validMatch && matchPwd
                                                        ? style.valid
                                                        : style.hide
                                                }
                                            />
                                            <FontAwesomeIcon
                                                icon={faTimes}
                                                className={
                                                    validMatch || !matchPwd
                                                        ? style.hide
                                                        : style.invalid
                                                }
                                            />
                                        </label>
                                        <input
                                            key={showCnPwd ? 'text' : 'password'}
                                            type={showCnPwd ? 'text' : 'password'}
                                            className={style.input}
                                            id="passwordConfirm"
                                            onChange={(e) => setMatchPwd(e.target.value)}
                                            value={matchPwd}
                                            required
                                            aria-invalid={validMatch ? 'false' : 'true'}
                                            aria-describedby="oko"
                                        />
                                        <div
                                            className={style.icon}
                                            onClick={() => togglePwdVisibility(setShowCnPwd)}
                                            id="oko"
                                        >
                                            <FontAwesomeIcon
                                                icon={showCnPwd ? faEye : faEyeSlash}
                                                style={{
                                                    color: showCnPwd ? 'limegreen' : 'inherit',
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        className={style.button}
                                        disabled={!validPwd || !validMatch ? true : false}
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
