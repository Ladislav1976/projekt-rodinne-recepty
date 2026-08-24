import style from '../assets/styles/layouts/SpeakEasyLayout.module.css';

import { Outlet } from '@tanstack/react-router';

const SpeakEasyLayout = () => {
    return (
        <div className={style.layout}>
            <Outlet />
        </div>
    );
};

export default SpeakEasyLayout;
