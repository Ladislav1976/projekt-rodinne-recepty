import { useState, useEffect } from 'react';

import { faCheck, faTimes, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { faEye, faEyeSlash } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import style from '../assets/styles/components/ChangePassword.module.css';

import CSRFToken from '../page/CSFRToken';

import { Dispatch, SetStateAction } from 'react';

import useInput from '../hooks/useInput';
import { usePostPasswordChange } from '../hooks/mutations/usePostPasswordChange';
import { IChangePassword } from '../types/foodTypes';
const passwordChecks = {
    length: (p: string) => p.length >= 8,
    hasUpper: (p: string) => /[A-Z]/.test(p),
    hasLower: (p: string) => /[a-z]/.test(p),
    hasNumber: (p: string) => /[0-9]/.test(p),
    hasSpecial: (p: string) => /[!@#$%^&*]/.test(p),
};

const PWD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*()\-=_+[\]{};':"\\|,.<>/?]).{8,24}$/;

export default function ChangePassword(props: IChangePassword) {
    // #####  1. DATA HOOKS & ROUTING  #####

    // #####  2. STATE  #######
    const email = props.userQf?.email || '';
    const [showOldPwd, setShowOldPwd] = useState<boolean>(false);
    const [oldPwd, resetOldPwd, oldPwdAttribs] = useInput('oldPwd', '');
    const [pwd, resetPwd, pwdAttribs] = useInput('pwd', '');
    const [matchPwd, resetMatchPwd, matchPwdAttribs] = useInput('matchPwd', '');

    const [showPwd, setShowPwd] = useState<boolean>(false);
    const [validPwd, setValidPwd] = useState<boolean>(false);

    const [showCnPwd, setShowCnPwd] = useState<boolean>(false);
    const [showInfo, setShowInfo] = useState<boolean>(false);
    const [validMatch, setValidMatch] = useState<boolean>(false);

    const [points, setPoints] = useState<number>(0);
    const [color, setColor] = useState<string>('');
    const [pwdStrength, setPwdStrength] = useState<string>('Žiadne heslo');
    const setIsSaving = props.setIsSaving;
    const handlePswChangeSuccess = props.handlePswChangeSuccess;
    const setModalLoadingFlag = props.setModalLoadingFlag;

    // #####  3. API / MUTATIONS  #####

    const passwordChange = usePostPasswordChange({
        resetOldPwd,
        resetPwd,
        resetMatchPwd,
        setIsSaving,
        handlePswChangeSuccess,
    });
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

    // #####  5. EVENT HANDLERS  #####

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        const v1 = PWD_REGEX.test(pwd);
        if (!v1) {
            props.showMessage('Neplatne heslo', true);
            return;
        }
        setModalLoadingFlag(true);
        passwordChange.mutate({
            old_password: oldPwd,
            password: pwd,
            confirm_password: matchPwd,
        });
    }

    const togglePwdVisibility = (set: Dispatch<SetStateAction<boolean>>) => {
        set((prev) => !prev);
    };
    return (
        <>
            <div className={style.changePasswordContainer}>
                <form className={style.form} onSubmit={handleSubmit}>
                    <CSRFToken />
                    <div className={style.inputContainer}>
                        <div className={style.inputBox} style={{ display: 'none' }}>
                            <label className={style.label} htmlFor="email">
                                Email:
                            </label>
                            <input
                                type="email"
                                className={style.input}
                                name="email"
                                id="email"
                                autoComplete="email"
                                value={email}
                                readOnly
                            />
                        </div>
                        <div className={style.inputBox}>
                            <label className={style.label} htmlFor="currentPassword">
                                Pôvodné heslo:
                            </label>
                            <input
                                key={showOldPwd ? 'text' : 'password'}
                                type={showOldPwd ? 'text' : 'password'}
                                className={style.input}
                                name="currentPassword"
                                id="currentPassword"
                                autoComplete="current-password"
                                {...oldPwdAttribs}
                                required
                                aria-describedby="oko-currentPassword"
                            />
                            <div
                                className={style.icon}
                                onClick={() => togglePwdVisibility(setShowOldPwd)}
                                id="oko-currentPassword"
                            >
                                <FontAwesomeIcon
                                    icon={showOldPwd ? faEye : faEyeSlash}
                                    style={{
                                        color: showOldPwd ? 'limegreen' : 'inherit',
                                    }}
                                />
                            </div>
                        </div>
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
                                <br /> 8 to 24 znakov, veľké a malé písmená, číslicu a špeciálny
                                znak.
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
                                {...pwdAttribs}
                                required
                                aria-invalid={validPwd ? 'false' : 'true'}
                                aria-describedby="status-heslo"
                                autoComplete="new-password"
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
                                            backgroundColor: points >= num ? color : 'grey',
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
                                    className={validMatch && matchPwd ? style.valid : style.hide}
                                />
                                <FontAwesomeIcon
                                    icon={faTimes}
                                    className={validMatch || !matchPwd ? style.hide : style.invalid}
                                />
                            </label>
                            <input
                                key={showCnPwd ? 'text' : 'password'}
                                type={showCnPwd ? 'text' : 'password'}
                                className={style.input}
                                id="passwordConfirm"
                                {...matchPwdAttribs}
                                autoComplete="new-password"
                                name="passwordConfirm"
                                required
                                aria-invalid={validMatch ? 'false' : 'true'}
                                aria-describedby="oko-passwordConfirm"
                            />
                            <div
                                className={style.icon}
                                onClick={() => togglePwdVisibility(setShowCnPwd)}
                                id="oko-passwordConfirm"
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
        </>
    );
}
