import style from '../assets/styles/layouts/FoodsLayout.module.css';

import { Outlet } from '@tanstack/react-router';

const FoodsLayout = () => {
    return (
        <div className={style.layout}>
            <div className={style.banner}>
                <div className={style.container}>
                    <span>Rodinné recepty</span>
                </div>
            </div>

            <Outlet />
        </div>
    );
};

export default FoodsLayout;
