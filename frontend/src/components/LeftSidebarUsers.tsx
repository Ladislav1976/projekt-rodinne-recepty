import { useEffect, useState } from 'react';

import style from '../assets/styles/components/LeftSidebarUsers.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner, faXmark } from '@fortawesome/free-solid-svg-icons';
import { LeftSidebarUsersProps } from '../types/foodTypes';
import { useInView } from 'react-intersection-observer';

export default function LeftSidebarUsers(props: LeftSidebarUsersProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const { ref: refBottom, inView: inViewBottom } = useInView({
        threshold: 0.1,
        rootMargin: '0px 0px 20px 0px',
    });
    // #####  2. STATE  #######

    const toggle = props.toggle;
    const setToggle = props.setToggle;
    const searchParams = props.searchParams;
    const updateSearch = props.updateSearch;
    const isSearchingUser = props.isSearchingUser;
    const userSearch = props.userSearch ?? '';
    const setUserSearch = props.setUserSearch;

    const [showSpinner, setShowSpinner] = useState<boolean>(false);
    const [openUsersMenu, setOpenUsersMenu] = useState<boolean>(false);

    // #####  3. API / MUTATIONS  #####

    const { data: users, fetchNextPage, hasNextPage, isFetchingNextPage } = props.itemsQf ?? {};

    // #####  5. USE_EFFECTS  #####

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

    const isUserChecked = (userID: number) => {
        const paramValue = `${userID}`;
        const activeUsers = searchParams.user ? (searchParams.user as string).split(',') : [];
        return activeUsers.includes(paramValue);
    };

    return (
        <>
            <nav
                className={`${style.sidebar} ${toggle ? style.isActive : ''}`}
                onClick={(e) => {
                    if (toggle && e.target === e.currentTarget) {
                        setToggle(!toggle);
                        setOpenUsersMenu(false);
                    }
                }}
            >
                <button
                    className={style.cancelButton}
                    onClick={() => {
                        if (toggle) {
                            setToggle(!toggle);
                            setOpenUsersMenu(false);
                        }
                    }}
                    type="button"
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>
                <ul className={style.main_menu}>
                    <li className={style.menu_item}>
                        <button
                            onClick={() => setOpenUsersMenu(!openUsersMenu)}
                            type="button"
                            className={`${style.dropdown_btn} ${style.canHover}`}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="20px"
                                viewBox="0 0 448 512"
                                width="24px"
                                fill="#1f1f1f"
                            >
                                <path d="M144 128a80 80 0 1 1 160 0 80 80 0 1 1 -160 0zm208 0a128 128 0 1 0 -256 0 128 128 0 1 0 256 0zM48 480c0-70.7 57.3-128 128-128l96 0c70.7 0 128 57.3 128 128l0 8c0 13.3 10.7 24 24 24s24-10.7 24-24l0-8c0-97.2-78.8-176-176-176l-96 0C78.8 304 0 382.8 0 480l0 8c0 13.3 10.7 24 24 24s24-10.7 24-24l0-8z" />
                            </svg>

                            <span>{'Užívatelia'}</span>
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
                        <ul className={`${style.filter_menu} ${openUsersMenu ? style.show : ''}`}>
                            <li key={'Užívatelia'} className={style.menu_item}>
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
                                                                                        e.target
                                                                                            .checked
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
                                                                (userObj) =>
                                                                    !isUserChecked(userObj.id)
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
                                                                                        e.target
                                                                                            .checked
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
                            </li>
                        </ul>
                    </li>
                </ul>
            </nav>
        </>
    );
}
