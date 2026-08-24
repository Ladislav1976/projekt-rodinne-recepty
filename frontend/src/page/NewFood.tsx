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
import { faBackward, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';

import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { useUnit } from '../hooks/queries/useUnit';
import { useTagGroups } from '../hooks/queries/useTagGroups';
import { usePostFood } from '../hooks/mutations/usePostFood';
import { usePostImage } from '../hooks/mutations/usePostImage';

import { useQueryClient } from '@tanstack/react-query';
import MenuToggle from '../components/MenuToggle';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import LeftSidebar from '../components/LeftSidebar';
import {
    FoodProps,
    IDeletable,
    IFood,
    IIngredient,
    IResults,
    ITag,
    IUnit,
    IUrlWithStatus,
    TAnyTag,
    TContainer,
    TGroupWithStatus,
    TImageWIthStatus,
    TIngredientsWithStatus,
    TStepWithStatus,
} from '../types/foodTypes';
import { Link, useNavigate } from '@tanstack/react-router';
import { useAppStore } from '../zustand/useAppStore';
import { useAuthStore } from '../zustand/useAuthStore';

function NewFood(props: FoodProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const axiosPrivate = useAxiosPrivate();
    const nameRef = useRef<HTMLInputElement>(null);

    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    const { ordering, pageSize, errMsg, setErrMsg } = useAppStore();

    let uniqueID = new Date().toISOString();

    const params: TContainer = {
        ordering: ordering,
        page: 1,
        page_size: pageSize,
        is_deleted: false,
        search: undefined,
        foodTags: undefined,
        user__id__in: undefined,
    };

    // #####  2. STATE  #######

    const component = 'newComponent';
    const [name, setName] = useState<string>('');
    const [ingredientsList, setIngredientsList] = useState<TGroupWithStatus[]>([]);
    const [urlList, setUrlList] = useState<IUrlWithStatus[]>([]);
    const [foodTagSet, setFoodTagSet] = useState<Set<TAnyTag>>(new Set([]));
    const [stepsList, setStepsList] = useState<TStepWithStatus[]>([]);
    const [imageURLsList, setImageURLsList] = useState<TImageWIthStatus[]>([]);

    const [images, setImages] = useState<File[]>([]);
    const [imagePosition, setImagePosition] = useState<number>(0);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);

    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLightboxFlag, setModalLightboxFlag] = useState<boolean>(false);

    const [isError, setIsError] = useState<boolean>(false);
    const isSaving = false;

    const [isVisibleEdit, setIsVisibleEdit] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');

    const [toggle, setToggle] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);

    // #####  3. API / MUTATIONS  #####

    const postFood = usePostFood(
        axiosPrivate,
        setModalLoadingFlag,
        showMessage,
        makeImagesRecord,
        token
    );
    const postImage = usePostImage(axiosPrivate);
    const unitQf = useUnit(axiosPrivate, isSaving, token);
    const tagGroupQf = useTagGroups(axiosPrivate, isSaving, token);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (nameRef.current && !isMobile) {
            nameRef.current.focus();
        }
    }, [unitQf.isLoading, isMobile]);

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        let newImageUrlsPost = imageURLsList.slice();

        if (images.length < 1) return;
        let position = newImageUrlsPost.length + 1;
        images.forEach((image, index) => {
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

    function handleFoodSave(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const missingFields = [];

        if (!name) missingFields.push('Názov');
        if (ingredientsList.length === 0) missingFields.push('Suroviny');
        if (ingredientsList.some((e) => e.groupName === ''))
            missingFields.push('Skupina surovín je prázdna');
        if (foodTagSet.size === 0) missingFields.push('Druh jedla');
        if (stepsList.length === 0) missingFields.push('Postup');

        if (missingFields.length > 0) {
            handleSetModalErrorMissing(`Doplňte chýbajúce informácie: ${missingFields.join(', ')}`);
        } else {
            setModalLoadingFlag(true);
            postFood.mutate({
                name: name,
                date: new Date().toISOString().substring(0, 10),
                foodTags: [...foodTagSet].map((tag) => tag.id),
                user: auth.userRes ? auth.userRes.id : 0,
                steps: stepsList
                    ?.filter((i) => !i.statusDelete)
                    .map((res, index) => {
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
                ingredientsGroup: (ingredientsList || [])
                    .filter((i) => !i.statusDelete)
                    .map((group, index) => {
                        return {
                            ...group,
                            ingredients: group.ingredients.map((res, index) => {
                                return {
                                    units: res.units.id,
                                    quantity: res.quantity,
                                    ingredientName: res.ingredientName.ingredient,
                                    position: index + 1,
                                };
                            }),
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

    function addIngGroupToIngredientList(group: string) {
        if (!group) {
            handleSetModalErrorMissing(`Doplňte chýbajúci názov novej skupiny surovin`);
            return;
        }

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

    function markItemAsDeleted<T extends IDeletable>(item: T, array: T[]): T[] {
        let newArray = array.slice();
        newArray.forEach((ing) => {
            if (ing.id === item.id) {
                ing.statusDelete = true;
            }
        });
        return newArray;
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

    async function uploadImages(food: IFood) {
        const newDate = new Date(food.date).toISOString().substring(0, 10);
        const seconds = new Date(food.date).getUTCMilliseconds();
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

            let response;
            try {
                if (isNewImage && !isDeleted) {
                    response = await postImage.mutateAsync(postData);
                } else {
                    response = { status: 204 };
                }

                if (response) results.push(response);
            } catch (err) {
                console.error('Error Images', err);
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
                await queryClient.invalidateQueries({
                    queryKey: ['foods', foodCreated.id],
                });
                await queryClient.removeQueries({
                    queryKey: ['foodsList'],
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
            throw err;
        }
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
        let position = getPosition(item.id, array);
        if (position === null) return array;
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
        return array;
    }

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
        setModalLoadingFlag(false);

        showMessage(message, isError, () => handleNavigate(`/recepty`, {}, params));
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

    if (unitQf.isLoading || !unitQf.data || !tagGroupQf.data) return;
    if (unitQf.isError || tagGroupQf.isError) return;
    return (
        <>
            <form className={style.main} onSubmit={handleFoodSave}>
                <div className={style.panel}>
                    <MenuToggle toggle={toggle} setToggle={setToggle} />
                    {isMobile ? (
                        <div className={style.buttonBox}>
                            <button className={style.foodButton} type="submit" aria-label="Uložiť">
                                <FontAwesomeIcon icon={faFloppyDisk} />
                            </button>
                            <Link
                                className={style.foodButton}
                                to={`/recepty`}
                                search={{ ...params }}
                                aria-label=" Späť"
                            >
                                <FontAwesomeIcon icon={faBackward} />
                            </Link>
                        </div>
                    ) : (
                        <div className={style.buttonBox}>
                            <button className={style.foodButton} type="submit">
                                Uložiť
                            </button>
                            <Link
                                className={style.foodButton}
                                to={`/recepty`}
                                search={{ ...params }}
                                type="button"
                            >
                                Späť
                            </Link>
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
                            tagGroups={tagGroupQf.data || []}
                        />

                        <IngredientInput
                            addToIngredientList={addToIngredientList}
                            addIngGroupToIngredientList={addIngGroupToIngredientList}
                            ingredientsList={ingredientsList}
                            handleSetModalErrorMissing={handleSetModalErrorMissing}
                            ingredientMove={ingredientMove}
                            ingredientsGroupMove={ingredientsGroupMove}
                            markIngredientAsDeleted={markIngredientAsDeleted}
                            markIngGroupAsDeleted={markIngGroupAsDeleted}
                            component={component}
                            unitsDw={unitQf?.data || []}
                        ></IngredientInput>

                        <Image
                            imageURLs={imageURLsList}
                            markImageAsDeleted={markImageAsDeleted}
                            setModalFlag={setModalLightboxFlag}
                            handleImageSelect={handleImageSelect}
                            handleImageChange={handleImageChange}
                            handleImgLoader={() => {}}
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
                                type="text"
                                maxLength={300}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className={style.date}></div>
                    </div>
                </div>
            </form>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading></SaveLoading>
            </Modal>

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
export default NewFood;
