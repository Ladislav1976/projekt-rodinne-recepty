import style from '../assets/styles/pages/Units.module.css';

import Unit from '../components/Unit';

import { useUnit } from '../hooks/queries/useUnit';
import useAxiosPrivate from '../hooks/useAxiosPrivate';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleDown, faAngleUp, faTrash } from '@fortawesome/free-solid-svg-icons';
import Modal from '../modals/Modal';

import { useDeleteUnit } from '../hooks/mutations/useDeleteUnit';
import { useEffect, useState } from 'react';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { usePutUnits } from '../hooks/mutations/usePutUnits';
import Confirm from '../reports/Confirm';

import { IUnit } from '../types/foodTypes';
import SaveLoading from '../reports/SaveLoading';
import PanelAdmin from '../components/PanelAdmin';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
export default function Units() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const axiosPrivate = useAxiosPrivate();
    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';
    const controller = new AbortController();

    // #####  2. STATE  #######

    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');

    const [unitToDelete, setUnitToDelete] = useState<IUnit>();

    // #####  3. API / MUTATIONS  #####

    const unitQf = useUnit(axiosPrivate, isSaving, token);

    const deleteUnit = useDeleteUnit(
        axiosPrivate,
        handleDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag
    );
    const putUnit = usePutUnits(axiosPrivate, showMessage, setIsSaving, controller, token);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    // #####  5. EVENT HANDLERS  #####

    function handleUnitDelete(unit: IUnit) {
        if (!Number.isInteger(unit.id)) return;
        setUnitToDelete(unit);
        setMessage(`Táto jednotka "${unit.unit}" bude natrvalo vymazaná.`);
        setModalDeleteFlag(true);
    }
    function handleDeleteSuccess(message: string, isError: boolean) {
        setModalDeleteFlag(false);
        showMessage(message, isError);
    }
    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        setTimeout(() => {}, 3000);
    }

    function handleCloseModalMessage() {
        setModalMessageFlag(false);
        setMessage('');
        setErrMsg('');
        setIsSaving(false);
    }
    function deleteTagCanceled() {
        setModalDeleteFlag(false);

        setUnitToDelete(undefined);
    }

    function getPosition(elementToFind: number, arrayElements: IUnit[]) {
        var i;
        for (i = 0; i < arrayElements.length; i += 1) {
            if (arrayElements[i].id === elementToFind) {
                return i;
            }
        }
        return null;
    }
    function itemMove(move: number, item: IUnit, array: IUnit[]): IUnit[] {
        let position = getPosition(item.id, array);

        if (position !== null) {
            let newArray = array.slice();
            if (move > 0) {
                if (position < -1 + array.length) {
                    newArray.splice(position, 1);
                    newArray.splice(position + move, 0, item);
                    return newArray;
                } else {
                    return array;
                }
            }
            if (move < 0) {
                if (position > 0) {
                    newArray.splice(position, 1);
                    newArray.splice(position - 1, 0, item);
                    return newArray;
                } else {
                    return array;
                }
            }
        }
        return array;
    }
    const hasOrderChanged = (oldList: IUnit[], newList: IUnit[]) => {
        if (!oldList || !newList || oldList.length !== newList.length) return true;

        return newList.some((item, index) => item.id !== oldList[index].id);
    };
    function moveUnits(move: number, unit: IUnit) {
        const currentUnits = unitQf?.data || [];

        const newPrev: IUnit[] = itemMove(move, unit, currentUnits);
        if (hasOrderChanged(currentUnits, newPrev)) {
            handlePutUnit(newPrev);
        }
    }

    function zeroAllowedChange(unit: IUnit) {
        const currentUnits = unitQf.data || [];
        const newPrev: IUnit[] = currentUnits.map((u: IUnit) =>
            u.id === unit.id ? { ...u, zeroAllowed: !u.zeroAllowed } : u
        );
        handlePutUnit(newPrev);
    }

    function handlePutUnit(units: IUnit[]) {
        setIsSaving(true);
        const unitsForPost: IUnit[] = units.map((unit: IUnit, index: number) => {
            return { ...unit, position: index + 1 };
        });
        putUnit.mutate(unitsForPost);
    }

    function handleDeleteUnit() {
        if (unitToDelete?.id === undefined || !Number.isInteger(unitToDelete?.id)) return;
        const id: number = unitToDelete?.id;

        deleteUnit.mutate({ id: id });
    }

    function handleDelete() {
        if (unitToDelete) {
            handleDeleteUnit();
        }
    }

    if (unitQf.isError) {
        return <div className={style.error}>Chyba pri načítaní dát.</div>;
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.units}>
                    <PanelAdmin />
                    <div className={style.container}>
                        <div className={style.containerJednotky}>
                            <h3>Jednotky</h3>
                            <div className={style.inputContainer}>
                                <Unit />
                            </div>
                            <div className={style.unitContainer}>
                                {unitQf.data?.length ? (
                                    <table className={`${style.tagTable} ${style.unit}`}>
                                        <thead>
                                            <tr>
                                                <th>Jednotka</th>
                                                <th>Zero</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {unitQf.isSuccess &&
                                                (unitQf.data || []).map(
                                                    (unit: IUnit, index: number) => (
                                                        <tr
                                                            key={
                                                                unit.id
                                                                    ? `unit-${unit.id}`
                                                                    : `unit-new-${index}`
                                                            }
                                                        >
                                                            <td className={style.groupHeaderCell}>
                                                                <div>{unit.unit}</div>
                                                                <div className={style.upDownIcons}>
                                                                    <button
                                                                        className={style.arrow}
                                                                        onClick={() => {
                                                                            moveUnits(-1, unit);
                                                                        }}
                                                                        disabled={putUnit.isPending}
                                                                        type="button"
                                                                        aria-label="Šípka hore"
                                                                    >
                                                                        <FontAwesomeIcon
                                                                            icon={faAngleUp}
                                                                        ></FontAwesomeIcon>
                                                                    </button>
                                                                    <button
                                                                        className={style.arrow}
                                                                        onClick={() => {
                                                                            moveUnits(1, unit);
                                                                        }}
                                                                        disabled={putUnit.isPending}
                                                                        type="button"
                                                                        aria-label="Šípka dole"
                                                                    >
                                                                        <FontAwesomeIcon
                                                                            icon={faAngleDown}
                                                                        ></FontAwesomeIcon>
                                                                    </button>
                                                                </div>
                                                                <button
                                                                    className={style.deleteButton}
                                                                    onClick={() => {
                                                                        handleUnitDelete(unit);
                                                                    }}
                                                                    aria-label="Vymazať jednotku"
                                                                    title="Vymazať jednotku"
                                                                >
                                                                    <FontAwesomeIcon
                                                                        icon={faTrash}
                                                                    />
                                                                </button>
                                                            </td>
                                                            <td>
                                                                <input
                                                                    type="checkbox"
                                                                    aria-label="Checkbox pre jednotku"
                                                                    className={style.checkboxUnit}
                                                                    checked={unit.zeroAllowed}
                                                                    id={`zeroAllowed-${unit.id}`}
                                                                    onChange={() =>
                                                                        zeroAllowedChange(unit)
                                                                    }
                                                                />
                                                                <label
                                                                    className={style.zeroButton}
                                                                    htmlFor={`zeroAllowed-${unit.id}`}
                                                                ></label>
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                        </tbody>
                                    </table>
                                ) : (
                                    <p className={style.emptyMessage}>
                                        Zoznam jednotiek nie je dostupný
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <Modal visible={modalDeleteFlag} setModalFlag={setModalDeleteFlag}>
                <Confirm
                    setModalLoadingFlag={setModalLoadingFlag}
                    setModalDeleteFlag={setModalDeleteFlag}
                    message={message}
                    do={handleDelete}
                    isSaving={isSaving}
                    setIsSaving={setIsSaving}
                    cancel={deleteTagCanceled}
                    onCancel={'Zrušiť'}
                    onConfirm={'Vymazať'}
                    isDelete={true}
                ></Confirm>
            </Modal>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading />
            </Modal>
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
