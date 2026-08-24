import style from '../assets/styles/pages/Categories.module.css';
import TagGroup from '../components/TagGroup';
import Tag from '../components/Tag';
import { useTagGroups } from '../hooks/queries/useTagGroups';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import Modal from '../modals/Modal';
import { useDeleteTag } from '../hooks/mutations/useDeleteTag';
import { useDeleteTagGroup } from '../hooks/mutations/useDeleteTagGroup';
import { useDeleteUnit } from '../hooks/mutations/useDeleteUnit';
import { useEffect, useState } from 'react';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import Confirm from '../reports/Confirm';

import { IFoodTags, ITagGroup, IUnit } from '../types/foodTypes';
import SaveLoading from '../reports/SaveLoading';
import PanelAdmin from '../components/PanelAdmin';

import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
export default function Categories() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const axiosPrivate = useAxiosPrivate();
    const { errMsg, setErrMsg } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    // #####  2. STATE  #######

    const [isSaving, setIsSaving] = useState<boolean>(false);

    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');

    const [tagToDelete, setTagToDelete] = useState<IFoodTags>();
    const [groupToDelete, setGroupToDelete] = useState<ITagGroup>();
    const [unitToDelete, setUnitToDelete] = useState<IUnit>();

    // #####  3. API / MUTATIONS  #####

    const tagGroupQf = useTagGroups(axiosPrivate, isSaving, token);
    const groups = tagGroupQf?.data || [];

    const deleteTag = useDeleteTag(
        axiosPrivate,
        handleFoodDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag
    );
    const deleteGroup = useDeleteTagGroup(
        axiosPrivate,
        handleFoodDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag
    );
    const deleteUnit = useDeleteUnit(
        axiosPrivate,
        handleFoodDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag
    );

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);
    // #####  5. EVENT HANDLERS  #####

    function handleTagDelete(tag: IFoodTags) {
        if (!Number.isInteger(tag.id)) return;
        setTagToDelete(tag);
        setMessage(`Toto označenie "${tag.foodTag}" bude natrvalo vymazané.`);
        setModalDeleteFlag(true);
    }

    function handleGroupDelete(tag: ITagGroup) {
        if (!Number.isInteger(tag.id)) return;
        setGroupToDelete(tag);
        setMessage(`Táto kategória "${tag.groupName}" bude natrvalo vymazaná.`);
        setModalDeleteFlag(true);
    }

    function handleFoodDeleteSuccess(message: string, isError: boolean) {
        setModalDeleteFlag(false);
        showMessage(message, isError);
    }
    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        if (!isError) {
            setTimeout(() => {
                setModalMessageFlag(false);
                setMessage('');
                setErrMsg('');
                setIsSaving(false);
            }, 3000);
        }
    }
    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setIsSaving(false);
        setModalMessageFlag(false);
    }
    function deleteTagCanceled() {
        setModalDeleteFlag(false);
        setTagToDelete(undefined);
        setGroupToDelete(undefined);
        setUnitToDelete(undefined);
    }

    function handleDeleteTag() {
        if (tagToDelete?.id === undefined || !Number.isInteger(tagToDelete?.id)) return;
        const id: number = tagToDelete?.id;
        deleteTag.mutate({ id: id });
    }
    function handleDeleteGroup() {
        if (groupToDelete?.id === undefined || !Number.isInteger(groupToDelete?.id)) return;
        const id: number = groupToDelete?.id;

        deleteGroup.mutate({ id: id });
    }
    function handleDeleteUnit() {
        if (unitToDelete?.id === undefined || !Number.isInteger(unitToDelete?.id)) return;
        const id: number = unitToDelete?.id;

        deleteUnit.mutate({ id: id });
    }

    function handleDelete() {
        if (tagToDelete) {
            handleDeleteTag();
        }
        if (groupToDelete) {
            handleDeleteGroup();
        }
        if (unitToDelete) {
            handleDeleteUnit();
        }
    }

    function sortingGroups(array: ITagGroup[]) {
        return array ? [...array].sort((a, b) => a.groupName.localeCompare(b.groupName)) : [];
    }

    function sortingTags(array: IFoodTags[]) {
        return array ? [...array].sort((a, b) => a.foodTag.localeCompare(b.foodTag)) : [];
    }

    if (tagGroupQf.isError) {
        return <div className={style.error}>Chyba pri načítaní dát.</div>;
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.submitContainer}>
                    <PanelAdmin />
                    <div className={style.container}>
                        <div className={style.containerTags}>
                            <h3>Kategorizácia jedál</h3>
                            <div className={style.inputContainer}>
                                <TagGroup />
                                <Tag groups={groups} />
                            </div>
                            <div className={style.tagsContainer}>
                                {tagGroupQf.data?.length ? (
                                    tagGroupQf.isSuccess &&
                                    sortingGroups(groups).map((group: ITagGroup) => {
                                        const sortedTags = sortingTags(group?.tags);
                                        return (
                                            <table
                                                className={style.tableCategories}
                                                key={`group-${group.id}`}
                                            >
                                                <thead>
                                                    <tr>
                                                        <th>Kategória</th>
                                                        <th>Označenie </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {sortedTags.length > 0 ? (
                                                        sortedTags.map(
                                                            (tag: IFoodTags, index: number) => (
                                                                <tr key={`tag-${tag.id}`}>
                                                                    {index === 0 && (
                                                                        <td
                                                                            rowSpan={
                                                                                group.tags.length
                                                                            }
                                                                            className={
                                                                                style.categoryCell
                                                                            }
                                                                        >
                                                                            {group.groupName}
                                                                            <button
                                                                                className={
                                                                                    style.deleteButton
                                                                                }
                                                                                aria-label="Vymazať kategoriu jedal"
                                                                                title="Vymazať kategoriu"
                                                                                onClick={() => {
                                                                                    handleGroupDelete(
                                                                                        group
                                                                                    );
                                                                                }}
                                                                            >
                                                                                <FontAwesomeIcon
                                                                                    icon={faTrash}
                                                                                />
                                                                            </button>
                                                                        </td>
                                                                    )}
                                                                    <td className={style.tagCell}>
                                                                        {tag.foodTag}
                                                                        <button
                                                                            className={
                                                                                style.deleteButton
                                                                            }
                                                                            aria-label="Vymazať tag"
                                                                            title="Vymazať tag"
                                                                        >
                                                                            <FontAwesomeIcon
                                                                                icon={faTrash}
                                                                                onClick={() => {
                                                                                    handleTagDelete(
                                                                                        tag
                                                                                    );
                                                                                }}
                                                                            />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )
                                                    ) : (
                                                        <tr key={`group_empty-${group.id}`}>
                                                            <td className={style.categoryCell}>
                                                                {group.groupName}
                                                                <button
                                                                    className={style.deleteButton}
                                                                    onClick={() => {
                                                                        handleGroupDelete(group);
                                                                    }}
                                                                    aria-label="Vymazať kategoriu jedal"
                                                                    title="Vymazať kategoriu"
                                                                >
                                                                    <FontAwesomeIcon
                                                                        icon={faTrash}
                                                                    />
                                                                </button>
                                                            </td>
                                                            <td className={style.tagCell}>
                                                                <i>-</i>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        );
                                    })
                                ) : (
                                    <p className={style.emptyMessage}>
                                        Zoznam kategórií nie je dostupný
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
