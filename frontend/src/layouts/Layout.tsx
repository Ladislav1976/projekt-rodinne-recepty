import { Outlet } from '@tanstack/react-router';

const Layout = () => {
    return (
        <div className={'pageLayout'}>
            <Outlet />
        </div>
    );
};

export default Layout;
