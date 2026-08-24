import { useEffect, useState } from 'react';
import style from '../assets/styles/components/StepsInput.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faTrash,
    faCheck,
    faXmark,
    faFloppyDisk,
    faPlus,
    faAngleDown,
    faTrashCanArrowUp,
    faAngleUp,
} from '@fortawesome/free-solid-svg-icons';
import ModalStep from '../modals/ModalStep';
import StepInputMobile from './StepInputMobile';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { useRestoreStep } from '../hooks/mutations/useRestoreStep';
import { TStepWithStatus, StepsInputProps, StepsProps } from '../types/foodTypes';
import StepMobile from './StepMobile';

function Step(props: StepsProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();

    // #####  2. STATE  #######

    const [step, setStep] = useState<TStepWithStatus>(props.step);
    const [stepDefault, setStepDefault] = useState<string>('');
    const [modalStepFlag, setModalStepFlag] = useState<boolean>(false);

    const isHighlighted = !!props.is_deleted && props.deleted_at === step?.deleted_at;
    const component = props.component;
    // #####  3. API / MUTATIONS  #####

    const restoreStep = useRestoreStep(
        axiosPrivate,
        props.showMessage,
        props.setIsSaving,
        props.foodId
    );

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        setStep(props.step);
    }, [props.step]);

    // #####  5. EVENT HANDLERS  #####

    function handleUpdateStep(stepToAdd: string) {
        if (stepToAdd !== null) {
            if (stepDefault === '') {
                setStepDefault(stepToAdd);
                setStep({
                    ...step,
                    step: stepToAdd,
                });
            } else {
                setStep({
                    ...step,
                    step: stepToAdd,
                });
            }
        }
    }
    function handleCancelStep() {
        if (stepDefault !== '') {
            setStep({
                ...step,
                step: stepDefault,
            });
            setStepDefault('');
        }
    }

    function handleUpdateStepList(step: TStepWithStatus) {
        props.updateStepList?.(step);
        setStepDefault('');
    }
    function handleStepMove(move: number, step: TStepWithStatus) {
        props.stepMove?.(move, step);
    }
    function openModal() {
        setModalStepFlag(true);
    }
    async function handleRestoreStep() {
        if (component === 'viewComponent') {
            props.setIsSaving?.(true);
            restoreStep.mutate({ id: step.id, deleted_at: props.deleted_at });
        }
    }

    return (
        <>
            <div
                className={
                    component === 'viewComponent' ? style.stepContainerView : style.stepContainer
                }
            >
                <div className={style.stepId}>{props.index + 1}.</div>

                {component === 'viewComponent' && (
                    <>
                        <div
                            className={style.stepTextView}
                            style={{
                                fontWeight: isHighlighted ? 'bold' : undefined,
                                backgroundColor: isHighlighted ? '#e6f4ea' : undefined,
                                border: isHighlighted ? '1px solid #34a853' : undefined,
                                boxShadow: isHighlighted ? '0 2px 4px rgba(0,0,0,0.05)' : undefined,
                            }}
                        >
                            {step?.step}

                            {props.is_deleted && props.deleted_at !== step?.deleted_at && (
                                <button
                                    className={style.restoreButton}
                                    onClick={handleRestoreStep}
                                    style={{
                                        color: props.deleted_at === step?.deleted_at ? 'red' : '',
                                    }}
                                    type="button"
                                    aria-label="Znovu obnoviť postup"
                                    title="Znovu obnoviť postup"
                                >
                                    <FontAwesomeIcon
                                        className={style.faTrashCan}
                                        icon={faTrashCanArrowUp}
                                    />
                                </button>
                            )}
                        </div>
                    </>
                )}
                {(component === 'editComponent' || component === 'newComponent') && (
                    <>
                        <div className={style.buttonForStepText} onClick={openModal}></div>
                        <textarea
                            className={style.stepText}
                            rows={10}
                            aria-label="Existujúci postup prípravy"
                            value={step?.step || ''}
                            onChange={(event) => handleUpdateStep(event.target.value)}
                        />
                    </>
                )}

                {(component === 'editComponent' || component === 'newComponent') && (
                    <div className={style.iconBox}>
                        <button
                            className={stepDefault === '' ? style.okButton : style.editButton}
                            onClick={() => handleUpdateStepList(step)}
                            type="button"
                            aria-label={stepDefault === '' ? 'Postup je uložený' : 'Uložiť postup'}
                            title={stepDefault === '' ? 'Postup je uložený' : 'Uložiť postup'}
                        >
                            <FontAwesomeIcon
                                color={stepDefault === '' ? '#558113' : '#fd0000'}
                                icon={stepDefault === '' ? faCheck : faFloppyDisk}
                            />
                        </button>

                        <button
                            className={style.deleteButton}
                            onClick={() => {
                                props.handleStepDelete(step);
                            }}
                            type="button"
                            aria-label="Vymazať"
                            title="Vymazať"
                        >
                            <FontAwesomeIcon icon={faTrash} />
                        </button>
                        {stepDefault !== '' && (
                            <button
                                className={style.cancelButton}
                                onClick={() => handleCancelStep()}
                                type="button"
                                aria-label="Zrušiť"
                                title="Zrušiť"
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        )}
                    </div>
                )}

                {(component === 'editComponent' || component === 'newComponent') && (
                    <div className={style.upDownBox}>
                        <button
                            className={style.arrow}
                            onClick={() => {
                                handleStepMove(-1, step);
                            }}
                            type="button"
                            aria-label="Šípka hore"
                        >
                            <FontAwesomeIcon icon={faAngleUp}></FontAwesomeIcon>
                        </button>
                        <button
                            className={style.arrow}
                            onClick={() => {
                                handleStepMove(1, step);
                            }}
                            type="button"
                            aria-label="Šípka dole"
                        >
                            <FontAwesomeIcon icon={faAngleDown}></FontAwesomeIcon>
                        </button>
                    </div>
                )}
            </div>
            <ModalStep visible={modalStepFlag} setModalFlag={setModalStepFlag}>
                <StepMobile
                    step={step}
                    index={props.index + 1}
                    handleOnChange={handleUpdateStep}
                    handleUpdateList={handleUpdateStepList}
                    setModalFlag={setModalStepFlag}
                />
            </ModalStep>
        </>
    );
}

