import style from '../assets/styles/components/RightSidebar.module.css';
import { createPortal } from 'react-dom';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { RightSidebarProps } from '../types/foodTypes';
import { useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useAuthStore } from '../zustand/useAuthStore';

export default function RightSidebar(props: RightSidebarProps) {
    const auth = useAuthStore.getState();
    const admin = auth.userRes?.role === 'Admin';
    const me = auth.userRes?.email === 'ladislav.filka@gmail.com';
    const user2 = auth.userRes?.email === 'mvozar@gmail.com';

    const toggle = props.toggle;
    const setToggle = props.setToggle;
    const navigate = useNavigate();

    useEffect(() => {
        if (toggle) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [toggle]);

    function handleNavigate(url: string) {
        navigate({ to: url });
        setToggle(!toggle);
    }

    const sidebarContent = (
        <>
            <div
                className={`${style.sidebarAdmin} ${toggle ? style.isActive : ''}`}
                onClick={(e) => {
                    if (toggle && e.target === e.currentTarget) {
                        setToggle(!toggle);
                    }
                }}
            >
                <button
                    className={style.cancelButton}
                    onClick={() => {
                        if (toggle) {
                            setToggle(!toggle);
                        }
                    }}
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>
                <div className={style.container}>
                    {admin && (me || user2) && (
                        <button
                            className={style.li}
                            onClick={() => handleNavigate('/adm/login-history')}
                            type="button"
                        >
                            Audit log
                        </button>
                    )}
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/deletion-logs')}
                        type="button"
                    >
                        Údržba systému
                    </button>
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/social_media')}
                        type="button"
                    >
                        Sociálne siete
                    </button>
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/units')}
                        type="button"
                    >
                        Jednotky
                    </button>
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/category')}
                        type="button"
                    >
                        Kategorizácia jedál
                    </button>
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/management')}
                        type="button"
                    >
                        Užívatelia
                    </button>
                    <button
                        className={style.li}
                        onClick={() => handleNavigate('/adm/register')}
                        type="button"
                    >
                        Nový účet
                    </button>
                </div>
            </div>
        </>
    );
    return createPortal(sidebarContent, document.body);
}
