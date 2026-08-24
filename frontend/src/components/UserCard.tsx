import { useRef, useState, useEffect } from 'react';
import style from '../assets/styles/components/UserCard.module.css';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faFacebook,
    faInstagram,
    faLinkedin,
    faXTwitter,
} from '@fortawesome/free-brands-svg-icons';
import { faGlobe, faUserShield } from '@fortawesome/free-solid-svg-icons';
import { ISocMedia, UserProfileProps } from '../types/foodTypes';
import receptyLogo from '../image/rodinne_recepty_logo_grey_dark.png';

import { useAuthStore } from '../zustand/useAuthStore';
import user_image from '../image/user_image.png';
const AVAILABLE_ROLES = [
    { role: 'Admin', viewRole: 'Admin' },
    { role: 'User_readOnly', viewRole: 'Read' },
    { role: 'User_edit', viewRole: 'Self Edit' },
    { role: 'Editor', viewRole: 'Edit' },
];
export default function UserCard(props: UserProfileProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const auth = useAuthStore.getState();

    // #####  2. STATE  #######
    const userQf = props.userQf || [];
    const socMediaSet = props.socMediaSet;

    const [loaded, setLoaded] = useState<boolean>(false);
    const firstName = userQf?.first_name || '';
    const lastName = userQf?.last_name || '';
    const email = userQf?.email || '';
    const role = userQf?.role || '';
    const foodsCount = userQf?.foods_count || '';

    const errRef = useRef<HTMLParagraphElement>(null);

    // #####  3. API / MUTATIONS  #####

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        errRef?.current?.focus();
    }, []);

    return (
        <>
            <div
                className={style.userCardContent}
                style={{
                    opacity: loaded ? 1 : 0,
                    transition: 'opacity 0.2s ease-in',
                }}
            >
                <img
                    className={style.profileImage}
                    loading="lazy"
                    src={userQf?.avatar || user_image}
                    alt="Profilový obrazok"
                    onLoad={() => setLoaded(true)}
                    onError={(e) => {
                        setLoaded(true);
                        e.currentTarget.src = user_image;
                    }}
                    key={auth?.userRes?.id}
                />
                <div className={style.card}>
                    <div className={style.name}>{`${firstName} ${lastName}`}</div>

                    <div className={style.midContainer}>
                        {' '}
                        <div className={style.role}>
                            <span>
                                {' '}
                                {AVAILABLE_ROLES.find((r) => r.role === role)?.viewRole ||
                                    'Neznáma rola'}
                            </span>
                            <FontAwesomeIcon icon={faUserShield} />
                        </div>
                        <div className={style.receptyCount}>
                            {' '}
                            <span>{foodsCount} </span>
                            <img
                                loading="lazy"
                                src={receptyLogo}
                                alt="Recepty obrazok"
                                // titul="Počet receptov"
                            />
                        </div>
                    </div>
                    <div className={style.socialMediaContainer}>
                        <div className={style.linksWrapper}>
                            {Array.from(socMediaSet ?? []).map((a) => {
                                const foundPlatform = (userQf?.available_social_media || []).find(
                                    (b: ISocMedia) => b.id === a.platform
                                );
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
                                    <a
                                        className={style.link}
                                        href={a.url_platform}
                                        target="_blank"
                                        key={a.url_platform}
                                        rel="noopener noreferrer"
                                    >
                                        <FontAwesomeIcon icon={icon} style={{ color: st }} />
                                    </a>
                                );
                            })}
                        </div>
                        <a className={style.button} href={`mailto:${email}`} aria-label="Sprava">
                            Správa
                        </a>
                    </div>
                </div>
            </div>
        </>
    );
}
