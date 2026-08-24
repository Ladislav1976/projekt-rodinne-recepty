import style from '../assets/styles/reports/Message.module.css';
import { useEffect, useRef, useState } from 'react';
import { MessageProps } from '../types/foodTypes';

export default function Message(props: MessageProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const desktopRef = useRef<HTMLHeadingElement>(null);
    const mobileRef = useRef<HTMLParagraphElement>(null);
    // #####  2. STATE  #######

    const [isVisible, setIsVisible] = useState(false);
    const isError = props.isError;

    const setModalFlag = props.setModalFlag;

    // #####  3. USE_EFFECTS  #####

    useEffect(() => {
        setIsVisible(true);
        desktopRef?.current?.focus();
        if (!isError) {
            setTimeout(() => {
                setIsVisible(false);
            }, 2000);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <div className={`${style.box} ${isError ? style.isError : style.isSuccess}`}>
                {!isError && (
                    <svg
                        className={style.successIcon}
                        xmlns="http://www.w3.org/2000/svg"
                        height="36px"
                        viewBox="0 -960 960 960"
                        width="36px"
                        fill="#2e7d32"
                    >
                        <path d="m424-296 282-282-56-56-226 226-114-114-56 56 170 170Zm56 216q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
                    </svg>
                )}

                {isError && (
                    <svg
                        className={style.errorIcon}
                        xmlns="http://www.w3.org/2000/svg"
                        height="36px"
                        viewBox="0 -960 960 960"
                        width="36px"
                        fill="#7f1d1d"
                    >
                        <path d="M508.5-291.5Q520-303 520-320t-11.5-28.5Q497-360 480-360t-28.5 11.5Q440-337 440-320t11.5 28.5Q463-280 480-280t28.5-11.5ZM440-440h80v-240h-80v240Zm40 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
                    </svg>
                )}
                <p
                    className={style.messageText}
                    ref={desktopRef}
                    aria-live={isError ? 'assertive' : 'polite'}
                >
                    {props.item}
                </p>
                {isError && (
                    <button
                        className={style.cancelBtn}
                        onClick={() => setModalFlag(false)}
                        type="button"
                        aria-label="Zrušiť"
                        title="Zrušiť"
                    >
                        <svg
                            className={style.cancelIcon}
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 -960 960 960"
                            fill="#7f1d1d"
                        >
                            <path d="m336-280-56-56 144-144-144-143 56-56 144 144 143-144 56 56-144 143 144 144-56 56-143-144-144 144Z" />
                        </svg>
                    </button>
                )}
            </div>
            <div className={`${style.boxOverlay} ${isVisible ? style.active : ''}`}>
                <div className={`${style.boxMobile} ${isError ? style.isError : style.isSuccess}`}>
                    {!isError && (
                        <svg
                            className={style.successIcon}
                            xmlns="http://www.w3.org/2000/svg"
                            height="22px"
                            viewBox="0 -960 960 960"
                            width="22px"
                            fill="#2e7d32"
                        >
                            <path d="m424-296 282-282-56-56-226 226-114-114-56 56 170 170Zm56 216q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
                        </svg>
                    )}

                    {isError && (
                        <svg
                            className={style.errorIcon}
                            xmlns="http://www.w3.org/2000/svg"
                            height="22px"
                            viewBox="0 -960 960 960"
                            width="22px"
                            fill="#7f1d1d"
                        >
                            <path d="M508.5-291.5Q520-303 520-320t-11.5-28.5Q497-360 480-360t-28.5 11.5Q440-337 440-320t11.5 28.5Q463-280 480-280t28.5-11.5ZM440-440h80v-240h-80v240Zm40 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
                        </svg>
                    )}

                    <p
                        className={style.messageText}
                        ref={mobileRef}
                        aria-live={isError ? 'assertive' : 'polite'}
                    >
                        {props.item}
                    </p>
                    {isError && (
                        <button
                            className={style.cancelBtn}
                            onClick={() => {
                                setIsVisible(false);
                                setModalFlag(false);
                            }}
                            type="button"
                            aria-label="Zrušiť"
                            title="Zrušiť"
                        >
                            <svg
                                className={style.cancelIcon}
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 -960 960 960"
                                fill="#7f1d1d"
                            >
                                <path d="m336-280-56-56 144-144-144-143 56-56 144 144 143-144 56 56-144 143 144 144-56 56-143-144-144 144Z" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>
        </>
    );
}
