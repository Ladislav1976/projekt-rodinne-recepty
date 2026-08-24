import style from '../assets/styles/components/UserInfo.module.css';
import user_image from '../image/user_image.png';
import { useState, useEffect } from 'react';

import { useAuthStore } from '../zustand/useAuthStore';

import { useNavigate } from '@tanstack/react-router';
interface IUserInfo {
    handleLogOut: (event: React.MouseEvent<HTMLElement>) => void;
}
export default function UserInfo(props: IUserInfo) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const auth = useAuthStore.getState();
    const navigate = useNavigate();

    // #####  2. STATE  #######

    const [imagePreview, setImagePreview] = useState<string>('');

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    useEffect(() => {
        const avatar = auth?.userRes?.avatar;
        if (!avatar) {
            setImagePreview('');
            return;
        }
        setImagePreview(avatar);
    }, [auth]);

    // #####  5. EVENT HANDLERS  #####

    return (
        <>
            <button
                className={style.dropBtnUser}
                onClick={() =>
                    navigate({
                        to: '/user-profile/$id',
                        params: { id: auth?.userRes?.id.toString() },
                    })
                }
                type="button"
                aria-label="Osobný profil"
                // data-tooltip="Osobný profil"
                title="Osobný profil"
            >
                <img
                    className={style.image}
                    src={imagePreview || user_image}
                    onError={(e) => {
                        e.currentTarget.src = user_image;
                    }}
                    alt="user_image"
                />
                <div
                    className={style.name}
                >{`${auth?.userRes?.first_name} ${auth?.userRes?.last_name}`}</div>
            </button>
        </>
    );
}
