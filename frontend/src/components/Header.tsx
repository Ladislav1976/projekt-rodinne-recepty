import UserInfo from './UserInfo';

import style from '../assets/styles/components/Header.module.css';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import receptyLogo from '../image/rodinne_recepty_logo.png';

import {
    faCommentDots,
    faGear,
    faHouse,
    faRightFromBracket,
} from '@fortawesome/free-solid-svg-icons';

import MenuToggle from './MenuToggle';
import RightPanelAdmin from './RightSidebar';
import { TContainer } from '../types/foodTypes';
import ModalMessage from '../modals/ModalMessage';
import Confirm from '../reports/Confirm';
import { useState } from 'react';
import Modal from '../modals/Modal';
import SaveLoading from '../reports/SaveLoading';
import { useNavigate } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
import { useUser } from '../hooks/queries/useUser';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { usePostLogout } from '../hooks/mutations/usePostLogout';

const USER = { role: 'Admin', is_superuser: true };

export default function Header() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();
    const { userRes, accessToken } = useAuthStore();
    const id = userRes?.id || '';

    const userQf = useUser(String(id), false, axiosPrivate, accessToken);

    const { page, pageSize, ordering, setErrMsg } = useAppStore();

    const [toggle, setToggle] = useState(false);

    const navigate = useNavigate();

    // #####  2. STATE  #######
    const [message, setMessage] = useState<string>('');
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####

    const logOut = usePostLogout({ setErrMsg, setModalLoadingFlag, setIsSaving });

    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    async function handlerNavToFoods() {
        const params: TContainer = {
            ordering: ordering,
            page: 1,
            page_size: pageSize,
            is_deleted: false,
        };

        navigate({ to: '/recepty', search: { ...params } });
    }

    async function handlerNavToSpeakEasy() {
        const params: TContainer = {
            ordering: ordering,
            page: page,
            page_size: pageSize,
            // is_deleted: false,
        };

        navigate({ to: '/speak-easy', search: { ...params } });
    }

    async function handlerNavToUsers() {
        navigate({ to: '/adm/management' });
    }

    function handleLogOut(event?: React.MouseEvent<HTMLElement>) {
        if (event) event.preventDefault();
        setModalDeleteFlag(true);
        setMessage(`Budete odhlásený zo svojho účtu.`);
    }
    return (
        <>
            <div className={style.lContainer}>
                <div className={style.lHeader}>
                    <div className={style.receptyLogoContainer}>
                        <div className={style.receptyLogo}>
                            <img src={receptyLogo} alt="Logo Rodinne recepty" />
                        </div>
                        <span>Rodinné recepty</span>
                    </div>
                    <nav className={style.navLeft}>
                        <button
                            className={style.houseButton}
                            onClick={handlerNavToFoods}
                            type="button"
                            aria-label="Hlavná stránka"
                            // data-tooltip="Hlavná stránka"
                            title="Hlavná stránka"
                        >
                            <FontAwesomeIcon icon={faHouse} />
                        </button>
                        <button
                            className={style.speakEasyButton}
                            onClick={handlerNavToSpeakEasy}
                            type="button"
                            aria-label="Speak Easy"
                            // data-tooltip="Speak Easy"
                            title="Speak Easy"
                        >
                            <FontAwesomeIcon icon={faCommentDots} />
                        </button>
                    </nav>

                    <nav className={style.navRight}>
                        <UserInfo handleLogOut={handleLogOut} />
                        <button
                            className={style.logoutButton}
                            onClick={handleLogOut}
                            type="button"
                            aria-label="Odhlásiť"
                            // data-tooltip="Odhlásiť"
                            title="Odhlásiť"
                        >
                            <FontAwesomeIcon icon={faRightFromBracket} />
                        </button>
                        {(userQf?.data?.is_superuser === USER.is_superuser ||
                            userQf?.data?.role === USER.role) && (
                            <div className={style.settings}>
                                <div className={style.toggleContainer}>
                                    <MenuToggle toggle={toggle} setToggle={setToggle} />
                                </div>
                                <RightPanelAdmin toggle={toggle} setToggle={setToggle} />
                                <button
                                    className={style.navLogo}
                                    onClick={handlerNavToUsers}
                                    aria-label="Nastavenia"
                                    type="button"
                                    // data-tooltip="Nastavenia"
                                    title="Nastavenia"
                                >
                                    <FontAwesomeIcon icon={faGear} />
                                </button>
                            </div>
                        )}
                    </nav>
                </div>
            </div>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading></SaveLoading>
            </Modal>
            <ModalMessage visible={modalDeleteFlag} setModalFlag={setModalDeleteFlag}>
                <Confirm
                    setModalLoadingFlag={setModalLoadingFlag}
                    setModalDeleteFlag={setModalDeleteFlag}
                    message={message}
                    do={() => logOut.mutate({ email: userRes?.email ? userRes?.email : '' })}
                    isSaving={isSaving}
                    setIsSaving={setIsSaving}
                    cancel={() => setModalDeleteFlag(false)}
                    onCancel={'Zrušiť'}
                    onConfirm={'Odhlásiť'}
                    isDelete={false}
                ></Confirm>
            </ModalMessage>
        </>
    );
}
