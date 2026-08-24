import { useNavigate, useRouterState } from '@tanstack/react-router';
import style from '../assets/styles/pages/GeneralError.module.css';

export default function GeneralError({ error }: { error: any }) {
    const navigate = useNavigate();
    const { location } = useRouterState();

    const is404 = error?.response?.status === 404 || String(error).includes('404');
    const hasQueryParams = Object.keys(location.search).length > 0;
    return (
        <div className={style.container}>
            <h1>Ups! Niečo sa nepodarilo</h1>

            {is404 ? (
                <p>Požadovaná stránka sa nenašla alebo ste zadal zlú adresu.</p>
            ) : (
                <p>
                    Ospravedlňujeme sa za výpadok na stránke RodinneRecepty.sk. Na chybe už
                    pracujeme.'
                </p>
            )}

            {is404 ? (
                <button onClick={() => navigate({ to: '/recepty' })}>Späť na recepty</button>
            ) : hasQueryParams ? (
                <button onClick={() => navigate({ to: location.pathname, search: {} })}>
                    Späť na recepty
                </button>
            ) : (
                <button onClick={() => window.location.reload()}>Skúsiť znova</button>
            )}
        </div>
    );
}
