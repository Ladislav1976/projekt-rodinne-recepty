import style from '../assets/styles/components/PanelAdmin.module.css';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useAuthStore } from '../zustand/useAuthStore';

export default function PanelAdmin() {
    const navigate = useNavigate();
    const auth = useAuthStore.getState();

    const admin = auth.userRes?.role === 'Admin';
    const me = auth.userRes?.email === 'ladislav.filka@gmail.com';
    const user2 = auth.userRes?.email === 'mvozar@gmail.com';
    const childMatches = useLocation();

    const currentPage = childMatches?.pathname;

    return (
        <>
            <div className={style.panel}>
                <div className={style.containerNavButton}>
                    {admin && (me || user2) && (
                        <button
                            className={`${style.navBtn} ${currentPage === '/adm/login-history' ? style.active : ''}`}
                            onClick={() =>
                                navigate({
                                    to: '/adm/login-history',
                                })
                            }
                        >
                            Audit log
                        </button>
                    )}
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/deletion-logs' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/deletion-logs',
                            })
                        }
                    >
                        Údržba systému
                    </button>
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/social_media' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/social_media',
                            })
                        }
                    >
                        Sociálne siete
                    </button>
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/units' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/units',
                            })
                        }
                    >
                        Jednotky
                    </button>
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/category' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/category',
                            })
                        }
                    >
                        Kategorizácia jedál
                    </button>
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/management' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/management',
                            })
                        }
                    >
                        Užívatelia
                    </button>
                    <button
                        className={`${style.navBtn} ${currentPage === '/adm/register' ? style.active : ''}`}
                        onClick={() =>
                            navigate({
                                to: '/adm/register',
                            })
                        }
                    >
                        Nový účet
                    </button>
                </div>
            </div>
        </>
    );
}
