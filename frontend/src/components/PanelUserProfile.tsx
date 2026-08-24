import style from '../assets/styles/components/PanelUserProfile.module.css';

import { IPanelUserProfile } from '../types/foodTypes';

export default function PanelUserProfile(props: IPanelUserProfile) {
    const activeTab = props.activeTab;
    const setActiveTab = props.setActiveTab;

    return (
        <>
            <div className={style.panel}>
                <div className={style.containerNavButton}>
                    <button
                        className={`${style.navBtn} ${activeTab === 'userCard' ? style.active : ''}`}
                        onClick={() => setActiveTab('userCard')}
                    >
                        Profilová karta
                    </button>

                    <button
                        className={`${style.navBtn} ${activeTab === 'userEditCard' ? style.active : ''}`}
                        onClick={() => setActiveTab('userEditCard')}
                    >
                        Osobné údaje
                    </button>

                    <button
                        className={`${style.navBtn} ${activeTab === 'changePassword' ? style.active : ''}`}
                        onClick={() => setActiveTab('changePassword')}
                    >
                        Zmena hesla
                    </button>
                </div>
            </div>
        </>
    );
}
