import style from '../assets/styles/components/Image.module.css';
import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faXmark, faCamera, faTrashCanArrowUp } from '@fortawesome/free-solid-svg-icons';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { useRestoreImage } from '../hooks/mutations/useRestoreImage';
import { ImageProps, ImgProps, TImageWIthStatus } from '../types/foodTypes';
import default_image from '../image/default_image1.jpg';

function Img(props: ImgProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();
    const controller = new AbortController();

    // #####  1. STATE  #######
    const [loaded, setLoaded] = useState(false);
    const isDeletedRecoverable = !!props.is_deleted && props.deleted_at === props.image.deleted_at;
    const isDeleted = !!props.is_deleted;
    const image: TImageWIthStatus = props.image ?? [];
    const deleted_at = props.deleted_at ?? '';
    // #####  3. API / MUTATIONS  #####
    const restoreImage = useRestoreImage(
        axiosPrivate,
        props.showMessage,
        props.setIsSaving,
        props.foodId,
        controller
    );

    function prepareSimpleFormData(foodId: number, date: string) {
        const formData = new FormData();
        formData.append('food', String(foodId));
        formData.append('deleted_at', date);

        return formData;
    }
    const putData = {
        id: props.image.id,
        imageForm: prepareSimpleFormData(image.food ?? 0, deleted_at),
    };
    async function handleRestoreImage() {
        props.setIsSaving?.(true);
        restoreImage.mutate(putData);
    }
    return (
        <>
            <div className={style.container}>
                <div
                    className={`${style.imageContainer} ${isDeleted ? style.isDeleted : style.notDeleted} ${isDeletedRecoverable ? style.isDeletedRecoverable : style.isDeletedNotRecoverable}`}
                >
                    <img
                        className={`${style.foodImage} ${isDeleted ? style.isDeleted : style.notDeleted} ${isDeletedRecoverable ? style.isDeletedRecoverable : style.isDeletedNotRecoverable}`}
                        onClick={() => props.uploader(image)}
                        src={props.image.image}
                        loading="eager"
                        fetchPriority="high"
                        onLoad={() => {
                            props.handleImgLoader();
                            setLoaded(true);
                        }}
                        onError={(e) => {
                            props.handleImgLoader();
                            setLoaded(true);
                            e.currentTarget.src = default_image;
                        }}
                        style={{
                            opacity: loaded ? 1 : 0,
                            transition: 'opacity 0.5s ease-in',
                        }}
                        alt="Preview"
                    />
                    <div className={style.imageClicker} onClick={() => props.uploader(image)}>
                        <div className={style.imageCross}>
                            <FontAwesomeIcon icon={faXmark} />
                        </div>
                    </div>
                    <input
                        type="checkbox"
                        className={style.checkboxInput}
                        aria-label="Checkbox pre zmazanie fotografie"
                    />
                </div>
                {(props.component === 'editComponent' || props.component === 'newComponent') && (
                    <button
                        className={style.deleteIcon}
                        type="button"
                        aria-label="Vymazať fotografiu"
                        title="Vymazať fotografiu"
                        onClick={() => {
                            props.markImageAsDeleted(image);
                        }}
                    >
                        <FontAwesomeIcon icon={faTrash} />
                    </button>
                )}
                {props.component === 'viewComponent' && !!props.is_deleted && (
                    <button
                        className={style.deleteIcon}
                        onClick={handleRestoreImage}
                        type="button"
                        aria-label="Obnoviť fotografiu"
                        title="Obnoviť fotografiu"
                        style={{
                            opacity: isDeletedRecoverable ? 0 : 1,
                        }}
                    >
                        <FontAwesomeIcon className={style.faTrashCan} icon={faTrashCanArrowUp} />
                    </button>
                )}
            </div>
        </>
    );
}
export default function Image(props: ImageProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######

    const [imgLoader, setImgLoader] = useState<number>(0);
    const [load, setLoad] = useState<boolean>(false);
    let imageURLs: TImageWIthStatus[] = (props.imageURLs || []).filter(
        (e) => e.statusDelete !== true
    );

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (imgLoader === props.imageURLs.length) {
            setLoad(true);
        }
    }, [imgLoader, props.imageURLs.length]);

    // #####  5. EVENT HANDLERS  #####

    function uploader(image: TImageWIthStatus) {
        props.handleImageSelect(image);
        openModal();
    }

    function openModal() {
        props.setModalFlag(true);
    }

    return (
        <>
            {!load ? (
                <p>Loading images...</p>
            ) : (
                <div className={style.imageBox}>
                    {props.component !== 'viewComponent' && (
                        <>
                            <label
                                htmlFor="Fotografia"
                                className={style.imageLabel}
                                data-tooltip="Pridať fotografiu"
                            >
                                <input
                                    className={style.imageInput}
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/gif"
                                    aria-label="Pridať fotografiu"
                                    id="Fotografia"
                                    onChange={props.handleImageChange}
                                    style={{ display: 'none' }}
                                />

                                <FontAwesomeIcon icon={faCamera}></FontAwesomeIcon>
                            </label>
                        </>
                    )}

                    {!imageURLs && (
                        <p className={style.numOfFiles} id="numOfFiles">
                            No Files chosen
                        </p>
                    )}
                    <div className={style.imageRender}>
                        {imageURLs
                            .filter((a) => a.statusDelete === false)
                            .map((image: TImageWIthStatus, index: number) => (
                                <Img
                                    setImgLoader={setImgLoader}
                                    key={image.id}
                                    image={image}
                                    imageURLs={imageURLs}
                                    uploader={uploader}
                                    component={props.component}
                                    markImageAsDeleted={props.markImageAsDeleted || (() => {})}
                                    handleImgLoader={props.handleImgLoader}
                                    is_deleted={props.is_deleted || false}
                                    deleted_at={props.deleted_at || null}
                                    foodId={props.foodId || null}
                                    showMessage={props.showMessage || (() => {})}
                                    setIsSaving={props.setIsSaving || (() => {})}
                                />
                            ))}
                    </div>
                </div>
            )}
        </>
    );
}
