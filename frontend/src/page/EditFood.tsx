import { useState, useEffect, useRef } from 'react';

import StepsInput from '../components/StepsInput';
import SaveLoading from '../reports/SaveLoading';

import Lightbox from '../components/Lightbox';
import style from '../assets/styles/pages/NewFood.module.css';
import IngredientInput from '../components/IngredientInput';

import Image from '../components/Image';
import UrlInput from '../components/UrlInput';
import Modal from '../modals/Modal';
import ModalPreview from '../modals/ModalPreview';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faBackward, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';

import { usePutFood } from '../hooks/mutations/usePutFood';
import { useDeleteFood } from '../hooks/mutations/useDeleteFood';
import { usePostImage } from '../hooks/mutations/usePostImage';
import { usePutImage } from '../hooks/mutations/usePutImage';
import { useDeleteImage } from '../hooks/mutations/useDeleteImage';

import MenuToggle from '../components/MenuToggle';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import Confirm from '../reports/Confirm';
import { useFoodDownload } from '../hooks/queries/useFoodDownload';
import LeftSidebar from '../components/LeftSidebar';
import {
    TGroupWithStatus,
    TIngredientsWithStatus,
    TStepWithStatus,
    IUnit,
    IUrlWithStatus,
    IDeletable,
    ITag,
    IResults,
    IPutData,
    IFood,
    TUserWithStatus,
    ITagGroup,
    TImageWIthStatus,
    TAnyTag,
    IIngredient,
    FoodProps,
} from '../types/foodTypes';
import { useNavigate, useParams, useRouter, useSearch } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';

