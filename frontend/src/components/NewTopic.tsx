import style from '../assets/styles/pages/NewTopic.module.css';
import { useEffect, useState } from 'react';
import { ITag, TAnyTag, TContainer } from '../types/foodTypes';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { usePostTopic } from '../hooks/mutations/usePostTopic';
import { useAuthStore } from '../zustand/useAuthStore';

import { useTagGroups } from '../hooks/queries/useTagGroups';
import TopicSidebar from './TopicSidebar';
import { useAppStore } from '../zustand/useAppStore';
import Modal from '../modals/Modal';
import SaveLoading from '../reports/SaveLoading';
import { useNavigate } from '@tanstack/react-router';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';

export default function NewTopic() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const navigate = useNavigate();
    const axiosPrivate = useAxiosPrivate();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken;

    const { ordering, pageSize, errMsg, setErrMsg } = useAppStore();
    // #####  2. STATE  #######

    const component = 'newTopic';
    const [topic, setTopic] = useState<string>('');
    const [message, setMessage] = useState<string>('');
    const [foodTagSet, setFoodTagSet] = useState<Set<TAnyTag>>(new Set([]));
    const [toggle, setToggle] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const isSaving = false;

    const params: TContainer = {
        ordering: ordering,
        page: 1,
        page_size: pageSize,
        is_deleted: false,
        search: undefined,
        foodTags: undefined,
        user__id__in: undefined,
    };

    // #####  3. USE_EFFECTS  #####
    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);
    // #####  4. API / MUTATIONS  #####
    const postTopic = usePostTopic(
        axiosPrivate,
        setTopic,
        setMessage,
        showMessage,
        handleSaveSuccess,
        setModalLoadingFlag,
        token
    );

    const tagGroupQf = useTagGroups(axiosPrivate, isSaving, token);

    // #####  5. EVENT HANDLERS  #####
    function handleNavigate(to: string, params: { id?: string | undefined }, search: TContainer) {
        navigate({
            to: to,
            params: params,
            search: {
                ...search,
            },
        });
    }
    function handleSaveSuccess(message: string, isError: boolean) {
        showMessage(message, isError, () => handleNavigate(`/speak-easy`, {}, params));
    }
    function showMessage(message: string, isError: boolean, navigate?: () => void) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        if (!isError) {
            setTimeout(() => {
                setMessage('');
                setErrMsg('');
                setModalMessageFlag(false);
                if (navigate) {
                    navigate();
                }
            }, 3000);
        }
    }
    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }

    async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const missingFields = [];
        if (foodTagSet.size === 0) missingFields.push('Druh jedla');
        if (!topic) missingFields.push('Téma');
        if (!message) missingFields.push('Otázka');
        if (missingFields.length > 0) {
            showMessage(`Doplňte chýbajúce informácie: ${missingFields.join(', ')}`, true);
        } else {
            setModalLoadingFlag(true);
            postTopic.mutate({
                topic: topic,
                message: message,
                foodTags: [...foodTagSet].map((tag) => tag.id),
            });
        }
    }

    function foodTagSetCheck(tag: ITag) {
        const response = tagSearchInArray([...foodTagSet], tag);

        if (response) {
            removeFromFoodTagSet(tag);
        } else {
            addTagToFoodTagSet(tag);
        }
    }
    function addTagToFoodTagSet(tag: ITag) {
        let newFoodTagSet = new Set(foodTagSet);
        newFoodTagSet.add(tag);
        setFoodTagSet(newFoodTagSet);
    }
    function tagSearchInArray(array: any[], tag: ITag) {
        if (!tag || !array) return false;

        return array.some((item) => {
            if (String(item?.id) !== String(tag?.id)) return false;
            const tagMatch = item?.foodTag?.toLowerCase() === tag?.foodTag?.toLowerCase();
            const emailMatch = item?.email === tag?.email;

            return tagMatch || emailMatch;
        });
    }

    function removeFromFoodTagSet(tag: ITag) {
        const filteredArray = Array.from(foodTagSet).filter((item) => {
            const idMatch = item?.id === tag?.id;
            const tagMatch =
                Boolean(item?.id !== 0) &&
                Boolean(item?.foodTag && tag?.foodTag) &&
                item?.foodTag?.toLowerCase() === tag?.foodTag?.toLowerCase();
            const emailMatch =
                Boolean(item?.id !== 0) &&
                Boolean(item?.email && tag?.email) &&
                item?.email === tag?.email;
            const searchMatch =
                Boolean(item?.id === 0) &&
                Boolean(item?.searchTag && tag?.searchTag) &&
                item?.searchTag === tag?.searchTag;
            const match = (tagMatch && idMatch) || (emailMatch && idMatch) || searchMatch;
            return !match;
        });
        let newFoodTagSet = new Set(filteredArray);
        newFoodTagSet.delete(tag);
        setFoodTagSet(newFoodTagSet);
    }

    return (
        <>
            <div className={style.newTopic}>
                <h2>Nová téma</h2>
                <button
                    className={style.cancelButton}
                    type="button"
                    onClick={() => handleNavigate(`/speak-easy`, {}, params)}
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>
                <form className={style.newTopicForm} onSubmit={handleSubmit}>
                    <div className={style.inputContainer}>
                        <label htmlFor="newTopic">
                            <span>Téma</span>
                        </label>
                        <input
                            type="text"
                            id="newTopic"
                            placeholder="Vložte názov témy"
                            onChange={(e) => setTopic(e.target.value)}
                        ></input>
                        <label htmlFor="topicMessage">
                            <span>Téma</span>
                        </label>
                        <textarea
                            id="topicMessage"
                            placeholder="Napíšte text vašej otázky"
                            rows={10}
                            onChange={(e) => setMessage(e.target.value)}
                        ></textarea>{' '}
                        <div className={style.buttonContainer}>
                            <button className={style.button} type="submit">
                                Odoslať
                            </button>
                        </div>
                    </div>

                    <TopicSidebar
                        onFoodTagSet={foodTagSet}
                        handleAddTagToFoodTagsList={foodTagSetCheck}
                        component={component}
                        toggle={toggle}
                        setToggle={setToggle}
                        tagGroups={tagGroupQf.data || []}
                    />
                </form>
            </div>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading></SaveLoading>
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
