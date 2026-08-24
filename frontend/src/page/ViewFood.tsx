import { useState, useEffect } from 'react';

import StepsInput from '../components/StepsInput';

import Lightbox from '../components/Lightbox';
import style from '../assets/styles/pages/NewFood.module.css';
import IngredientInput from '../components/IngredientInput';

import MenuToggle from '../components/MenuToggle';

import Image from '../components/Image';
import UrlInput from '../components/UrlInput';

import ModalPreview from '../modals/ModalPreview';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faPenToSquare,
    faBackward,
    faEnvelope,
    faFloppyDisk,
} from '@fortawesome/free-solid-svg-icons';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { useFoodDownload } from '../hooks/queries/useFoodDownload';
import { useRestoreFood } from '../hooks/mutations/useRestoreFood';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import Confirm from '../reports/Confirm';
import LeftSidebar from '../components/LeftSidebar';
import {
    TAnyTag,
    IDeletable,
    TGroupWithStatus,
    TImageWIthStatus,
    IUrlWithStatus,
    TUserWithStatus,
    FoodProps,
    TContainer,
    IUnit,
    ITagGroup,
} from '../types/foodTypes';
import Modal from '../modals/Modal';
import SaveLoading from '../reports/SaveLoading';

import { Link, useLocation, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useAppStore } from '../zustand/useAppStore';
import { useAuthStore } from '../zustand/useAuthStore';

const USER = { role: 'Admin', is_superuser: true };
const ROLES: string[] = ['User_edit', 'Editor', 'Admin'];