function EditFood(props: FoodProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const controller = new AbortController();
    const queryClient = useQueryClient();

    const navigate = useNavigate();
    const router = useRouter();
    const axiosPrivate = useAxiosPrivate();
    const nameRef = useRef<HTMLInputElement>(null);

    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    const { errMsg, setErrMsg, pageSize, ordering, page, setUserCont } = useAppStore();

    const { id } = useParams({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id/edit',
    });

    let ID = parseInt(id || '1');

    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated/foods-layout/recept/$id/edit',
    });
    const is_deletedPar = searchParams.is_deleted;

    const paramsFoods = {
        ordering: ordering,
        page: page || 1,
        page_size: pageSize || 20,
        is_deleted: is_deletedPar,
        search: undefined,
        foodTags: undefined,
        user__id__in: undefined,
    };

    const paramsView: { is_deleted: boolean } = {
        is_deleted: is_deletedPar,
    };

    // #####  2. STATE  #######
    const component = 'editComponent';
    const [foodID, setFoodID] = useState<number>(0);
    const [user, setUser] = useState<TUserWithStatus | null>(null);
    const [name, setName] = useState<string>('');
    const [ingredientsList, setIngredientsList] = useState<TGroupWithStatus[]>([]);
    const [urlList, setUrlList] = useState<IUrlWithStatus[]>([]);
    const [foodTagSet, setFoodTagSet] = useState<Set<TAnyTag>>(new Set([]));
    const [stepsList, setStepsList] = useState<TStepWithStatus[]>([]);
    const [imageURLsList, setImageURLsList] = useState<TImageWIthStatus[]>([]);
    const [date, setDate] = useState<string>('');

    const [unitsDw, setUnitsDw] = useState<IUnit[]>([]);
    const [tagGroupsDw, setTagGroupsDw] = useState<ITagGroup[]>([]);

    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [toggle, setToggle] = useState<boolean>(false);

    const [images, setImages] = useState<File[]>([]);
    const [imagePosition, setImagePosition] = useState<number>(0);
    const [loadedImagesCount, setLoadedImagesCount] = useState<number>(0);

    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLightboxFlag, setModalLightboxFlag] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);

    const [message, setMessage] = useState<string>('');

    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [isVisibleEdit, setIsVisibleEdit] = useState<boolean>(false);

    let uniqueID = new Date().toISOString();

    // #####  3. API / MUTATIONS  #####

    const itemsDw = useFoodDownload(ID, axiosPrivate, isSaving, paramsView, token);

    const putFood = usePutFood(
        axiosPrivate,
        paramsView,
        setModalLoadingFlag,
        showMessage,
        makeImagesRecord,
        token
    );
    const deleteFood = useDeleteFood(
        axiosPrivate,
        handleDeleteSuccess,
        setIsSaving,
        setModalLoadingFlag,
        paramsFoods,
        token
    );
    const postImage = usePostImage(axiosPrivate);
    const putImage = usePutImage(axiosPrivate, controller);
    const deleteImage = useDeleteImage(axiosPrivate);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (!itemsDw.isLoading && itemsDw.data && !foodID) {
            setFoodID(itemsDw.data.id);
            setName(itemsDw.data.name);
            setFoodTagSet(new Set(itemsDw.data.tags));
            setStepsList(itemsDw.data.steps);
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
    }, [itemsDw.data, foodID]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (nameRef.current && !isMobile) {
            nameRef.current.focus();
        }
    }, [itemsDw.isLoading, isMobile]);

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
        if (images.length < 1) return;

        let newImageUrlsPost = imageURLsList.slice();

        let position = newImageUrlsPost.length + 1;
        images.forEach((image: File, index: number) => {
            newImageUrlsPost.push({
                id: `${uniqueID}${index}`,
                image: URL.createObjectURL(image),
                imageForBackEnd: image,
                position: position,
                statusDelete: false,
            });
            position++;
        });
        setImageURLsList(newImageUrlsPost);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [images]);

    // #####  5. EVENT HANDLERS  #####

    function handleFoodDelete(event?: React.MouseEvent<HTMLButtonElement>) {
        if (event) event.preventDefault();
        setModalDeleteFlag(true);
        setMessage(`Tento recept bude natrvalo vymazaný.`);
    }

    function handleFoodSave(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);

        const missingFields = [];

        if (!name) missingFields.push('Názov');
        if (ingredientsList.length === 0) missingFields.push('Suroviny');
        if (ingredientsList.some((e) => e.groupName === ''))
            missingFields.push('Skupina surovín je prázdna');
        if (foodTagSet.size === 0) missingFields.push('Druh jedla');
        if (stepsList.length === 0) missingFields.push('Postup');

        if (missingFields.length > 0) {
            handleSetModalErrorMissing(`Doplňte chýbajúce informácie: ${missingFields.join(', ')}`);
            setIsSaving(false);
        } else {
            setModalLoadingFlag(true);
            putFood.mutate({
                id: foodID,
                name: name,
                date: date,
                foodTags: foodTagSet ? [...foodTagSet].map((tag: { id: number }) => tag.id) : [],
                user: user!.id || 0,
                steps: stepsList
                    ?.filter((i) => !i.statusDelete)
                    .map((res: { step: string }, index) => {
                        return {
                            step: res.step,
                            position: index + 1,
                        };
                    }),
                urls: urlList
                    ?.filter((i) => !i.statusDelete)
                    .map((res, index) => {
                        return {
                            url: res.url,
                            urlName: res.urlName,
                        };
                    }),
                ingredientsGroup: ingredientsList
                    ?.filter((i) => !i.statusDelete)
                    .map((group, index) => {
                        return {
                            ...group,
                            ingredients: group.ingredients
                                .filter((ing) => !ing.statusDelete)
                                .map(
                                    (
                                        res: {
                                            units: { id: number };
                                            quantity: number;
                                            ingredientName: { ingredient: string };
                                        },
                                        index: number
                                    ) => {
                                        return {
                                            units: res.units.id,
                                            quantity: res.quantity,
                                            ingredientName: res.ingredientName.ingredient,
                                            position: index + 1,
                                        };
                                    }
                                ),
                            position: index + 1,
                        };
                    }),
            });
        }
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

    function addToIngredientList(
        group: TGroupWithStatus,
        quantity: number,
        unit: IUnit,
        ing: IIngredient
    ) {
        let position = getPosition(group.id, ingredientsList);
        let newIngredientsList = ingredientsList.slice();
        if (position !== null) {
            newIngredientsList.splice(position, 1, {
                ...group,
                ingredients: [
                    ...group.ingredients,
                    {
                        id: uniqueID,
                        quantity: quantity,
                        units: unit,
                        ingredientName: ing,
                        statusDelete: false,
                        deleted_at: null,
                        is_deleted: false,
                        position: 1,
                    },
                ],
            });
        }

        setIngredientsList(newIngredientsList);
    }
    function updateIngNameInIngredientsList(group: TGroupWithStatus, groupName: string) {
        if (!group) return;

        let position = getPosition(group.id, ingredientsList);
        if (position !== null) {
            let newIngredientsList = ingredientsList.slice();
            newIngredientsList.splice(position, 1, {
                ...group,
                groupName: groupName,
            });
            setIngredientsList(newIngredientsList);
        }
    }

    function addIngGroupToIngredientList(group: string) {
        if (!group) return;

        let newIngredientsList = ingredientsList.slice();

        newIngredientsList.push({
            id: uniqueID,
            groupName: group,
            ingredients: [],
            statusDelete: false,
            is_deleted: false,
            deleted_at: null,
            position: 1,
        });

        setIngredientsList(newIngredientsList);
    }

    function markIngredientAsDeleted(group: TGroupWithStatus, ing: TIngredientsWithStatus) {
        let position = getPosition(group.id, ingredientsList);
        if (position !== null) {
            let newIngredientsList = ingredientsList.slice();
            newIngredientsList.splice(position, 1, {
                ...group,
                ingredients: markItemAsDeleted(ing, group.ingredients),
            });
            setIngredientsList(newIngredientsList);
        }
    }
    function markIngGroupAsDeleted(ing: TGroupWithStatus) {
        setIngredientsList(markItemAsDeleted(ing, ingredientsList));
    }
    function markStepAsDeleted(step: TStepWithStatus) {
        setStepsList(markItemAsDeleted(step, stepsList));
    }

    function markUrlAsDeleted(url: IUrlWithStatus) {
        setUrlList(markItemAsDeleted(url, urlList));
    }

    function markItemAsDeleted<T extends IDeletable>(itemObj: T, array: T[]): T[] {
        let itemIDPosition = getPosition(itemObj.id, array);
        if (itemIDPosition !== null) {
            let newArray = array.slice();
            newArray.splice(itemIDPosition, 1, { ...itemObj, statusDelete: true });

            return newArray;
        } else {
            return array;
        }
    }

    function updateStepList(step: TStepWithStatus) {
        setStepsList(updateItemList(step, stepsList));
    }

    function updateUrlList(url: IUrlWithStatus) {
        setUrlList(updateItemList(url, urlList));
    }

    function updateItemList<T extends IDeletable>(itemObj: T, array: T[]): T[] {
        let position = getPosition(itemObj.id, array);
        if (position !== null) {
            let newArray = array.slice();
            newArray.splice(position, 1, itemObj);

            return newArray;
        } else {
            return array;
        }
    }

    function handleAddUrl(url: IUrlWithStatus, urlList: IUrlWithStatus[]) {
        if (url.url === '') return;
        setUrlList(addItem(url, urlList));
    }

    function handleAddStep(step: TStepWithStatus, stepsList: TStepWithStatus[]) {
        if (step.step === '') return;
        setStepsList(addItem(step, stepsList));
    }

    function addItem<T extends IDeletable>(itemObj: T, array: T[]): T[] {
        let newArray = array.slice();
        newArray.push(itemObj);
        return newArray;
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

    function handleDataID(res: IResults[]) {
        return res.filter((r) => r?.status !== 204 && r?.data?.id).map(({ data }) => data.id);
    }
    function prepareFormData(
        foodId: number | string,
        folder: string,
        file: File,
        pos: number
    ): FormData {
        const formData = new FormData();
        formData.append('food', String(foodId));
        formData.append('upload_folder', folder);
        formData.append('image', file);
        formData.append('position', String(pos));
        return formData;
    }

    function prepareSimpleFormData(foodId: number | string, pos: number): FormData {
        const formData = new FormData();
        formData.append('food', String(foodId));
        formData.append('position', String(pos));
        return formData;
    }
    async function uploadImages(food: IFood) {
        const newDate = new Date(date).toISOString().substring(0, 10);
        const seconds = new Date(date).getUTCMilliseconds();
        const results = [];
        for (const [index, res] of imageURLsList.entries()) {
            const isNewImage = typeof res.id === 'string';
            const isDeleted = res.statusDelete === true;
            const folderName = `${food.name}-${newDate}-${seconds}`;
            const position = index + 1;

            const postData: FormData = prepareFormData(
                food.id,
                folderName,
                res.imageForBackEnd,
                position
            );

            const putData: IPutData = {
                id: res.id,
                imageForm: prepareSimpleFormData(food.id, position),
            };

            let response;
            try {
                if (!isNewImage && isDeleted) {
                    response = await deleteImage.mutateAsync(putData);
                } else if (isNewImage && !isDeleted) {
                    response = await postImage.mutateAsync(postData);
                } else if (!isNewImage && !isDeleted) {
                    response = await putImage.mutateAsync(putData);
                } else {
                    response = { status: 204 };
                }

                if (response) results.push(response);
            } catch (err) {
                if (axios.isAxiosError(err)) {
                    if (err.response?.status === 404) {
                        console.warn(`Fotografia ${putData.id} už neexistuje.`);
                        return { status: 204, data: 'Fotografia už neexistuje' };
                    } else {
                        console.error('Error Images', err);
                    }
                }
                throw err;
            }
        }

        return {
            status: 'fulfilled',
            value: handleDataID(results),
        };
    }

    async function makeImagesRecord(foodCreated: IFood) {
        try {
            const res = await uploadImages(foodCreated);

            if (res) {
                await queryClient.invalidateQueries({ queryKey: ['imageFood', foodCreated.id] });
                await queryClient.removeQueries({
                    queryKey: ['foods', foodCreated.id],
                    exact: false,
                });

                await queryClient.refetchQueries({
                    queryKey: ['foods', foodCreated.id, paramsView, token],
                });

                await queryClient.removeQueries({
                    queryKey: ['foodsList'],
                });
                handleSaveSuccess('Uložené', false);
            }
        } catch (err) {
            console.error('ERROR recept sa nepodarilo uložiť.', err);
            setModalLoadingFlag(false);
            showMessage('Recept sa nepodarilo uložiť.', true);
            setIsSaving(false);

            throw err;
        }
    }
    function foodDelete() {
        deleteFood.mutate({ id: foodID });
    }

    function imageURLsUpdater(imageURLsList: TImageWIthStatus[]) {
        setImageURLsList(imageURLsList);
    }

    function stepMove(move: number, step: TStepWithStatus) {
        setStepsList(itemMove(move, step, stepsList));
    }

    function ingredientMove(group: TGroupWithStatus, move: number, ing: TIngredientsWithStatus) {
        if (!group || !move || !ing) return;
        let position = getPosition(group.id, ingredientsList);

        if (position !== null) {
            let newIngredientsList = ingredientsList.slice();
            newIngredientsList.splice(position, 1, {
                ...group,
                ingredients: itemMove(move, ing, group.ingredients),
            });
            setIngredientsList(newIngredientsList);
        }
    }

    function ingredientsGroupMove(group: TGroupWithStatus, move: number) {
        if (!group || !move) return;

        setIngredientsList(itemMove(move, group, ingredientsList));
    }

    function itemMove<T extends IDeletable>(move: number, item: T, array: T[]): T[] {
        if (!move || !item || !array) return array;
        let position = getPosition(item.id, array);
        if (position === null) return array;
        let newArray = array.slice();
        if (move > 0) {
            if (position === -1 + array.length) {
                return array;
            } else {
                newArray.splice(position, 1);
                newArray.splice(position + move, 0, item);
                return newArray;
            }
        }
        if (move < 0) {
            if (position === 0) {
                return array;
            } else {
                newArray.splice(position, 1);
                newArray.splice(position - 1, 0, item);
                return newArray;
            }
        }
        return array;
    }

    function handleDeleteSuccess(message: string, isError: boolean) {
        setModalDeleteFlag(false);
        showMessage(message, isError, () => handleNavigate('/recepty', {}, paramsFoods));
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

    function handleSaveSuccess(message: string, isError: boolean) {
        setModalLoadingFlag(false);
        showMessage(message, isError, () =>
            handleNavigate('/recept/$id', { id: id.toString() }, paramsView)
        );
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

    function handleSetModalErrorMissing(message: string) {
        showMessage(message, true);
    }

    function closeModal() {
        setModalLightboxFlag(false);
        setIsVisibleEdit(false);
    }

    function getPosition(
        elementToFind: number | string,
        arrayElements: IDeletable[]
    ): number | null {
        let i;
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

    function markImageAsDeleted(image: TImageWIthStatus) {
        let imageIDPosition = getPosition(image.id, imageURLsList);
        if (imageIDPosition !== null) {
            let newImageURLsList = imageURLsList.slice();
            newImageURLsList.splice(imageIDPosition, 1, {
                ...image,
                statusDelete: true,
            });
            setImageURLsList(newImageURLsList);
        }
    }

    function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (e.target.files) {
            setImages([...e.target.files]);
        }
    }

    function handleImgLoader() {
        setLoadedImagesCount((prev) => prev + 1);
    }

    const allImagesLoaded = loadedImagesCount >= imageURLsList.length;
    const dataReady = !itemsDw.isError && allImagesLoaded && !itemsDw.isLoading;

    return (
        <>
            <form
                className={style.main}
                onSubmit={handleFoodSave}
                style={{
                    opacity: dataReady ? 1 : 0,
                    visibility: dataReady ? 'visible' : 'hidden',
                }}
            >
                <div className={style.panel}>
                    <MenuToggle toggle={toggle} setToggle={setToggle} />

                    {isMobile ? (
                        <div className={style.buttonBox}>
                            <button
                                className={style.foodButton}
                                type="submit"
                                disabled={isSaving}
                                aria-label="Uložiť"
                            >
                                <FontAwesomeIcon icon={faFloppyDisk} />
                            </button>

                            <button
                                className={style.foodButton}
                                onClick={handleFoodDelete}
                                type="button"
                                aria-label="Vymazať"
                            >
                                <FontAwesomeIcon icon={faTrash} />
                            </button>

                            <button
                                className={style.foodButton}
                                onClick={() => router.history.back()}
                                type="button"
                                aria-label="Späť"
                            >
                                <FontAwesomeIcon icon={faBackward} />
                            </button>
                        </div>
                    ) : (
                        <div className={style.buttonBox}>
                            <button className={style.foodButton} type="submit" disabled={isSaving}>
                                Uložiť
                            </button>

                            <button
                                className={style.foodButton}
                                onClick={handleFoodDelete}
                                type="button"
                            >
                                Vymazať
                            </button>

                            <button
                                className={style.foodButton}
                                onClick={() => router.history.back()}
                                type="button"
                            >
                                Späť
                            </button>
                        </div>
                    )}
                </div>
                <div className={style.foodContainer}>
                    <div className={style.mainContent}>
                        <LeftSidebar
                            onFoodTagSet={foodTagSet}
                            handleAddTagToFoodTagsList={foodTagSetCheck}
                            component={component}
                            toggle={toggle}
                            setToggle={setToggle}
                            tagGroups={tagGroupsDw}
                        />

                        <IngredientInput
                            addToIngredientList={addToIngredientList}
                            addIngGroupToIngredientList={addIngGroupToIngredientList}
                            updateIngNameInIngredientsList={updateIngNameInIngredientsList}
                            ingredientMove={ingredientMove}
                            ingredientsGroupMove={ingredientsGroupMove}
                            ingredientsList={ingredientsList}
                            handleSetModalErrorMissing={handleSetModalErrorMissing}
                            markIngredientAsDeleted={markIngredientAsDeleted}
                            markIngGroupAsDeleted={markIngGroupAsDeleted}
                            component={component}
                            unitsDw={unitsDw}
                        ></IngredientInput>
                        <Image
                            imageURLs={imageURLsList}
                            markImageAsDeleted={markImageAsDeleted}
                            setModalFlag={setModalLightboxFlag}
                            handleImageSelect={handleImageSelect}
                            handleImageChange={handleImageChange}
                            handleImgLoader={handleImgLoader}
                            component={component}
                        ></Image>
                        <div className={style.secondaryContent}>
                            <UrlInput
                                urlList={urlList}
                                component={component}
                                deleteUrl={markUrlAsDeleted}
                                updateUrlList={updateUrlList}
                                handleAddUrl={handleAddUrl}
                                handleSetModalErrorMissing={handleSetModalErrorMissing}
                            ></UrlInput>

                            <StepsInput
                                stepMove={stepMove}
                                handleAddStep={handleAddStep}
                                updateStepList={updateStepList}
                                stepsList={stepsList}
                                markStepAsDeleted={markStepAsDeleted}
                                handleSetModalErrorMissing={handleSetModalErrorMissing}
                                component={component}
                            ></StepsInput>
                        </div>
                        <div className={`${style.recipeTitleSection} ${style.edit}`}>
                            <label className={style.labelTitle} htmlFor="NázovReceptu">
                                Názov:
                            </label>
                            <input
                                className={style.titleInput}
                                id="NázovReceptu"
                                name="Názov receptu"
                                ref={nameRef}
                                value={name}
                                tabIndex={1}
                                type="text"
                                maxLength={300}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className={style.author}>
                            Vytvoril: {user && `${user.first_name} ${user.last_name},\u00A0`}
                            {new Date(date).toLocaleDateString('sk-SK')}
                        </div>
                    </div>
                </div>
            </form>

            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading></SaveLoading>
            </Modal>
            <ModalMessage visible={modalDeleteFlag} setModalFlag={setModalDeleteFlag}>
                <Confirm
                    setModalLoadingFlag={setModalLoadingFlag}
                    setModalDeleteFlag={setModalDeleteFlag}
                    message={message}
                    do={foodDelete}
                    isSaving={isSaving}
                    setIsSaving={setIsSaving}
                    cancel={() => setModalDeleteFlag(false)}
                    onCancel={'Zrušiť'}
                    onConfirm={'Vymazať'}
                    isDelete={true}
                ></Confirm>
            </ModalMessage>

            <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                <Message
                    item={message}
                    isError={isError}
                    setModalFlag={setModalMessageFlag}
                ></Message>
            </ModalMessage>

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
                    imageURLsUpdater={imageURLsUpdater}
                    component={component}
                ></Lightbox>
            </ModalPreview>
        </>
    );
}
export default EditFood;
