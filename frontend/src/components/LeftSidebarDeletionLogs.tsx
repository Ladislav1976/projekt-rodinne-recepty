import { useEffect, useState } from 'react';
import style from '../assets/styles/components/LeftSidebarDeletionLogs.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { LeftSidebarDeletionLogsProps } from '../types/foodTypes';

export default function LeftSidebarDeletionLogs({
    itemsQf,
    searchParams,
    updateSearch,
    toggle,
    setToggle,
}: LeftSidebarDeletionLogsProps) {
    const [openYears, setOpenYears] = useState<Record<number, boolean>>({});
    const [openMenu, setOpenMenu] = useState<boolean>(false);

    const months = [
        'január',
        'február',
        'marec',
        'apríl',
        'máj',
        'jún',
        'júl',
        'august',
        'september',
        'október',
        'november',
        'december',
    ];

    useEffect(() => {
        if (toggle) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [toggle]);

    function handleCheckboxChange(year: number, month: number, isChecked: boolean) {
        const paramValue = `${year}-${String(month).padStart(2, '0')}`;
        let activeMonths = searchParams.months ? (searchParams.months as string).split(',') : [];
        if (isChecked) {
            if (!activeMonths.includes(paramValue)) activeMonths.push(paramValue);
        } else {
            activeMonths = activeMonths.filter((m) => m !== paramValue);
        }

        updateSearch('.', {
            months: activeMonths.length > 0 ? activeMonths.join(',') : undefined,
            page: 1,
        });
    }

    const isMonthChecked = (year: number, month: number) => {
        const paramValue = `${year}-${String(month).padStart(2, '0')}`;
        const activeMonths = searchParams.months ? (searchParams.months as string).split(',') : [];
        return activeMonths.includes(paramValue);
    };
    const toggleYear = (year: number) => {
        setOpenYears((prev) => ({
            ...prev,
            [year]: !prev[year],
        }));
    };

    const availableDates = itemsQf?.available_dates || [];
    const availableYears = Array.from(new Set(availableDates.map((d) => d.year))).sort(
        (a, b) => b - a
    );

    return (
        <nav
            className={`${style.sidebar} ${toggle ? style.isActive : ''}`}
            onClick={(e) => {
                if (toggle && e.target === e.currentTarget) {
                    setToggle(!toggle);
                }
            }}
        >
            <button
                className={style.cancelButton}
                onClick={() => {
                    if (toggle) {
                        setToggle(!toggle);
                    }
                }}
                type="button"
            >
                <FontAwesomeIcon icon={faXmark} />
            </button>
            <ul className={style.main_menu}>
                <li className={style.menu_item}>
                    <button
                        onClick={() => setOpenMenu(!openMenu)}
                        className={style.dropdown_btn}
                        type="button"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            height="24px"
                            viewBox="0 -960 960 960"
                            width="24px"
                        >
                            <path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-40q0-17 11.5-28.5T280-880q17 0 28.5 11.5T320-840v40h320v-40q0-17 11.5-28.5T680-880q17 0 28.5 11.5T720-840v40h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Zm280 240q-17 0-28.5-11.5T440-440q0-17 11.5-28.5T480-480q17 0 28.5 11.5T520-440q0 17-11.5 28.5T480-400Zm-160 0q-17 0-28.5-11.5T280-440q0-17 11.5-28.5T320-480q17 0 28.5 11.5T360-440q0 17-11.5 28.5T320-400Zm320 0q-17 0-28.5-11.5T600-440q0-17 11.5-28.5T640-480q17 0 28.5 11.5T680-440q0 17-11.5 28.5T640-400ZM480-240q-17 0-28.5-11.5T440-280q0-17 11.5-28.5T480-320q17 0 28.5 11.5T520-280q0 17-11.5 28.5T480-240Zm-160 0q-17 0-28.5-11.5T280-280q0-17 11.5-28.5T320-320q17 0 28.5 11.5T360-280q0 17-11.5 28.5T320-240Zm320 0q-17 0-28.5-11.5T600-280q0-17 11.5-28.5T640-320q17 0 28.5 11.5T680-280q0 17-11.5 28.5T640-240Z" />
                        </svg>
                        <span>Obdobie</span>
                        <svg
                            className={`${style.arrow_icon} ${openMenu ? style.rotated : ''}`}
                            xmlns="http://www.w3.org/2000/svg"
                            height="24px"
                            viewBox="0 -960 960 960"
                            width="24px"
                        >
                            <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                        </svg>
                    </button>

                    <ul className={`${style.years_menu} ${openMenu ? style.show : ''}`}>
                        {(availableYears || []).map((year) => {
                            const isOpened = !!openYears[year];
                            return (
                                <li key={year} className={style.menu_item}>
                                    <button
                                        onClick={() => toggleYear(year)}
                                        className={style.dropdown_btn}
                                        type="button"
                                    >
                                        <span>{year}</span>
                                        <svg
                                            className={`${style.arrow_icon} ${isOpened ? style.rotated : ''}`}
                                            xmlns="http://www.w3.org/2000/svg"
                                            height="24px"
                                            viewBox="0 -960 960 960"
                                            width="24px"
                                        >
                                            <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                                        </svg>
                                    </button>

                                    <ul
                                        className={`${style.sub_menu} ${isOpened ? style.show : ''}`}
                                    >
                                        {availableDates
                                            .filter((date) => date.year === year)
                                            .map((date) => (
                                                <li
                                                    key={`${date.year}-${date.month}`}
                                                    className={style.sub_menu_item}
                                                >
                                                    <label
                                                        htmlFor={`${date.year}-${date.month}`}
                                                        className={style.checkbox_label}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            id={`${date.year}-${date.month}`}
                                                            className={style.checkbox_input}
                                                            checked={isMonthChecked(
                                                                date.year,
                                                                date.month
                                                            )}
                                                            onChange={(e) =>
                                                                handleCheckboxChange(
                                                                    date.year,
                                                                    date.month,
                                                                    e.target.checked
                                                                )
                                                            }
                                                        />
                                                        <span
                                                            className={style.checkbox_custom}
                                                        ></span>
                                                        <span className={style.month_name}>
                                                            {months[date.month - 1]}
                                                        </span>
                                                    </label>
                                                </li>
                                            ))}
                                    </ul>
                                </li>
                            );
                        })}
                    </ul>
                </li>
            </ul>
        </nav>
    );
}
