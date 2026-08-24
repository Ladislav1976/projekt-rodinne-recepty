import style from '../assets/styles/components/PageButton.module.css';
import { PageButtonProps } from '../types/foodTypes';

function PageButton(props: PageButtonProps) {
    const page = props.page;
    const pg = props.pg;

    return (
        <button
            type="button"
            className={pg === page ? style.buttonCurrentPage : style.button}
            onClick={() => props.pageChange(pg)}
        >
            {pg}
        </button>
    );
}

export default PageButton;
