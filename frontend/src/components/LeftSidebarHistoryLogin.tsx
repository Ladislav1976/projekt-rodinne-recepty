import { useEffect, useState } from 'react';
import style from '../assets/styles/components/LeftSidebarHistoryLogin.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner, faXmark } from '@fortawesome/free-solid-svg-icons';
import { LeftSidebarHistoryLoginProps } from '../types/foodTypes';
import { useInView } from 'react-intersection-observer';

export default function LeftSidebarHistoryLogin({
    loginHisQf,
    usersInclSuperuserQf,
    searchParams,
    updateSearch,
    toggle,
    setToggle,
    isSearchingUser,
    userSearch,
    setUserSearch,
}: LeftSidebarHistoryLoginProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const { ref: refBottom, inView: inViewBottom } = useInView({
        threshold: 0.1,
        rootMargin: '0px 0px 20px 0px',
    });
    // #####  2. STATE  #######

    const [openYears, setOpenYears] = useState<Record<number, boolean>>({});
    const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
    const [openPeriodMenu, setOpenPeriodMenu] = useState<boolean>(false);
    const [openUsersMenu, setOpenUsersMenu] = useState<boolean>(false);
    const [openActivityMenu, setOpenActivityMenu] = useState<boolean>(false);
    const [openIsSuccessMenu, setOpenIsSuccessMenu] = useState<boolean>(false);
    const [showSpinner, setShowSpinner] = useState<boolean>(false);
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
    // #####  3. API / MUTATIONS  #####

    const {
        data: users,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = usersInclSuperuserQf ?? {};

    // #####  4. USE_EFFECTS  #####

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

    useEffect(() => {
        setShowSpinner(false);
    }, []);

    useEffect(() => {
        if (isSearchingUser) {
            setShowSpinner(true);
        }
        if (!isSearchingUser && showSpinner) {
            const timer = setTimeout(() => {
                setShowSpinner(false);
            }, 1000);
            return () => {
                if (timer) clearTimeout(timer);
            };
        }
    }, [isSearchingUser, showSpinner]);

    useEffect(() => {
        if (inViewBottom && hasNextPage && fetchNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [inViewBottom, fetchNextPage, hasNextPage, isFetchingNextPage]);

    // #####  5. EVENT HANDLERS  #####

    function capitalize(str: string) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    function handleWeekChange(year: number, week: number, isChecked: boolean) {
        const paramValue = `${year}-${week}`;
        let activeWeeks = searchParams.weeks ? (searchParams.weeks as string).split(',') : [];

        if (isChecked) {
            if (!activeWeeks.includes(paramValue)) activeWeeks.push(paramValue);
        } else {
            activeWeeks = activeWeeks.filter((w) => w !== paramValue);
        }

        updateSearch('.', {
            weeks: activeWeeks.length > 0 ? activeWeeks.join(',') : undefined,
            page: 1,
        });
    }

    function handleUserChange(userID: number, isChecked: boolean) {
        let activeUsers = searchParams.user ? (searchParams.user as string).split(',') : [];
        const userIdStr = String(userID);
        if (isChecked) {
            if (!activeUsers.includes(userIdStr)) {
                activeUsers.push(userIdStr);
            }
        } else {
            activeUsers = activeUsers.filter((w) => w !== userIdStr);
        }

        updateSearch('.', {
            user: activeUsers.length > 0 ? activeUsers.join(',') : undefined,
            page: 1,
        });
    }

    function handleActivityChange(activity: string, isChecked: boolean) {
        let activeActivities = searchParams.action
            ? (searchParams.action as string).split(',')
            : [];
        const userIdStr = String(activity);
        if (isChecked) {
            if (!activeActivities.includes(userIdStr)) {
                activeActivities.push(userIdStr);
            }
        } else {
            activeActivities = activeActivities.filter((w) => w !== userIdStr);
        }

        updateSearch('.', {
            action: activeActivities.length > 0 ? activeActivities.join(',') : undefined,
            page: 1,
        });
    }

    function handleStatusChange(status: boolean, isChecked: boolean) {
        let activeStatuses = searchParams.is_successful
            ? (searchParams.is_successful as string).split(',')
            : [];
        const statusStr = String(status);
        if (isChecked) {
            if (!activeStatuses.includes(statusStr)) {
                activeStatuses.push(statusStr);
            }
        } else {
            activeStatuses = activeStatuses.filter((w) => w !== statusStr);
        }

        updateSearch('.', {
            is_successful: activeStatuses.length > 0 ? activeStatuses.join(',') : undefined,
            page: 1,
        });
    }

    const isWeekChecked = (year: number, week: number) => {
        const paramValue = `${year}-${week}`;
        const activeWeeks = searchParams.weeks ? (searchParams.weeks as string).split(',') : [];
        return activeWeeks.includes(paramValue);
    };
    const isUserChecked = (userID: number) => {
        const paramValue = `${userID}`;
        const activeUsers = searchParams.user ? (searchParams.user as string).split(',') : [];
        return activeUsers.includes(paramValue);
    };
    const isActivityChecked = (activity: string) => {
        const paramValue = `${activity}`;
        const activeActivities = searchParams.action
            ? (searchParams.action as string).split(',')
            : [];
        return activeActivities.includes(paramValue);
    };

    const isStatusChecked = (status: boolean) => {
        const paramValue = `${status}`;
        const activeStatuses = searchParams.is_successful
            ? (searchParams.is_successful as string).split(',')
            : [];
        return activeStatuses.includes(paramValue);
    };
    const toggleYear = (year: number) => {
        const isClosing = !!openYears[year];

        setOpenYears((prev) => ({
            ...prev,
            [year]: !prev[year],
        }));

        if (isClosing) {
            setOpenMonths((prev) => {
                const newOpenMonths = { ...prev };

                Object.keys(newOpenMonths).forEach((key) => {
                    if (key.startsWith(`${year}-`)) {
                        delete newOpenMonths[key];
                    }
                });
                return newOpenMonths;
            });
        }
    };

    const toggleMonth = (year: number, month: number) => {
        const key = `${year}-${month}`;
        setOpenMonths((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    return (
        <>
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
                            onClick={() => setOpenPeriodMenu(!openPeriodMenu)}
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
                                className={`${style.arrow_icon} ${openPeriodMenu ? style.rotated : ''}`}
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                            >
                                <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                            </svg>
                        </button>

                        <ul className={`${style.years_menu} ${openPeriodMenu ? style.show : ''}`}>
                            {(loginHisQf?.available_dates || []).map((yearObj) => (
                                <li key={yearObj.year} className={style.menu_item}>
                                    <button
                                        onClick={() => toggleYear(yearObj.year)}
                                        className={style.dropdown_btn}
                                        type="button"
                                    >
                                        <span>{yearObj.year}</span>
                                    </button>

                                    <ul
                                        className={`${style.sub_menu} ${openYears[yearObj.year] ? style.show : ''}`}
                                    >
                                        {yearObj.months.map((monthObj) => {
                                            const isMonthOpened =
                                                !!openMonths[`${yearObj.year}-${monthObj.month}`];
                                            return (
                                                <li key={`${yearObj.year}-${monthObj.month}`}>
                                                    <button
                                                        onClick={() =>
                                                            toggleMonth(
                                                                yearObj.year,
                                                                monthObj.month
                                                            )
                                                        }
                                                        type="button"
                                                        className={`${style.dropdown_btn} ${style.months_btn}`}
                                                    >
                                                        {months[monthObj.month - 1]}
                                                    </button>

                                                    <ul
                                                        className={`${style.weeks_list} ${isMonthOpened ? style.show : ''}`}
                                                    >
                                                        {monthObj.weeks.map((weekNum) => (
                                                            <li
                                                                key={`${yearObj.year}-${monthObj.month}-${weekNum}`}
                                                            >
                                                                <label
                                                                    htmlFor={`${yearObj.year}-${monthObj.month}-${weekNum}`}
                                                                    className={style.checkbox_label}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        id={`${yearObj.year}-${monthObj.month}-${weekNum}`}
                                                                        className={
                                                                            style.checkbox_input
                                                                        }
                                                                        checked={isWeekChecked(
                                                                            yearObj.year,
                                                                            weekNum
                                                                        )}
                                                                        onChange={(e) =>
                                                                            handleWeekChange(
                                                                                yearObj.year,
                                                                                weekNum,
                                                                                e.target.checked
                                                                            )
                                                                        }
                                                                    />
                                                                    <span
                                                                        className={
                                                                            style.checkbox_custom
                                                                        }
                                                                    ></span>
                                                                    <span>Týždeň {weekNum}</span>
                                                                </label>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    </li>
                    <li className={style.menu_item}>
                        <button
                            onClick={() => setOpenUsersMenu(!openUsersMenu)}
                            className={style.dropdown_btn}
                            type="button"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                                fill="#1f1f1f"
                            >
                                <path d="M440-120v-240h80v80h320v80H520v80h-80Zm-320-80v-80h240v80H120Zm160-160v-80H120v-80h160v-80h80v240h-80Zm160-80v-80h400v80H440Zm160-160v-240h80v80h160v80H680v80h-80Zm-480-80v-80h400v80H120Z" />
                            </svg>
                            <span>Užívatelia</span>
                            <svg
                                className={`${style.arrow_icon} ${openUsersMenu ? style.rotated : ''}`}
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                            >
                                <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                            </svg>
                        </button>

                        <ul className={`${style.users_menu} ${openUsersMenu ? style.show : ''}`}>
                            <div className={style.search_box}>
                                <label htmlFor="input" className={style.input_label}>
                                    <input
                                        type="text"
                                        placeholder="Hľadať používateľa..."
                                        className={style.text_input}
                                        value={userSearch}
                                        onChange={(e) => setUserSearch?.(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '0.5rem',
                                            borderRadius: '4px',
                                        }}
                                    />
                                </label>
                            </div>
                            <ul
                                className={`${style.sub_menu} ${style.users} ${openUsersMenu ? style.show : ''}`}
                            >
                                {showSpinner ? (
                                    <div className={style.spinnerContainer}>
                                        <FontAwesomeIcon
                                            className={style.loadingIcon}
                                            icon={faSpinner}
                                            spin
                                        ></FontAwesomeIcon>
                                    </div>
                                ) : !users?.pages ? (
                                    <div className={style.spinnerContainer}>Žiadne data</div>
                                ) : (
                                    <>
                                        <li className={style.menu_item}>
                                            <ul
                                                className={`${style.sub_menu} ${style.isUserChecked}`}
                                            >
                                                {users.pages.flatMap((page) =>
                                                    page.results
                                                        .filter((userObj) =>
                                                            isUserChecked(userObj.id)
                                                        )
                                                        .map((userObj: any) => {
                                                            return (
                                                                <li
                                                                    className={style.menu_item}
                                                                    key={`Užívatelia-${userObj.id}`}
                                                                >
                                                                    <label
                                                                        htmlFor={`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                        className={`${style.checkbox_label} ${style.canHover}`}
                                                                    >
                                                                        <input
                                                                            type="checkbox"
                                                                            id={`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                            className={
                                                                                style.checkbox_input
                                                                            }
                                                                            checked={isUserChecked(
                                                                                userObj.id
                                                                            )}
                                                                            onChange={(e) =>
                                                                                handleUserChange(
                                                                                    userObj.id,
                                                                                    e.target.checked
                                                                                )
                                                                            }
                                                                        />
                                                                        <span
                                                                            className={
                                                                                style.checkbox_custom
                                                                            }
                                                                        ></span>
                                                                        <span>
                                                                            {`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                        </span>
                                                                    </label>
                                                                </li>
                                                            );
                                                        })
                                                )}
                                            </ul>
                                        </li>
                                        <li className={style.menu_item}>
                                            <ul
                                                className={`${style.sub_menu} ${style.isNotUserChecked}`}
                                            >
                                                {users.pages.flatMap((page) =>
                                                    page.results
                                                        .filter(
                                                            (userObj) => !isUserChecked(userObj.id)
                                                        )

                                                        .map((userObj: any) => {
                                                            return (
                                                                <li
                                                                    className={style.menu_item}
                                                                    key={`Užívatelia-${userObj.id}`}
                                                                >
                                                                    <label
                                                                        htmlFor={`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                        className={`${style.checkbox_label} ${style.canHover}`}
                                                                    >
                                                                        <input
                                                                            type="checkbox"
                                                                            id={`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                            className={
                                                                                style.checkbox_input
                                                                            }
                                                                            checked={isUserChecked(
                                                                                userObj
                                                                            )}
                                                                            onChange={(e) =>
                                                                                handleUserChange(
                                                                                    userObj.id,
                                                                                    e.target.checked
                                                                                )
                                                                            }
                                                                        />
                                                                        <span
                                                                            className={
                                                                                style.checkbox_custom
                                                                            }
                                                                        ></span>
                                                                        <span>
                                                                            {`${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`}
                                                                        </span>
                                                                    </label>
                                                                </li>
                                                            );
                                                        })
                                                )}
                                                <div
                                                    className={style.refBottom}
                                                    ref={refBottom}
                                                    key="refBottom"
                                                />
                                            </ul>
                                        </li>
                                    </>
                                )}{' '}
                            </ul>
                            {/* {(filteredUsers || []).map((user) => {
                                return (
                                    <li key={user.email} className={style.menu_item}>
                                        <label
                                            htmlFor={user.email}
                                            className={`${style.checkbox_label} ${user.is_superuser ? style.is_superuser : ''}`}
                                        >
                                            <input
                                                type="checkbox"
                                                id={user.email}
                                                className={style.checkbox_input}
                                                checked={isUserChecked(user.id)}
                                                onChange={(e) =>
                                                    handleUserChange(user.id, e.target.checked)
                                                }
                                            />
                                            <span className={style.checkbox_custom}></span>
                                            <span className={style.user_name}>
                                                {`${user.first_name} ${user.last_name}`}
                                            </span>
                                        </label>
                                    </li>
                                );
                            })} */}
                        </ul>
                    </li>
                    <li className={style.menu_item}>
                        <button
                            onClick={() => setOpenActivityMenu(!openActivityMenu)}
                            className={style.dropdown_btn}
                            type="button"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                                fill="#1f1f1f"
                            >
                                <path d="M440-120v-240h80v80h320v80H520v80h-80Zm-320-80v-80h240v80H120Zm160-160v-80H120v-80h160v-80h80v240h-80Zm160-80v-80h400v80H440Zm160-160v-240h80v80h160v80H680v80h-80Zm-480-80v-80h400v80H120Z" />
                            </svg>
                            <span>Udalosti</span>
                            <svg
                                className={`${style.arrow_icon} ${openActivityMenu ? style.rotated : ''}`}
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                            >
                                <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                            </svg>
                        </button>

                        <ul
                            className={`${style.activity_menu} ${openActivityMenu ? style.show : ''}`}
                        >
                            {users?.pages.map((s) =>
                                s.activities.map((activity: any) => {
                                    return (
                                        <li key={activity.value} className={style.menu_item}>
                                            <label
                                                htmlFor={activity.value}
                                                className={style.checkbox_label}
                                            >
                                                <input
                                                    type="checkbox"
                                                    id={activity.value}
                                                    className={style.checkbox_input}
                                                    checked={isActivityChecked(activity.value)}
                                                    onChange={(e) =>
                                                        handleActivityChange(
                                                            activity.value,
                                                            e.target.checked
                                                        )
                                                    }
                                                />
                                                <span className={style.checkbox_custom}></span>
                                                <span className={style.activity}>
                                                    {activity?.value}
                                                </span>
                                            </label>
                                        </li>
                                    );
                                })
                            )}
                        </ul>
                    </li>
                    <li className={style.menu_item}>
                        <button
                            onClick={() => setOpenIsSuccessMenu(!openIsSuccessMenu)}
                            className={style.dropdown_btn}
                            type="button"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                                fill="#1f1f1f"
                            >
                                <path d="M440-120v-240h80v80h320v80H520v80h-80Zm-320-80v-80h240v80H120Zm160-160v-80H120v-80h160v-80h80v240h-80Zm160-80v-80h400v80H440Zm160-160v-240h80v80h160v80H680v80h-80Zm-480-80v-80h400v80H120Z" />
                            </svg>
                            <span>Status</span>
                            <svg
                                className={`${style.arrow_icon} ${openIsSuccessMenu ? style.rotated : ''}`}
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                            >
                                <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                            </svg>
                        </button>

                        <ul
                            className={`${style.status_menu} ${openIsSuccessMenu ? style.show : ''}`}
                        >
                            {[true, false].map((status) => {
                                return (
                                    <li key={`${status}`} className={style.menu_item}>
                                        <label
                                            htmlFor={`${status}`}
                                            className={style.checkbox_label}
                                        >
                                            <input
                                                type="checkbox"
                                                id={`${status}`}
                                                className={style.checkbox_input}
                                                checked={isStatusChecked(status)}
                                                onChange={(e) =>
                                                    handleStatusChange(status, e.target.checked)
                                                }
                                            />
                                            <span className={style.checkbox_custom}></span>
                                            <span className={style.activity}>
                                                {status ? 'COMPLETED' : 'FAILED'}
                                            </span>
                                        </label>
                                    </li>
                                );
                            })}
                        </ul>
                    </li>
                </ul>
            </nav>
        </>
    );
}
