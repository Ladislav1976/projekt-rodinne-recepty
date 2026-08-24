import { useState } from 'react';
import style from '../assets/styles/components/StepInputMobile.module.css';
import { StepMobileProps, TStepWithStatus } from '../types/foodTypes';

export default function StepMobile(props: StepMobileProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######
    const [step, setStep] = useState<TStepWithStatus>(props.step);

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function handleUpdateStep(event: React.ChangeEvent<HTMLTextAreaElement>) {
        setStep({
            ...step,
            step: event.target.value,
        });
    }

    function handleSave() {
        if (step) {
            props.handleOnChange(step.step);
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
                    value={step.step}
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
