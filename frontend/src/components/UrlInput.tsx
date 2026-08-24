import style from '../assets/styles/components/UrlInput.module.css';
import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faTrash,
    faCheck,
    faXmark,
    faFloppyDisk,
    faPlus,
    faTrashCanArrowUp,
} from '@fortawesome/free-solid-svg-icons';
import { useRestoreUrl } from '../hooks/mutations/useRestoreUrl';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { IUrlWithStatus, UrlProps, UrlsInputProps } from '../types/foodTypes';

function Url(props: UrlProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();
    // #####  2. STATE  #######

    const [urlDefault, setUrlDefault] = useState<string>('');
    const [urlNameDefault, setUrlNameDefault] = useState<string>('');
    const [url, setUrl] = useState<IUrlWithStatus>(props.url || '');
    const isChanged = urlDefault !== '' || urlNameDefault !== '';
    const isHighlighted = !!props.is_deleted && props.deleted_at === url.deleted_at;

    // #####  3. API / MUTATIONS  #####

    const restoreUrl = useRestoreUrl(
        axiosPrivate,
        props.showMessage,
        props.setIsSaving,
        props.foodId
    );
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        setUrl(props.url);
    }, [props.url]);

    // #####  5. EVENT HANDLERS  #####

    function handleUpdateUrlName(event: React.ChangeEvent<HTMLInputElement>) {
        if (!urlNameDefault) {
            setUrlNameDefault(url.urlName);
            setUrl({
                ...url,
                urlName: event.target.value,
            });
        } else {
            setUrl({
                ...url,
                urlName: event.target.value,
            });
        }
    }

    function handleUpdateUrl(event: React.ChangeEvent<HTMLInputElement>) {
        if (!urlDefault) {
            setUrlDefault(url.url);
            setUrl({
                ...url,
                url: event.target.value,
            });
        } else {
            setUrl({
                ...url,
                url: event.target.value,
            });
        }
    }
    function handleCancelUrl() {
        if (urlDefault) {
            setUrl({ ...url, url: urlDefault });
            setUrlDefault('');
        }
        if (urlNameDefault) {
            setUrl({ ...url, urlName: urlNameDefault });
            setUrlNameDefault('');
        }
    }

    function handleUpdateUrlList() {
        props.updateUrlList?.(url);
        setUrlDefault('');
        setUrlNameDefault('');
    }

    async function handleRestoreUrl() {
        if (props.component === 'viewComponent') {
            props.setIsSaving?.(true);
            restoreUrl.mutate({ id: url.id, deleted_at: props.deleted_at });
        }
    }
    return (
        <>
            <div className={style.urlContainer}>
                {props.component === 'viewComponent' && (
                    <>
                        <div className={style.urlId}>{props.index + 1}.</div>
                        <div
                            className={style.linkCont}
                            style={{
                                fontWeight: isHighlighted ? 'bold' : undefined,
                                backgroundColor: isHighlighted ? '#e6f4ea' : undefined,
                                border: isHighlighted ? ' 1px solid #34a853' : undefined,
                                boxShadow: isHighlighted ? '0 2px 4px rgba(0,0,0,0.05)' : undefined,
                            }}
                        >
                            <a
                                className={style.urlTextView}
                                href={url?.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {url?.urlName}
                            </a>
                            {props.component === 'viewComponent' && props.is_deleted && (
                                <button
                                    className={style.restoreButton}
                                    onClick={handleRestoreUrl}
                                    style={{
                                        visibility: isHighlighted ? 'hidden' : 'visible',
                                    }}
                                    type="button"
                                    aria-label="Obnoviť adresu"
                                    title="Obnoviť adresu"
                                >
                                    <FontAwesomeIcon
                                        className={style.faTrashCan}
                                        icon={faTrashCanArrowUp}
                                    />
                                </button>
                            )}
                        </div>
                    </>
                )}

                {(props.component === 'editComponent' || props.component === 'newComponent') && (
                    <>
                        <div className={style.urlId}>{props.index + 1}.</div>
                        <div className={style.intContainer}>
                            <input
                                className={style.urlEditView}
                                value={url.urlName}
                                type="text"
                                id="urlName"
                                name="urlName"
                                aria-label="Meno existujúcej url adresy webovej stránky"
                                size={50}
                                onChange={handleUpdateUrlName}
                            />
                            <input
                                className={style.urlEditView}
                                value={url.url}
                                type="url"
                                id="url"
                                name="url"
                                aria-label="Existujúca url adresa webovej stránky"
                                size={1000}
                                onChange={handleUpdateUrl}
                            />
                        </div>
                        <div className={style.iconBox}>
                            <button
                                className={isChanged ? style.editButton : style.okButton}
                                onClick={handleUpdateUrlList}
                                type="button"
                                aria-label={isChanged ? 'Uložiť adresu' : 'Adresa je uložená'}
                                title={isChanged ? 'Uložiť adresu' : 'Adresa je uložená'}
                            >
                                <FontAwesomeIcon
                                    color={isChanged ? '#fd0000' : '#558113'}
                                    icon={isChanged ? faFloppyDisk : faCheck}
                                />
                            </button>

                            <button
                                className={style.deleteButton}
                                onClick={() => {
                                    props.handleUrlDelete(url);
                                }}
                                type="button"
                                aria-label="Vymazať"
                                title="Vymazať"
                            >
                                <FontAwesomeIcon icon={faTrash} />
                            </button>
                            {isChanged && (
                                <button
                                    className={style.cancelButton}
                                    onClick={handleCancelUrl}
                                    type="button"
                                    aria-label="Zrušiť"
                                    title="Zrušiť"
                                >
                                    <FontAwesomeIcon icon={faXmark} />
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

const URL_REGEX =
    /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/;

export default function UrlInput(props: UrlsInputProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    let uniqueID = new Date().toISOString();

    // #####  2. STATE  #######

    const urlList = props.urlList;
    const [addedUrl, setAddedUrl] = useState('');
    const [addedUrlName, setAddedUrlName] = useState('');
    const [validUrl, setValidUrl] = useState(false);

    const component = props.component;

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        setValidUrl(URL_REGEX.test(addedUrl));
    }, [addedUrl]);

    // #####  5. EVENT HANDLERS  #####

    function handleUrlDelete(url: IUrlWithStatus) {
        props.deleteUrl?.(url);
    }

    function addURL() {
        if (!addedUrl || !addedUrlName) {
            props.handleSetModalErrorMissing?.('Doplňte chýbajúcu adresu');
            return;
        }
        if (!validUrl) {
            props.handleSetModalErrorMissing?.('Neplatný formát! Adresa musí začínať s "https://');
            return;
        }

        props.handleAddUrl?.(
            {
                id: uniqueID,
                url: addedUrl,

                urlName: addedUrlName,
                statusDelete: false,
            },
            urlList
        );
        setAddedUrl('');
        setAddedUrlName('');
    }

    function handleChangeUrl(event: React.ChangeEvent<HTMLInputElement>) {
        setAddedUrl(event.target.value);
    }
    function handleChangeUrlName(event: React.ChangeEvent<HTMLInputElement>) {
        setAddedUrlName(event.target.value);
    }

    return (
        <>
            <div
                className={`${style.url} ${component === 'viewComponent' ? style.inView : style.inEdit}`}
            >
                <div className={style.urlBox}>
                    {(component === 'editComponent' ||
                        component === 'newComponent' ||
                        (component === 'viewComponent' && urlList.length > 0)) && (
                        <div className={style.title}>
                            <p>Zdroj</p>
                        </div>
                    )}
                    {(component === 'editComponent' || component === 'newComponent') && (
                        <>
                            {(component === 'newComponent' || component === 'editComponent') && (
                                <>
                                    <div className={style.inputContainer}>
                                        <input
                                            className={style.newUrl}
                                            value={addedUrlName}
                                            type="text"
                                            id="urlName"
                                            name="urlName"
                                            aria-label="Názov novej url adresy"
                                            placeholder="Pridať názov"
                                            onChange={handleChangeUrlName}
                                        />
                                        <input
                                            className={style.newUrl}
                                            value={addedUrl}
                                            type="url"
                                            id="url"
                                            name="url"
                                            aria-label="Nová url adresa"
                                            placeholder="https://example.com"
                                            onChange={handleChangeUrl}
                                        />
                                    </div>
                                    <button
                                        className={style.addNewUrlButton}
                                        onClick={addURL}
                                        type="button"
                                        aria-label="Pridať novú adresu"
                                        title="Pridať novú adresu"
                                    >
                                        <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>
                <div
                    className={`${style.urlRender} ${component === 'viewComponent' ? style.inView : style.inEdit}`}
                >
                    {(urlList || [])
                        .filter((a: IUrlWithStatus) => a.statusDelete === false)
                        .map((url: IUrlWithStatus, index: number) => {
                            return (
                                <Url
                                    url={url}
                                    key={url.id}
                                    index={index}
                                    urlList={urlList}
                                    component={component}
                                    handleUrlDelete={handleUrlDelete}
                                    updateUrlList={props.updateUrlList}
                                    is_deleted={props.is_deleted}
                                    deleted_at={props.deleted_at}
                                    foodId={props.foodId || null}
                                    showMessage={props.showMessage || (() => {})}
                                    setIsSaving={props.setIsSaving || (() => {})}
                                />
                            );
                        })}
                </div>
            </div>
        </>
    );
}
