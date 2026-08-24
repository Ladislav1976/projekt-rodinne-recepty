import { useChildMatches } from '@tanstack/react-router';
import style from '../assets/styles/components/MenuToggle.module.css';
import { MenuToggleProps } from '../types/foodTypes';

export default function MenuToggle(props: MenuToggleProps) {
    const toggle = props.toggle;
    const setToggle = props.setToggle;
    const childMatches = useChildMatches();
    const currentChildPathName = childMatches[0]?.pathname;
    return (
        <div
            className={`${style.menuToggle} ${toggle ? style.isActive : ''}`}
            onClick={() => setToggle(!toggle)}
        >
            <div
                className={`${style.hamburger} ${currentChildPathName === '/adm/management' || currentChildPathName === '/adm/deletion-logs' || currentChildPathName === '/adm/login-history' ? style.white : style.greyDark} `}
            >
                <span></span>
            </div>
        </div>
    );
}
