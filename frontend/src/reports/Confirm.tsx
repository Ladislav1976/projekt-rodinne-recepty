import style from '../assets/styles/reports/Confirm.module.css';
import { useRef, useEffect, useState } from 'react';
import { ConfirmProps } from '../types/foodTypes';

export default function Confirm(props: ConfirmProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const cancelRef = useRef<HTMLButtonElement>(null);

    // #####  2. STATE  #######
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const isSaving = props.isSaving;
    const setModalLoadingFlag = props.setModalLoadingFlag;
    const setModalDeleteFlag = props.setModalDeleteFlag;
    const onCancel = props.onCancel;
    const onConfirm = props.onConfirm;
    const isDelete = props.isDelete;

    const setIsSaving = props.setIsSaving;

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        cancelRef?.current?.focus();
    }, []);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // #####  5. EVENT HANDLERS  #####

    function handleDelete(event: React.SubmitEvent<HTMLFormElement>) {
        if (event) event.preventDefault();
        props.cancel();
        setModalDeleteFlag(false);
        setModalLoadingFlag(true);
        setIsSaving(true);

        props.do();
    }

    return (
        <>
            {!isMobile ? (
                <div className={style.box}>
                    <>
                        <p>
                            <strong>{props.message}</strong>
                            <br />
                            Chcete pokračovať?
                        </p>

                        <form
                            id="main-food-form"
                            className={style.buttonContainer}
                            onSubmit={handleDelete}
                        >
                            <button
                                ref={cancelRef}
                                className={`${style.button} ${style.cancel}`}
                                onClick={props.cancel}
                                disabled={isSaving}
                            >
                                {onCancel}
                            </button>
                            <button
                                className={`${style.button} ${style.confirm} ${isDelete ? style.delete : ''}`}
                                type="submit"
                                disabled={isSaving}
                            >
                                {onConfirm}
                            </button>
                        </form>
                    </>
                </div>
            ) : (
                <div className={style.boxOverlay} onClick={props.cancel}>
                    <div className={style.boxMobile} onClick={(e) => e.stopPropagation()}>
                        <>
                            <p>
                                <strong>{props.message}</strong>
                                <br />
                                Chcete pokračovať?
                            </p>

                            <form className={style.buttonContainer} onSubmit={handleDelete}>
                                <button
                                    className={`${style.button} ${style.false}`}
                                    onClick={props.cancel}
                                    type="button"
                                    disabled={isSaving}
                                    ref={cancelRef}
                                >
                                    {onCancel}
                                </button>
                                <button
                                    className={`${style.button} ${style.confirm} ${isDelete ? style.delete : ''}`}
                                    type="submit"
                                    disabled={isSaving}
                                >
                                    {onConfirm}
                                </button>
                            </form>
                        </>
                    </div>
                </div>
            )}
        </>
    );
}
