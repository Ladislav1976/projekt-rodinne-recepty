import '../index.css';

import Header from '../components/Header';
import Footer from '../components/Footer';

import { Outlet } from '@tanstack/react-router';

const PersistLayout = () => {
    return (
        <div className={'pageLayout'}>
            <header>
                <Header />
            </header>
            <main>
                <Outlet />
            </main>
            <footer>
                <Footer />
            </footer>
        </div>
    );
};

export default PersistLayout;
