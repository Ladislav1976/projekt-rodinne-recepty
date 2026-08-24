import style from '../assets/styles/components/Lightbox.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPenToSquare, faFloppyDisk, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useSwipeable } from 'react-swipeable';
import { LightboxProps, TImageWIthStatus } from '../types/foodTypes';
import { JSX } from 'react';

export default function Lightbox(props: LightboxProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######

    const isVisibleEdit = props.isVisibleEdit;
    const setIsVisibleEdit = props.setIsVisibleEdit;
    const imagePosition = props.imagePosition;
    const setImagePosition = props.setImagePosition;
    const imageURLsList = props.imageURLsList;
    const setImageURLsList = props.setImageURLsList;
    const component = props.component;

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function makeImagesSave() {
        props.imageURLsUpdater?.(imageURLsList);
        props.closeModal();
    }

    function imageDisplayDelete(newImageURLsList: TImageWIthStatus[]) {
        let i = imagePosition;
        while (newImageURLsList[i].statusDelete === true) {
            if (newImageURLsList.length > 1) {
                if (imagePosition > 0) {
                    i = i - 1;
                }
                if (imagePosition === 0) {
                    i++;
                }
            }
            if (newImageURLsList.length === 1) {
                i = 0;
            }
        }
        return i;
    }

    function markImageAsDeleted(image: TImageWIthStatus) {
        let imageIDPosition: number | null = props.getPosition(image.id, imageURLsList);
        if (imageIDPosition !== null) {
            let newImageURLsList = imageURLsList.slice();
            newImageURLsList.splice(imageIDPosition, 1, {
                ...image,
                statusDelete: true,
            });
            setImageURLsList(newImageURLsList);
            setImagePosition(imageDisplayDelete(newImageURLsList));
        }
    }

    function imageDisplayChange(move: number, image: TImageWIthStatus) {
        let position: number | null = props.getPosition(image.id, imageURLsList);
        if (isVisibleEdit) {
            imageDisplayMove(move, position);
        }
        if (!isVisibleEdit) {
            imageDisplayStep(move, position);
        }
    }

    function moveImage(array: TImageWIthStatus[], from: number, to: number) {
        return array.map((item, index) => {
            if (index === to) return array[from];
            if (index === from) return array[to];
            return item;
        });
    }
    function imageDisplayMove(move: number, position: number | null) {
        if (typeof position === 'number') {
            const newPosition = position + move;

            if (move > 0) {
                if (position < -1 + imageURLsList.length) {
                    const newImageURLsList = moveImage(imageURLsList, position, newPosition);
                    setImageURLsList(newImageURLsList);
                    setImagePosition(newPosition);
                }
            }
            if (move < 0) {
                if (position > 0) {
                    const newImageURLsList = moveImage(imageURLsList, position, newPosition);
                    setImageURLsList(newImageURLsList);
                    setImagePosition(newPosition);
                }
            }
        }
    }

    function imageDisplayStep(move: number, position: number | null) {
        if (typeof position === 'number') {
            if (move > 0) {
                if (position < -1 + imageURLsList.length) {
                    let newPosition = position + move;
                    setImagePosition(newPosition);
                }
            }
            if (move < 0) {
                if (position > 0) {
                    let newPosition = position + move;
                    setImagePosition(newPosition);
                }
            }
        }
    }

    const handlers = useSwipeable({
        onSwipedLeft: () => {
            imageDisplayChange(+1, imageURLsList[imagePosition]);
        },
        onSwipedRight: () => {
            imageDisplayChange(-1, imageURLsList[imagePosition]);
        },
        trackMouse: false,
        preventScrollOnSwipe: true,
    });

    let clicker = false;
    function click() {
        clicker = true;
    }

    const newImageUrlsRender1: JSX.Element[] = [];
    const newImageUrlsRender2: JSX.Element[] = [];

    if (imageURLsList.length < 1) {
        return;
    } else {
        let filterImageURLsList = imageURLsList.filter((e) => e.statusDelete === false);

        filterImageURLsList.forEach((image, index) => {
            let pos = props.getPosition(image.id, filterImageURLsList);
            if (pos === imagePosition) {
                click();
            }
            if (clicker) {
                newImageUrlsRender2.push(
                    <img
                        className={`${style.imageAdded} ${pos === imagePosition ? style.imageDisplayed : ''}`}
                        key={image.id || index}
                        src={image.image}
                        loading="lazy"
                        onClick={() => props.handleImageSelect(image)}
                        alt="Preview"
                    />
                );
            }
            if (!clicker) {
                newImageUrlsRender1.push(
                    <img
                        className={`${style.imageAdded} ${pos === imagePosition ? style.imageDisplayed : ''}`}
                        key={image.id || index}
                        src={image.image}
                        loading="lazy"
                        onClick={() => props.handleImageSelect(image)}
                        alt="Preview"
                    />
                );
            }
        });
    }
    return (
        <>
            <div className={style.container} {...handlers}>
                {isVisibleEdit && (
                    <div className={style.saveIcon} data-tooltip="Uložiť" onClick={makeImagesSave}>
                        <FontAwesomeIcon icon={faFloppyDisk} />
                    </div>
                )}
                {isVisibleEdit && (
                    <div
                        className={style.trashIcon}
                        data-tooltip="Zmazať fotografiu"
                        onClick={() => markImageAsDeleted(imageURLsList[imagePosition])}
                    >
                        <FontAwesomeIcon icon={faTrash} />
                    </div>
                )}
                {!isVisibleEdit &&
                    (component === 'editComponent' || component === 'newComponent') && (
                        <div
                            className={style.editIcon}
                            onClick={() => setIsVisibleEdit(true)}
                            data-tooltip="Upraviť"
                        >
                            <FontAwesomeIcon icon={faPenToSquare} />
                        </div>
                    )}
                <div className={style.imageDisplayContainer}>
                    <div
                        className={style.prev}
                        onClick={() => {
                            imageDisplayChange(-1, imageURLsList[imagePosition]);
                        }}
                    >
                        &#10094;
                    </div>

                    <div className={style.imageDisplay}>
                        <img
                            className={style.imagePreviewed}
                            loading="lazy"
                            src={imageURLsList[imagePosition].image}
                            alt=""
                        />
                    </div>

                    <div
                        className={style.next}
                        onClick={() => {
                            imageDisplayChange(+1, imageURLsList[imagePosition]);
                        }}
                    >
                        &#10095;
                    </div>

                    <div className={style.cancel} onClick={props.closeModal} data-tooltip="Zavrieť">
                        <FontAwesomeIcon icon={faXmark} />
                    </div>
                </div>
                <div className={style.imageListBox}>
                    <div className={style.imageListBox1}>{newImageUrlsRender1}</div>
                    <div className={style.imageListBox2}>{newImageUrlsRender2}</div>
                </div>
            </div>
        </>
    );
}
