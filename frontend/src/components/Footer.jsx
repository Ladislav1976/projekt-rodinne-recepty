import style from '../assets/styles/components/Footer.module.css';
import { useAuthStore } from '../zustand/useAuthStore';

export default function Footer() {
    const auth = useAuthStore.getState();

    return (
        <>
            {auth?.userRes && (
                <div className={style.lContainer}>© {new Date().getFullYear()} Ladislav Filka</div>
            )}
        </>
    );
}
