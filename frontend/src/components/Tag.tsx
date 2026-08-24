import { useRef, useState } from 'react';
import style from '../assets/styles/components/Tag.module.css';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import axios from 'axios';
import { usePostTag } from '../hooks/mutations/usePostTag';

import { TagProps } from '../types/foodTypes';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';

export default function Tag(props: TagProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const axiosPrivate = useAxiosPrivate();
    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';
    let tagRef = useRef<HTMLInputElement>(null);

    // #####  2. STATE  #######
    const [message, setMessage] = useState<string>('');
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [addedGroup, setAddedGroup] = useState<string>('');

    const groups = props.groups ?? [];

    // #####  3. API / MUTATIONS  #####

    const postTag = usePostTag(axiosPrivate, token);

    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function showErr(message: string) {
        setErrMsg(message);

        setTimeout(() => {
            setErrMsg('');
        }, 3000);
    }
    function sortingOptions(array: any[] | undefined) {
        return array ? [...array].sort((a, b) => a.groupName.localeCompare(b.groupName)) : [];
    }

    async function handleSave(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const textTag = tagRef?.current?.value;
        if (!addedGroup) {
            showErr('Vyberte skupinu');
            return;
        }
        if (textTag) {
            try {
                await postTag.mutateAsync({
                    group: addedGroup,
                    foodTag: textTag,
                });
            } catch (err) {
                if (!axios.isAxiosError(err)) {
                    return showMessage('Neočakávaná chyba v aplikácii.', true);
                }
                if (err.response) {
                    const status = err.response.status;
                    const serverData = err.response.data;
                    switch (status) {
                        case 400:
                            return showMessage(
                                serverData?.unit || serverData?.message || 'Neplatné údaje.',
                                true
                            );
                        case 401:
                            return showMessage('Relácia vypršala, prihláste sa znova.', true);
                        case 409:
                            return showMessage('Dané označenie už v databáze existuje.', true);
                        case 500:
                            return showMessage('Chyba na strane servera. Skúste neskôr.', true);
                        default:
                            return showMessage(
                                `Chyba (${status}): ${serverData?.message || 'Skúste to znova.'}`,
                                true
                            );
                    }
                }
                if (err.request) {
                    return showMessage(
                        'Server neodpovedá. Skontrolujte internetové pripojenie.',
                        true
                    );
                }
                return showMessage('Požiadavku nebolo možné odoslať.', true);
            } finally {
                setAddedGroup('');
                if (tagRef.current) tagRef.current.value = '';
            }
        } else {
            setAddedGroup('');
            if (tagRef.current) tagRef.current.value = '';
            showErr('Vložte nový tag');
        }
    }
    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
    }

    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }
    return (
        <>
            <div className={style.main}>
                <form className={style.form} onSubmit={handleSave}>
                    <label className={style.label} htmlFor="Oznacenie">
                        Označenie
                    </label>

                    <select
                        className={style.inputTagGroup}
                        onChange={(e) => setAddedGroup(e.target.value)}
                        value={addedGroup}
                    >
                        <option value="">Vyberte...</option>
                        {sortingOptions(groups).map(
                            (group) =>
                                group && (
                                    <option key={group.id || group.groupName} value={group.id}>
                                        {group.groupName}
                                    </option>
                                )
                        )}
                    </select>
                    <input
                        type="text"
                        className={style.inputTagGroup}
                        id="Oznacenie"
                        placeholder="Vložiť.."
                        ref={tagRef}
                        aria-describedby={errMsg ? 'name-error' : undefined}
                        aria-required="true"
                        aria-invalid={errMsg ? 'true' : 'false'}
                    ></input>
                    <button className={style.button}>Uložiť</button>
                </form>
            </div>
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
