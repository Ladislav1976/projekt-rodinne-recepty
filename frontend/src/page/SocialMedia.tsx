import style from '../assets/styles/pages/SocialMedia.module.css';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleDown, faAngleUp, faTrash } from '@fortawesome/free-solid-svg-icons';
import Modal from '../modals/Modal';
import { useEffect, useState } from 'react';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import Confirm from '../reports/Confirm';
import { ISocMedia } from '../types/foodTypes';
import SaveLoading from '../reports/SaveLoading';
import PanelAdmin from '../components/PanelAdmin';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
import { usePutSocMedia } from '../hooks/mutations/usePutSocMedia';
import { useDeleteSocMedia } from '../hooks/mutations/useDeleteSocMedia';
import { useSocMedia } from '../hooks/queries/useSocMedia';
import SocMedia from '../components/SocMedia';
export default function SocialMedia() {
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

    const [socMediaToDelete, setSocMediaToDelete] = useState<ISocMedia>();

    // #####  3. API / MUTATIONS  #####

    const socialMediaQf = useSocMedia(axiosPrivate, isSaving, token);

    const deleteSocMedia = useDeleteSocMedia(
        axiosPrivate,
        handleDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag
    );
    const putSocMedia = usePutSocMedia(axiosPrivate, showMessage, setIsSaving, controller, token);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    // #####  5. EVENT HANDLERS  #####

    function handleSocMediaDelete(socMedia: ISocMedia) {
        if (!Number.isInteger(socMedia.id)) return;
        setSocMediaToDelete(socMedia);
        setMessage(`Táto sociálna sieť "${socMedia.social_media}" bude natrvalo vymazaná.`);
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
    function deleteSocMediaCanceled() {
        setModalDeleteFlag(false);

        setSocMediaToDelete(undefined);
    }

    function getPosition(elementToFind: number, arrayElements: ISocMedia[]) {
        var i;
        for (i = 0; i < arrayElements.length; i += 1) {
            if (arrayElements[i].id === elementToFind) {
                return i;
            }
        }
        return null;
    }
    function itemMove(move: number, item: ISocMedia, array: ISocMedia[]): ISocMedia[] {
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
    const hasOrderChanged = (oldList: ISocMedia[], newList: ISocMedia[]) => {
        if (!oldList || !newList || oldList.length !== newList.length) return true;

        return newList.some((item, index) => item.id !== oldList[index].id);
    };
    function moveSocMedia(move: number, socMedia: ISocMedia) {
        const currentSocMedia = socialMediaQf?.data || [];

        const newPrev: ISocMedia[] = itemMove(move, socMedia, currentSocMedia);
        if (hasOrderChanged(currentSocMedia, newPrev)) {
            handlePutSocMedia(newPrev);
        }
    }

    function handlePutSocMedia(socMedia: ISocMedia[]) {
        setIsSaving(true);
        const socMediaForPost: ISocMedia[] = socMedia.map(
            (social_media: ISocMedia, index: number) => {
                return { ...social_media, position: index + 1 };
            }
        );
        putSocMedia.mutate(socMediaForPost);
    }

    function handleDeleteSocMedia() {
        if (socMediaToDelete?.id === undefined || !Number.isInteger(socMediaToDelete?.id)) return;
        const id: number = socMediaToDelete?.id;

        deleteSocMedia.mutate({ id: id });
    }

    function handleDelete() {
        if (socMediaToDelete) {
            handleDeleteSocMedia();
        }
    }

    if (socialMediaQf.isError) {
        return <div className={style.error}>Chyba pri načítaní dát.</div>;
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.socialMedia}>
                    <PanelAdmin />
                    <div className={style.container}>
                        <div className={style.containerSocialneSiete}>
                            <h3>Sociálne siete</h3>
                            <div className={style.inputContainer}>
                                <SocMedia />
                            </div>
                            <div className={style.socialMediaContainer}>
                                {socialMediaQf.data?.length ? (
                                    <table className={`${style.socMediaTable} `}>
                                        <thead>
                                            <tr>
                                                <th>Sociálna sieť</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {socialMediaQf.isSuccess &&
                                                (socialMediaQf.data || []).map(
                                                    (social_media: ISocMedia, index: number) => (
                                                        <tr
                                                            key={
                                                                social_media.id
                                                                    ? `soc-media-${social_media.id}`
                                                                    : `soc-media-new-${index}`
                                                            }
                                                        >
                                                            <td className={style.groupHeaderCell}>
                                                                <div>
                                                                    {social_media.social_media}
                                                                </div>
                                                                <div className={style.upDownIcons}>
                                                                    <button
                                                                        className={style.arrow}
                                                                        onClick={() => {
                                                                            moveSocMedia(
                                                                                -1,
                                                                                social_media
                                                                            );
                                                                        }}
                                                                        disabled={
                                                                            putSocMedia.isPending
                                                                        }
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
                                                                            moveSocMedia(
                                                                                1,
                                                                                social_media
                                                                            );
                                                                        }}
                                                                        disabled={
                                                                            putSocMedia.isPending
                                                                        }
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
                                                                        handleSocMediaDelete(
                                                                            social_media
                                                                        );
                                                                    }}
                                                                    aria-label="Vymazať jednotku"
                                                                    title="Vymazať jednotku"
                                                                >
                                                                    <FontAwesomeIcon
                                                                        icon={faTrash}
                                                                    />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                        </tbody>
                                    </table>
                                ) : (
                                    <p className={style.emptyMessage}>
                                        Zoznam Sociálnych sietí nie je dostupný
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
                    cancel={deleteSocMediaCanceled}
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
