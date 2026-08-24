import { useNavigate } from '@tanstack/react-router';
import style from '../assets/styles/pages/NotFound.module.css';
export default function NotFound() {
    const navigate = useNavigate();

    return (
        <div className={style.container}>
            <h1>Ups! Niečo sa nepodarilo</h1>
            <p>Požadovaná stránka sa nenašla alebo ste zadal zlú adresu.</p>
            <button onClick={() => navigate({ to: '/recepty' })}>Späť na recepty</button>
        </div>
    );
}