function ViewFood(props: FoodProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const navigate = useNavigate();
    const location = useLocation();

    const { id } = useParams({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id',
    });
    let ID = parseInt(id || '1');
    const axiosPrivate = useAxiosPrivate();

    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    const { errMsg, setErrMsg, pageSize, ordering, page, setUserCont, setPage } = useAppStore();

    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id',
    });
    const is_deletedPar = searchParams.is_deleted;
    const searchPar = searchParams.search || undefined;
    const selectedIdPar = searchParams.selectedId;
    const foodTagsPar = searchParams.foodTags || undefined;
    const user__id__inPar = searchParams.user__id__in || undefined;
    const paramsFoods: TContainer = {
        ordering: ordering,
        page: page,
        page_size: pageSize,
        is_deleted: is_deletedPar,
        search: searchPar,
        selectedId: selectedIdPar,
        foodTags: foodTagsPar,
        user__id__in: user__id__inPar,
    };

    let paramsFoodsDelFalse = { ...paramsFoods };
    paramsFoodsDelFalse.is_deleted = false;
    const paramsView = {
        is_deleted: is_deletedPar,
    };

    // #####  2. STATE  #######

    const component = 'viewComponent';
    const [name, setName] = useState<string>('');
    const [user, setUser] = useState<TUserWithStatus | null>(null);
    const [ingredientsList, setIngredientsList] = useState<TGroupWithStatus[]>([]);
    const [urlList, setUrlList] = useState<IUrlWithStatus[]>([]);
    const [foodTagSet, setFoodTagSet] = useState<Set<TAnyTag>>(new Set([]));
    const [imageURLsList, setImageURLsList] = useState<TImageWIthStatus[]>([]);
    const [date, setDate] = useState<string>('');

    const [imagePosition, setImagePosition] = useState<number>(0);
    const [loadedImagesCount, setLoadedImagesCount] = useState<number>(0);

    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [modalLightboxFlag, setModalLightboxFlag] = useState<boolean>(false);
    const [isVisibleEdit, setIsVisibleEdit] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [toggle, setToggle] = useState<boolean>(false);

    const [unitsDw, setUnitsDw] = useState<IUnit[]>([]);
    const [tagGroupsDw, setTagGroupsDw] = useState<ITagGroup[]>([]);

    // #####  3. API / MUTATIONS  #####

    const itemsDw = useFoodDownload(ID, axiosPrivate, isSaving, paramsView, token);
    const restoreFood = useRestoreFood(
        axiosPrivate,
        setIsSaving,
        handleRestoreSuccess,
        paramsView,
        paramsFoodsDelFalse,
        token
    );

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (!itemsDw.isLoading && itemsDw.data) {
            setName(itemsDw.data.name);
            setFoodTagSet(new Set(itemsDw.data.tags));
            setIngredientsList(itemsDw.data.ingredientsGroup);
            setUrlList(itemsDw.data.urls);
            setDate(itemsDw.data.date);
            setImageURLsList(itemsDw.data.images);
            setUser(itemsDw.data.user);
            setUserCont(itemsDw.data.userCont);
            setUnitsDw(itemsDw.data.unitsQf);
            setTagGroupsDw(itemsDw.data.tagGroupQf);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsDw.data]);

    useEffect(() => {
        setLoadedImagesCount(0);
    }, []);

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // #####  5. EVENT HANDLERS  #####

    function closeModal() {
        setModalLightboxFlag(false);
        setIsVisibleEdit(false);
    }

    function getPosition(elementToFind: number | string, arrayElements: IDeletable[]) {
        var i;
        for (i = 0; i < arrayElements.length; i += 1) {
            if (arrayElements[i].id === elementToFind) {
                return i;
            }
        }
        return null;
    }

    function handleImageSelect(selectedImage: TImageWIthStatus) {
        let position = getPosition(selectedImage.id, imageURLsList);
        if (position !== null) {
            setImagePosition(position);
        }
    }
    function foodRestore() {
        setIsSaving(true);

        restoreFood.mutate({ id: ID });
    }
    function handleFoodRestore() {
        setModalDeleteFlag(true);
        setMessage(`Tento recept bude obnovený.`);
    }

    function handleNavigate(to: string, params: { id?: string | undefined }, search: any) {
        navigate({
            to: to,
            params: params,
            search: {
                ...search,
            },
        });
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
    function handleRestoreSuccess(message: string, isError: boolean) {
        setIsSaving(false);
        setModalLoadingFlag(false);

        showMessage(message, isError, () => handleNavigate(`/recepty`, {}, paramsFoodsDelFalse));

        if (!isError) {
            setPage(1);
        }
    }

    function handleImgLoader() {
        setLoadedImagesCount((prev) => prev + 1);
    }

    function handlerNavToFoods() {
        let to;
        if (is_deletedPar) {
            to = '/recepty-vymazane';
        } else {
            to = '/recepty';
        }

        navigate({ to: to, search: { ...paramsFoods }, replace: true });
    }
    const allImagesLoaded = loadedImagesCount >= (imageURLsList?.length || 0);

    const dataReady = !itemsDw.isError && allImagesLoaded && !itemsDw.isLoading;

    return (
        <>
            <div
                className={style.main}
                style={{
                    opacity: dataReady ? 1 : 0,
                    visibility: dataReady ? 'visible' : 'hidden',
                }}
            >
                <div className={style.panel}>
                    <MenuToggle toggle={toggle} setToggle={setToggle} />

                    <div className={style.buttonBox}>
                        {is_deletedPar === true &&
                            (auth?.userRes?.role ? ROLES.includes(auth?.userRes?.role) : false) &&
                            (isMobile ? (
                                <button
                                    className={style.foodButton}
                                    onClick={!isSaving ? handleFoodRestore : undefined}
                                    type="button"
                                    aria-label="Obnoviť"
                                >
                                    <FontAwesomeIcon icon={faFloppyDisk} />
                                </button>
                            ) : (
                                <button
                                    className={style.foodButton}
                                    onClick={!isSaving ? handleFoodRestore : undefined}
                                    type="button"
                                >
                                    Obnoviť
                                </button>
                            ))}
                        {is_deletedPar !== true && (
                            <>
                                {isMobile ? (
                                    <Link
                                        className={style.foodButton}
                                        type="button"
                                        to="/recept/$id/email"
                                        search={{ from: location.pathname, ...location.search }}
                                        params={{ id: id.toString() }}
                                        aria-label="Odoslať recept"
                                    >
                                        <FontAwesomeIcon icon={faEnvelope} />
                                    </Link>
                                ) : (
                                    <Link
                                        className={style.foodButton}
                                        type="button"
                                        to="/recept/$id/email"
                                        search={{ from: location.pathname, ...location.search }}
                                        params={{ id: id.toString() }}
                                    >
                                        Odoslať recept
                                    </Link>
                                )}
                                {(auth?.userRes?.role
                                    ? ROLES.includes(auth?.userRes?.role)
                                    : false) &&
                                    (isMobile ? (
                                        <Link
                                            className={style.foodButton}
                                            type="button"
                                            to="/recept/$id/edit"
                                            params={{ id: id.toString() }}
                                            search={{
                                                is_deleted: false,
                                            }}
                                            aria-label="Upraviť recept"
                                        >
                                            <FontAwesomeIcon icon={faPenToSquare} />
                                        </Link>
                                    ) : (
                                        <Link
                                            className={style.foodButton}
                                            type="button"
                                            to="/recept/$id/edit"
                                            params={{ id: id.toString() }}
                                            search={{
                                                is_deleted: false,
                                            }}
                                        >
                                            Upraviť
                                        </Link>
                                    ))}
                            </>
                        )}
                        {isMobile ? (
                            <button
                                className={style.foodButton}
                                onClick={handlerNavToFoods}
                                type="button"
                                aria-label="Späť"
                            >
                                <FontAwesomeIcon icon={faBackward} />
                            </button>
                        ) : (
                            <button
                                className={style.foodButton}
                                onClick={handlerNavToFoods}
                                type="button"
                            >
                                Späť
                            </button>
                        )}
                    </div>
                </div>

                <div className={`${style.foodContainer}`}>
                    <div className={style.mainContent}>
                        <div className={style.recipeTitleSection}>
                            <span className={style.title}>{name}</span>
                        </div>
                        <div className={style.author}>
                            Vytvoril:{' '}
                            <a href={`/user-profile/${user?.id}`}>
                                {user && `${user.first_name} ${user.last_name},\u00A0\u00A0`}
                            </a>
                            {auth?.userRes?.is_superuser === USER.is_superuser ||
                            auth?.userRes?.role === USER.role ||
                            user?.id === auth?.userRes?.id
                                ? `${new Date(date).toLocaleDateString('sk-SK')}\u00A0\u00A0`
                                : ''}
                            {itemsDw?.data?.is_deleted && (
                                <span>
                                    Vymazané:{'\u00A0\u00A0'}
                                    {new Date(itemsDw?.data?.deleted_at || '').toLocaleDateString(
                                        'sk-SK'
                                    )}
                                </span>
                            )}
                        </div>
                        <LeftSidebar
                            onFoodTagSet={foodTagSet}
                            component={component}
                            toggle={toggle}
                            setToggle={setToggle}
                            handleAddTagToFoodTagsList={() => {
                                return;
                            }}
                            tagGroups={tagGroupsDw}
                        />

                        <IngredientInput
                            ingredientsList={ingredientsList}
                            component={component}
                            unitsDw={unitsDw}
                            is_deleted={itemsDw?.data?.is_deleted}
                            deleted_at={itemsDw?.data?.deleted_at}
                            foodId={itemsDw?.data?.id}
                            showMessage={showMessage}
                            setIsSaving={setIsSaving}
                        ></IngredientInput>

                        <Image
                            imageURLs={imageURLsList}
                            setModalFlag={setModalLightboxFlag}
                            handleImageSelect={handleImageSelect}
                            handleImgLoader={handleImgLoader}
                            is_deleted={itemsDw?.data?.is_deleted}
                            deleted_at={itemsDw?.data?.deleted_at}
                            component={component}
                            foodId={itemsDw?.data?.id || null}
                            showMessage={showMessage}
                            setIsSaving={setIsSaving}
                        ></Image>

                        <div className={style.secondaryContent}>
                            <UrlInput
                                urlList={urlList}
                                component={component}
                                is_deleted={itemsDw?.data?.is_deleted}
                                deleted_at={itemsDw?.data?.deleted_at}
                                foodId={itemsDw?.data?.id || 0}
                                showMessage={showMessage}
                                setIsSaving={setIsSaving}
                            ></UrlInput>

                            <StepsInput
                                stepsList={itemsDw?.data?.steps || []}
                                component={component}
                                is_deleted={itemsDw?.data?.is_deleted}
                                deleted_at={itemsDw?.data?.deleted_at}
                                foodId={itemsDw?.data?.id || 0}
                                showMessage={showMessage}
                                setIsSaving={setIsSaving}
                            ></StepsInput>
                        </div>
                    </div>
                </div>
            </div>

            <ModalPreview visible={modalLightboxFlag} setModalFlag={setModalLightboxFlag}>
                <Lightbox
                    imageURLsList={imageURLsList}
                    setImageURLsList={setImageURLsList}
                    closeModal={closeModal}
                    handleImageSelect={handleImageSelect}
                    getPosition={getPosition}
                    isVisibleEdit={isVisibleEdit}
                    setIsVisibleEdit={setIsVisibleEdit}
                    imagePosition={imagePosition}
                    setImagePosition={setImagePosition}
                    component={component}
                ></Lightbox>
            </ModalPreview>
            <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                <Message
                    item={message}
                    isError={isError}
                    setModalFlag={handleCloseModalMessage}
                ></Message>
            </ModalMessage>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading />
            </Modal>
            <ModalMessage visible={modalDeleteFlag} setModalFlag={setModalDeleteFlag}>
                <Confirm
                    setModalLoadingFlag={setModalLoadingFlag}
                    setModalDeleteFlag={setModalDeleteFlag}
                    message={message}
                    do={foodRestore}
                    isSaving={isSaving}
                    setIsSaving={setIsSaving}
                    cancel={() => setModalDeleteFlag(false)}
                    onCancel={'Zrušiť'}
                    onConfirm={'Obnoviť'}
                    isDelete={false}
                ></Confirm>
            </ModalMessage>
        </>
    );
}
export default ViewFood;
