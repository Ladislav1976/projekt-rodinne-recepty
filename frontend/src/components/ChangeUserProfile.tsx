import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import style from '../assets/styles/components/ChangeUserProfile.module.css';
import CSRFToken from '../page/CSFRToken';
import { IChangeUserProfile, ISetSocMedia, ISocMedia } from '../types/foodTypes';
import {
    faCamera,
    faGlobe,
    faTrash,
    faUserShield,
    faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
    faFacebook,
    faInstagram,
    faLinkedin,
    faXTwitter,
} from '@fortawesome/free-brands-svg-icons';
import user_image from '../image/user_image.png';
import receptyLogo from '../image/rodinne_recepty_logo_grey_dark.png';
import { useState } from 'react';
import { useAuthStore } from '../zustand/useAuthStore';
const AVAILABLE_ROLES = [
    { role: 'Admin', viewRole: 'Admin' },
    { role: 'User_readOnly', viewRole: 'Read' },
    { role: 'User_edit', viewRole: 'Self Edit' },
    { role: 'Editor', viewRole: 'Edit' },
];
export default function ChangeUserProfile(props: IChangeUserProfile) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const auth = useAuthStore.getState();

    // #####  2. STATE  #######
    const userQf = props.userQf;
    const firstName = userQf?.first_name || '';
    const lastName = userQf?.last_name || '';
    const email = userQf?.email || '';
    const role = userQf?.role || '';
    const foodsCount = userQf?.foods_count || '';
    const handleSubmit = props.handleSubmit;
    const [loaded, setLoaded] = useState<boolean>(false);

    const imageContainer = props.imageContainer;
    const images = props.images;
    const handleResetToOriginal = props.handleResetToOriginal;
    const handleItemToDelete = props.handleItemToDelete;
    const handleImageChange = props.handleImageChange;

    const addedSocMedia = props.addedSocMedia;
    const setAddedSocMedia = props.setAddedSocMedia;
    const socMediaUrl = props.socMediaUrl;
    const setSocMediaUrl = props.setSocMediaUrl;
    const handleUploadSocMedia = props.handleUploadSocMedia;
    const socMediaSet = props.socMediaSet;
    const makePlatformToDelete = props.makePlatformToDelete;

    function handleFindItem(platform: ISetSocMedia): ISocMedia | undefined {
        return (userQf?.available_social_media || []).find(
            (a: ISocMedia) => a.id === platform.platform
        );
    }

    return (
        <>
            <div className={style.changeUserContainer}>
                <form className={style.form} onSubmit={handleSubmit}>
                    <CSRFToken />

                    <div
                        className={style.userCardContent}
                        style={{
                            opacity: loaded ? 1 : 0,
                            transition: 'opacity 0.2s ease-in',
                        }}
                    >
                        {' '}
                        <div className={style.profileImageContainer}>
                            <img
                                className={style.profileImage}
                                loading="lazy"
                                src={imageContainer.image || user_image}
                                alt="Profilový obrazok"
                                onLoad={() => setLoaded(true)}
                                onError={(e) => {
                                    setLoaded(true);
                                    e.currentTarget.src = user_image;
                                }}
                                key={auth?.userRes?.id}
                            />
                            <div className={style.photo_actions}>
                                {imageContainer.image && images.length !== 0 && (
                                    <button
                                        className={style.deleteImageIcon}
                                        onClick={handleResetToOriginal}
                                        type="button"
                                        aria-label="Zrušiť"
                                        title="Zrušiť"
                                    >
                                        <FontAwesomeIcon icon={faXmark} />
                                    </button>
                                )}
                                {imageContainer.image && images.length === 0 && (
                                    <button
                                        type="button"
                                        className={style.deleteImageIcon}
                                        onClick={() =>
                                            handleItemToDelete(
                                                `Profilová fotografia bude natrvalo vymazaná.`,
                                                'Profile Image'
                                            )
                                        }
                                        title="Vymazať fotografiu"
                                        aria-label="Vymazať fotografiu"
                                    >
                                        <FontAwesomeIcon icon={faTrash} />
                                    </button>
                                )}
                                <label
                                    htmlFor="TlačidloPreFotografiu"
                                    className={style.imageIcon}
                                    title="Pridať fotografiu"
                                >
                                    <input
                                        className={style.visuallyHidden}
                                        style={{ visibility: 'hidden' }}
                                        type="file"
                                        accept="image/jpeg,image/png,image/gif"
                                        aria-label="Pridať fotografiu"
                                        id="TlačidloPreFotografiu"
                                        onChange={(e) => handleImageChange(e)}
                                    />

                                    <FontAwesomeIcon icon={faCamera}></FontAwesomeIcon>
                                    <span className={style.visuallyHidden}>Pridať fotografiu</span>
                                </label>
                            </div>{' '}
                        </div>
                        <div className={style.card}>
                            <div className={style.name}>{`${firstName} ${lastName}`}</div>

                            <a className={style.email} href={`mailto:${email}`}>
                                {`@${firstName?.toLocaleLowerCase()}_${lastName?.toLocaleLowerCase()}`}
                            </a>

                            <div className={style.midContainer}>
                                {' '}
                                <div className={style.role}>
                                    <FontAwesomeIcon icon={faUserShield} />
                                    {`\u00A0-\u00A0${
                                        AVAILABLE_ROLES.find((r) => r.role === role)?.viewRole ||
                                        'Neznáma rola'
                                    }`}
                                </div>
                                <div className={style.receptyCount}>
                                    <img loading="lazy" src={receptyLogo} alt="Recepty obrazok" />

                                    {`\u00A0-\u00A0${foodsCount}`}
                                </div>
                            </div>
                            <div className={style.inputSocMedia}>
                                <select
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setAddedSocMedia(val === '' ? null : Number(val));
                                    }}
                                    value={addedSocMedia ?? ''}
                                >
                                    <option value="">Vyberte...</option>
                                    {(userQf?.available_social_media || []).map(
                                        (socMedia) =>
                                            socMedia && (
                                                <option
                                                    key={socMedia.id || socMedia.social_media}
                                                    value={socMedia.id}
                                                >
                                                    {socMedia.social_media}
                                                </option>
                                            )
                                    )}
                                </select>
                                <label
                                    className={style.label}
                                    htmlFor="Sociálna sieť"
                                    aria-label="Sociálna sieť"
                                />
                                <input
                                    type="text"
                                    id="Sociálna sieť"
                                    placeholder="Vložiť adresu.."
                                    onChange={(e) => setSocMediaUrl(e.target.value)}
                                    value={socMediaUrl}
                                    aria-required="true"
                                ></input>{' '}
                                {!!addedSocMedia && (
                                    <button
                                        className={style.button}
                                        onClick={() => {
                                            handleUploadSocMedia({
                                                platform: addedSocMedia,
                                                url_platform: socMediaUrl,
                                                isDeleted: false,
                                            });
                                        }}
                                        type="button"
                                        aria-label="Pridať sociálnu sieť"
                                        title="Pridať sociálnu sieť"
                                    >
                                        Vložiť
                                    </button>
                                )}
                                {addedSocMedia === null && (
                                    <button type="submit" className={style.button}>
                                        Uložiť
                                    </button>
                                )}
                            </div>

                            <div className={style.socialMediaContainer}>
                                {Array.from(socMediaSet ?? []).map((platform) => {
                                    const foundPlatform = (
                                        userQf?.available_social_media || []
                                    ).find((b: ISocMedia) => b.id === platform.platform);
                                    let icon = faGlobe;
                                    let st = '#333333';
                                    if (!!foundPlatform) {
                                        switch (foundPlatform?.social_media?.toLowerCase()) {
                                            case 'facebook':
                                                icon = faFacebook;
                                                st = '#4267B2';
                                                break;
                                            case 'instagram':
                                                icon = faInstagram;
                                                st = '#E1306C';
                                                break;

                                            case 'linkedin':
                                                icon = faLinkedin;
                                                st = '#0077B5';
                                                break;
                                            case 'twitter':
                                                icon = faXTwitter;
                                                st = '#000000';
                                                break;
                                            default:
                                                icon = faGlobe;
                                                st = '#333333';
                                        }
                                    }
                                    return (
                                        <div key={platform.url_platform}>
                                            <a
                                                className={`${style.link} ${platform.isDeleted === true ? style.isDeleted : ''}`}
                                                href={platform.url_platform}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <FontAwesomeIcon
                                                    icon={icon}
                                                    style={{ color: st }}
                                                />
                                            </a>
                                            <button
                                                className={style.deleteButton}
                                                onClick={() => {
                                                    const media = handleFindItem(platform);
                                                    if (media) {
                                                        makePlatformToDelete(media);
                                                    } else {
                                                        console.error(
                                                            'Sociálna sieť nebola nájdená'
                                                        );
                                                    }
                                                }}
                                                type="button"
                                                aria-label="Vymazať"
                                                title="Vymazať"
                                            >
                                                <FontAwesomeIcon icon={faTrash} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}
