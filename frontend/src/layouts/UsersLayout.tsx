import style from '../assets/styles/layouts/UsersLayout.module.css';
import image from '../image/banner.png';
import receptyLogo from '../image/rodinne_recepty_logo.png';

import { Outlet, useNavigate } from '@tanstack/react-router';
import { useAppStore } from '../zustand/useAppStore';
import { TContainer } from '../types/foodTypes';
function UsersLayout() {
    const { page, pageSize, ordering } = useAppStore.getState();

    const navigate = useNavigate();
    function handlerNavToFoods() {
        const params: TContainer = {
            ordering: ordering,
            page: page,
            page_size: pageSize,
            is_deleted: false,
            foodTags: [],
            user__id__in: [],
        };

        navigate({ to: `/recepty`, search: { ...params } });
    }
    return (
        <div className={style.layout}>
            <div className={style.banner}>
                <div className={style.container}>
                    <div className={style.receptyLogo} onClick={handlerNavToFoods}>
                        <img src={receptyLogo} alt="" />
                    </div>
                    <span>Osobný profil</span>
                    <img className={style.image} loading="lazy" src={image} alt="" />
                </div>
            </div>

            <Outlet />
        </div>
    );
}

export default UsersLayout;
