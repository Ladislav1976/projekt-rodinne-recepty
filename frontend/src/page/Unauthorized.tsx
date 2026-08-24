import style from '../assets/styles/pages/Unauthorized.module.css';
import { useNavigate } from '@tanstack/react-router';

import { useAppStore } from '../zustand/useAppStore';

const Unauthorized = () => {
    const { ordering, page, pageSize } = useAppStore.getState();

    const navigate = useNavigate({ from: '/unauthorized' });
    const paramsFoods = {
        ordering: ordering || 'date',
        page: page || 1,
        page_size: pageSize || 20,
        is_deleted: false,
    };
    function goBack() {
        navigate({
            to: '/recepty',
            search: { ...paramsFoods },
            replace: true,
        });
    }

    return (
        <div className={style.main}>
            <h1>Prístup zamietnuty</h1>
            <br />
            <p>Nemáte povolený prístup na editovanie stránky.</p>

            <button className={style.button} onClick={goBack}>
                Späť
            </button>
        </div>
    );
};

export default Unauthorized;
