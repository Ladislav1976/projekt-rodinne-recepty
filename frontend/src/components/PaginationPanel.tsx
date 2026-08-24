import style from '../assets/styles/components/PaginationPanel.module.css';

import PageButton from './PageButton';
import { PaginationPanelProps } from '../types/foodTypes';

export default function PaginationPanel(props: PaginationPanelProps) {
    const isMobile = props.isMobile;

    const page = props.page;
    const itemsQf = props.itemsQf;
    const getPaginationRange = (currentPage: number, totalPages: number) => {
        const delta = 2;
        const range = [];

        for (let i = 1; i <= totalPages; i++) {
            if (
                i === 1 ||
                i === totalPages ||
                (i >= currentPage - delta && i <= currentPage + delta)
            ) {
                range.push(i);
            } else if (range[range.length - 1] !== '&hellip;') {
                range.push('&hellip;');
            }
        }
        return range;
    };
    const pagesArray = getPaginationRange(page, itemsQf.TotalNumOfPages);

    return (
        <>
            {!isMobile && (
                <div className={style.paginationContainer}>
                    <nav className={style.paginationNav}>
                        <button
                            className={style.navButton}
                            type="button"
                            onClick={() => props.pageChange(page - 1)}
                            disabled={!itemsQf?.previous || page === 1}
                        >
                            &lt;&lt;
                        </button>
                        {pagesArray.map((pg, index) => {
                            if (pg === '&hellip;') {
                                return (
                                    <span key={`ellipsis-${index}`} className={style.ellipsis}>
                                        &hellip;
                                    </span>
                                );
                            }
                            return (
                                <PageButton
                                    key={pg}
                                    pg={pg as number}
                                    page={page}
                                    pageChange={props.pageChange}
                                />
                            );
                        })}
                        <button
                            className={style.navButton}
                            type="button"
                            onClick={() => props.pageChange(page + 1)}
                            disabled={page === itemsQf?.TotalNumOfPages}
                        >
                            &gt;&gt;
                        </button>
                    </nav>
                    <div className={style.paginationInfo}>
                        ({itemsQf?.FirstItemsOnPage} - {itemsQf?.LastItemsOnPage}) z{'\u00A0'}
                        {itemsQf?.TotalItems}
                        <select
                            className={style.pageSizeSelect}
                            onChange={props.pageSizeChange}
                            value={props.pageSize ?? ''}
                        >
                            <option>2</option>
                            <option>4</option>
                            <option>6</option>
                            <option>8</option>
                            <option>10</option>
                            <option>20</option>
                            <option>30</option>
                            <option>40</option>
                        </select>
                    </div>
                </div>
            )}
        </>
    );
}
