import { useState } from 'react';
import style from '../assets/styles/components/StepInputMobile.module.css';
import { StepInputMobileProps } from '../types/foodTypes';

export default function StepInputMobile(props: StepInputMobileProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######
    const [step, setStep] = useState<string>();

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    // #####  5. EVENT HANDLERS  #####

    function handleUpdateStep(event: React.ChangeEvent<HTMLTextAreaElement>) {
        setStep(event.target.value);
    }

    function handleSave() {
        if (step) {
            props.handleOnChange(step);
            props.handleUpdateList(step);
            props.setModalFlag(false);
        }
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.stepId}>{props.index}.</div>

                <textarea
                    className={style.stepText}
                    value={step}
                    id="step"
                    autoComplete="off"
                    onChange={handleUpdateStep}
                />
                <div className={style.buttonContainer}>
                    <button
                        className={`${style.button} ${style.cancel}`}
                        onClick={() => props.setModalFlag(false)}
                    >
                        Zrušiť
                    </button>
                    <button
                        className={`${style.button} `}
                        onClick={handleSave}
                        disabled={!step ? true : false}
                    >
                        Uložiť
                    </button>
                </div>
            </div>
        </>
    );
}