export default function StepsInput(props: StepsInputProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######

    const [addedStep, setAddedStep] = useState<string>('');
    const [modalStepFlag, setModalStepFlag] = useState<boolean>(false);

    const component = props.component;
    let stepsList = props.stepsList ?? [];
    let uniqueID = new Date().toISOString();

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function handleChangeStep(step: string) {
        if (step) {
            setAddedStep(step);
        }
    }

    function addStep(step: string) {
        if (!step) {
            props.handleSetModalErrorMissing?.('Doplňte chýbajúci postup.');
        } else {
            props.handleAddStep?.(
                {
                    id: uniqueID,
                    step: step,
                    statusDelete: false,
                    deleted_at: null,
                    is_deleted: false,
                    position: 1,
                },
                stepsList
            );

            setAddedStep('');
        }
    }

    function handleStepDelete(step: TStepWithStatus) {
        if (step !== null) {
            props.markStepAsDeleted?.(step);
        }
    }

    function openModal() {
        setModalStepFlag(true);
    }

    return (
        <>
            <div className={style.steps}>
                <div className={style.stepBox}>
                    <div className={style.title}>
                        <p>Postup</p>
                    </div>
                    {(component === 'editComponent' || component === 'newComponent') && (
                        <>
                            <div className={style.buttonForNewStepText} onClick={openModal}></div>
                            <textarea
                                className={style.newStepText}
                                placeholder="Pridať postup prípravy..."
                                aria-label="Nový postup prípravy"
                                rows={10}
                                value={addedStep}
                                onChange={(e) => handleChangeStep(e.target.value)}
                            />
                            <button
                                className={style.newStepButton}
                                onClick={() => {
                                    addStep(addedStep);
                                }}
                                type="button"
                                aria-label="Pridať postup"
                                title="Pridať postup"
                            >
                                <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                            </button>
                        </>
                    )}
                </div>
                <div className={style.addedStep}>
                    {stepsList
                        .filter((a: { statusDelete: boolean }) => a.statusDelete === false)
                        .map((step: TStepWithStatus, index: number) => {
                            return (
                                <Step
                                    step={step}
                                    index={index}
                                    key={step.id}
                                    updateStepList={props.updateStepList}
                                    handleStepDelete={handleStepDelete}
                                    stepMove={props.stepMove}
                                    component={component}
                                    is_deleted={props.is_deleted}
                                    deleted_at={props.deleted_at}
                                    foodId={props.foodId ?? null}
                                    showMessage={props.showMessage || (() => {})}
                                    setIsSaving={props.setIsSaving || (() => {})}
                                />
                            );
                        })}
                </div>
                <ModalStep visible={modalStepFlag} setModalFlag={setModalStepFlag}>
                    <StepInputMobile
                        step={addedStep}
                        index={'N'}
                        handleOnChange={handleChangeStep}
                        handleUpdateList={addStep}
                        setModalFlag={setModalStepFlag}
                    />
                </ModalStep>
            </div>
        </>
    );
}
