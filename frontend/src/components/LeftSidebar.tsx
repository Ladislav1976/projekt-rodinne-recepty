import { useState, useEffect, useMemo, useRef } from 'react';
import style from '../assets/styles/components/LeftSidebar.module.css';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowDownAZ,
    faArrowDownShortWide,
    faArrowDownWideShort,
    faArrowDownZA,
    faSpinner,
    faXmark,
} from '@fortawesome/free-solid-svg-icons';

import {
    IFoodTags,
    IFoodTagsContainer,
    ITagGroup,
    IUserDetails,
    IFoodTagWithQuantity,
    ITagGroupWithQuantity,
    IOrderingGroups,
    LeftSidebarProps,
    IOrderingTags,
} from '../types/foodTypes';
import { useAppStore } from '../zustand/useAppStore';
import { useInView } from 'react-intersection-observer';

const ORDERING_OPTIONS: IOrderingGroups = {
    groupName: 'ZORADIŤ PODĽA',
    tags: [
        {
            foodTag: 'date',
            label: 'Od najstarších',
            icon: <FontAwesomeIcon icon={faArrowDownWideShort} className={style.icon} />,
        },
        {
            foodTag: '-date',
            label: 'Od najnovších',
            icon: <FontAwesomeIcon icon={faArrowDownShortWide} className={style.icon} />,
        },
        {
            foodTag: 'name',
            label: 'Od A po Z',
            icon: <FontAwesomeIcon icon={faArrowDownAZ} className={style.icon} />,
        },
        {
            foodTag: '-name',
            label: 'Od Z po A',
            icon: <FontAwesomeIcon icon={faArrowDownZA} className={style.icon} />,
        },
    ],
};

export default function LeftSidebar(props: LeftSidebarProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    const { ordering } = useAppStore.getState();
    const { ref: refBottom, inView: inViewBottom } = useInView({
        threshold: 0.1,
        rootMargin: '0px 0px 20px 0px',
    });

    // #####  2. STATE  #######

    const [showSpinner, setShowSpinner] = useState<boolean>(false);
    const foodTagsContainer = props.foodTagsContainer ?? [];
    const component = props.component;

    const filterTagListArray = [...props.onFoodTagSet];
    const handleAddTagToFoodTagsList = props.handleAddTagToFoodTagsList;

    const userSearch = props.userSearch ?? '';
    const setUserSearch = props.setUserSearch;
    const toggle = props.toggle;
    const setToggle = props.setToggle;
    const isSearchingUser = props.isSearchingUser;

    const tagGroups = props.tagGroups || [];

    const tagList = useMemo(() => {
        return calculateTagQuantities(sortingGroups(tagGroups));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tagGroups, foodTagsContainer]);

    const [openFilterMenu, setOpenFilterMenu] = useState<boolean>(true);
    const [openUsersMenu, setOpenUsersMenu] = useState<boolean>(false);
    const [openOrderingMenu, setOpenOrderingMenu] = useState<boolean>(false);
    const [openTagGroup, setOpenTagGroup] = useState<Record<string, boolean>>({});

    // let usersOptions = {
    //     groupName: 'UŽÍVATELIA',
    //     tags: flatUsers
    //         ? flatUsers
    //               //   .filter((user: IUserDetails) => {
    //               //       const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
    //               //       return fullName.includes(userSearch.toLowerCase());
    //               //   })
    //               .map((u: IUserDetails) => {
    //                   return {
    //                       ...u,
    //                       foodTag: `${capitalize(u.first_name)} ${capitalize(u.last_name)}`,
    //                   };
    //               })
    //         : [],
    // };
    // let userIsChecked: IUserDetails[] = [];
    // let userIsNotChecked: IUserDetails[] = [];
    // users?.pages.flatMap((page) =>
    //     page.results.map((user) => {
    //         if (isUserChecked(user)) {
    //             userIsChecked.push(user);
    //         } else {
    //             userIsNotChecked.push(user);
    //         }
    //     })
    // );

    // console.log('userIsChecked', userIsChecked);
    // console.log('userIsNotChecked', userIsNotChecked);
    // let usersOptions = {
    //     groupName: 'Užívatelia',
    //     tags: users?.pages
    //         ? users.pages.flatMap((page, pageIndex) => {
    //               //   console.log('page.results', page.results);
    //               return page.results
    //                   .filter((user: IUserDetails) => {
    //                       const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
    //                       return fullName.includes(userSearch.toLowerCase());
    //                   })
    //                   .map((u: IUserDetails) => {
    //                       return {
    //                           ...u,
    //                           foodTag: `${capitalize(u.first_name)} ${capitalize(u.last_name)}`,
    //                       };
    //                   });
    //           })
    //         : [],
    // };

    // #####  3. API / MUTATIONS  #####

    const { data: users, fetchNextPage, hasNextPage, isFetchingNextPage } = props.users ?? {};
    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (inViewBottom && hasNextPage && fetchNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [inViewBottom, fetchNextPage, hasNextPage, isFetchingNextPage]);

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

    const isInitialized = useRef(false);
    useEffect(() => {
        if (
            component !== 'foodsComponent' &&
            component !== 'newTopic' &&
            !isInitialized.current &&
            tagList &&
            tagList.length > 0
        ) {
            const nextState: Record<string, boolean> = {};
            tagList.forEach((groupObj) => {
                nextState[groupObj.groupName] = setterOpenTagList(groupObj);
            });
            setOpenTagGroup(nextState);
            isInitialized.current = true;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tagList, component]);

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

    // #####  5. EVENT HANDLERS  #####

    function capitalize(str: string) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    function sortingGroups(array: ITagGroup[]): ITagGroup[] {
        const sortedArray = array
            ? [...array].sort((a, b) => a.groupName.localeCompare(b.groupName))
            : [];
        const finalArray = sortedArray.map((tag) => {
            return { ...tag, tags: sortingTags(tag?.tags) };
        });

        return finalArray;
    }

    function sortingTags(array: IFoodTags[]): IFoodTags[] {
        return array ? [...array].sort((a, b) => a.foodTag.localeCompare(b.foodTag)) : [];
    }

    function calculateTagQuantities(groups: ITagGroup[]): ITagGroupWithQuantity[] | ITagGroup[] {
        let newList: ITagGroupWithQuantity[] = groups.map((group) => ({
            ...group,
            quantity: 0,
            tags: group.tags.map((tag) => ({
                ...tag,
                quantity: 0,
            })),
        }));
        if (!foodTagsContainer) return newList;
        foodTagsContainer.forEach((a: IFoodTagsContainer) => {
            newList.forEach((i: any) => {
                if (i.tags == null) {
                    if (i.groupName === a.tag_name) {
                        i.quantity = a.tag_num;
                    }
                }
                if (i.tags != null) {
                    if (i.foodTag === a.tag_name) {
                        i.quantity = a.tag_num;
                    }
                    for (let e of i.tags) {
                        if (e.foodTag === a.tag_name) {
                            e.quantity = a.tag_num;
                        }
                    }
                }
            });
        });
        return newList;
    }

    const toggleTagGroup = (tagGroup: string, keepOpen: boolean) => {
        const key = tagGroup;

        if (!keepOpen) {
            setOpenTagGroup((prev) => ({
                ...prev,
                [key]: !prev[key],
            }));
        } else {
            setOpenTagGroup((prev) => ({
                ...prev,
                [key]: true,
            }));
        }
    };
    function setterOpen(tag: ITagGroupWithQuantity | IOrderingGroups) {
        if (
            component === 'editComponent' ||
            component === 'foodsComponent' ||
            component === 'speakEasy' ||
            component === 'newComponent'
        ) {
            if (!setterOpenTagList(tag)) {
                toggleTagGroup(tag.groupName, false);
            } else {
                toggleTagGroup(tag.groupName, true);
            }
        }
    }

    function setterOpenTagList(array: ITagGroupWithQuantity | IOrderingGroups): boolean {
        if (!filterTagListArray || !array.tags) return false;

        if (
            component === 'editComponent' ||
            component === 'viewComponent' ||
            component === 'newComponent' ||
            component === 'speakEasy' ||
            component === 'foodsComponent'
        ) {
            return filterTagListArray.some((filterItem: any) => {
                return array.tags.some((tagItem: any) => {
                    const tagMatch =
                        filterItem?.foodTag?.toLowerCase() === tagItem?.foodTag?.toLowerCase();

                    const emailMatch =
                        filterItem?.email &&
                        tagItem?.foodTag &&
                        filterItem.email.toLowerCase() === tagItem.foodTag.toLowerCase();

                    return tagMatch || emailMatch;
                });
            });
        }

        return false;
    }
    function sumQt(array: ITagGroupWithQuantity): number {
        let total = 0;
        if (array.tags) {
            (array?.tags || []).forEach((res) => (total += Number(res.quantity || 0)));
        }

        return total;
    }
    const isOrderingChecked = (foodTag: string) => {
        return ordering.toLowerCase() === foodTag.toLowerCase();
    };
    const isUserChecked = (tag: IUserDetails) => {
        if (!tag || !filterTagListArray) return false;

        return filterTagListArray.some((item: any) => {
            const tagMatch = item?.id === tag?.id;

            return tagMatch;
        });
    };

    function handleFilterTagListArray(
        tag: IFoodTagWithQuantity | IUserDetails | IFoodTags | IOrderingTags | any
    ) {
        if (!tag || !filterTagListArray) return false;

        return filterTagListArray.some((item: any) => {
            const tagMatch =
                Boolean(item?.foodTag && tag?.foodTag && 'id' in item && 'id' in tag) &&
                item?.foodTag?.toLowerCase() === tag?.foodTag?.toLowerCase() &&
                item?.id === tag?.id;
            const emailMatch =
                Boolean(item?.email && tag?.email) &&
                item?.email === tag?.email &&
                item?.id === tag?.id;
            const orderTagMatch =
                Boolean(item?.foodTag && tag?.foodTag) &&
                item?.foodTag?.toLowerCase() === tag?.foodTag?.toLowerCase();

            return tagMatch || emailMatch || orderTagMatch;
        });
    }

    const getDynamicLabel = () => {
        const activeOption = ORDERING_OPTIONS.tags.find((child: any) => child.foodTag === ordering);
        if (activeOption && 'label' in activeOption) {
            return activeOption.label;
        }
    };
    const getDynamicSVG = () => {
        const activeOption = ORDERING_OPTIONS.tags.find((child: any) => child.foodTag === ordering);
        if (activeOption && 'label' in activeOption) {
            return activeOption.icon;
        }
    };

    return (
        <>
            <nav
                className={`${style.sidebar}  ${toggle ? style.isActive : ''}`}
                onClick={(e) => {
                    if (toggle && e.target === e.currentTarget) {
                        setToggle(!toggle);
                        setOpenUsersMenu(false);
                        setOpenOrderingMenu(false);
                    }
                }}
            >
                <button
                    className={style.cancelButton}
                    onClick={() => {
                        if (toggle) {
                            setToggle(!toggle);
                            setOpenUsersMenu(false);
                            setOpenOrderingMenu(false);
                        }
                    }}
                    type="button"
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>
                <ul className={style.main_menu}>
                    {component === 'foodsComponent' && (
                        <>
                            <li className={style.menu_item}>
                                <button
                                    onClick={() => setOpenOrderingMenu(!openOrderingMenu)}
                                    type="button"
                                    className={`${style.dropdown_btn} ${style.ordering} ${style.canHover}`}
                                >
                                    {getDynamicSVG()}

                                    <span>{getDynamicLabel()}</span>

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
                                <ul
                                    className={`${style.filter_menu} ${openOrderingMenu ? style.show : ''}`}
                                >
                                    <li
                                        key={ORDERING_OPTIONS.groupName}
                                        className={style.menu_item}
                                    >
                                        <ul
                                            className={`${style.sub_menu} ${openOrderingMenu ? style.show : ''}`}
                                        >
                                            {' '}
                                            {(ORDERING_OPTIONS.tags || []).map(
                                                (tagObj: any, index2: number) => {
                                                    return (
                                                        <li
                                                            className={style.menu_item}
                                                            key={`${ORDERING_OPTIONS.groupName}-${tagObj.foodTag}`}
                                                        >
                                                            <label
                                                                htmlFor={`${ORDERING_OPTIONS.groupName}-${tagObj.foodTag}`}
                                                                className={`${style.checkbox_label} ${style.canHover}`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    id={`${ORDERING_OPTIONS.groupName}-${tagObj.foodTag}`}
                                                                    className={style.checkbox_input}
                                                                    checked={isOrderingChecked(
                                                                        tagObj.foodTag
                                                                    )}
                                                                    onChange={() => {
                                                                        if (props.orderingHandler) {
                                                                            props.orderingHandler({
                                                                                target: {
                                                                                    value: tagObj.foodTag,
                                                                                },
                                                                            } as React.ChangeEvent<HTMLInputElement>);
                                                                        }
                                                                        setOpenOrderingMenu(
                                                                            !openOrderingMenu
                                                                        );
                                                                    }}
                                                                />
                                                                <span
                                                                    className={
                                                                        style.checkbox_custom
                                                                    }
                                                                ></span>
                                                                <span>
                                                                    {tagObj.label || tagObj.foodTag}
                                                                </span>
                                                            </label>
                                                        </li>
                                                    );
                                                }
                                            )}
                                        </ul>
                                    </li>
                                </ul>
                            </li>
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
                                <ul
                                    className={`${style.filter_menu} ${openUsersMenu ? style.show : ''}`}
                                >
                                    <li key={'Užívatelia'} className={style.menu_item}>
                                        <div className={style.search_box}>
                                            <label htmlFor="input" className={style.input_label}>
                                                <input
                                                    type="text"
                                                    placeholder="Hľadať používateľa..."
                                                    className={style.text_input}
                                                    value={userSearch}
                                                    onChange={(e) =>
                                                        setUserSearch?.(e.target.value)
                                                    }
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
                                                <div className={style.spinnerContainer}>
                                                    Žiadne data
                                                </div>
                                            ) : (
                                                <>
                                                    <li className={style.menu_item}>
                                                        <ul
                                                            className={`${style.sub_menu} ${style.isUserChecked}`}
                                                        >
                                                            {users.pages.flatMap((page) =>
                                                                page.results
                                                                    .filter((userObj) =>
                                                                        isUserChecked(userObj)
                                                                    )
                                                                    // usersOptions.tags
                                                                    // .slice()
                                                                    // .sort((a, b) => {
                                                                    //     const aChecked = isUserChecked(a);
                                                                    //     const bChecked = isUserChecked(b);

                                                                    //     if (aChecked === bChecked) return 0;
                                                                    //     return aChecked ? -1 : 1;
                                                                    // })
                                                                    .map((userObj: any) => {
                                                                        return (
                                                                            <li
                                                                                className={
                                                                                    style.menu_item
                                                                                }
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
                                                                                        onChange={() =>
                                                                                            handleAddTagToFoodTagsList(
                                                                                                {
                                                                                                    ...userObj,
                                                                                                    foodTag: `${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`,
                                                                                                }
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
                                                                            !isUserChecked(userObj)
                                                                    )

                                                                    .map((userObj: any) => {
                                                                        return (
                                                                            <li
                                                                                className={
                                                                                    style.menu_item
                                                                                }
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
                                                                                        onChange={() =>
                                                                                            handleAddTagToFoodTagsList(
                                                                                                {
                                                                                                    ...userObj,
                                                                                                    foodTag: `${capitalize(userObj.first_name)} ${capitalize(userObj.last_name)}`,
                                                                                                }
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
                        </>
                    )}
                    <li className={style.menu_item}>
                        <button
                            onClick={() => setOpenFilterMenu(!openFilterMenu)}
                            type="button"
                            className={`${style.dropdown_btn} ${style.canHover}`}
                        >
                            <>
                                {component === 'foodsComponent' || component === 'speakEasy' ? (
                                    <>
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            height="24px"
                                            viewBox="0 -960 960 960"
                                            width="24px"
                                            fill="#1f1f1f"
                                        >
                                            <path d="M440-120v-240h80v80h320v80H520v80h-80Zm-320-80v-80h240v80H120Zm160-160v-80H120v-80h160v-80h80v240h-80Zm160-80v-80h400v80H440Zm160-160v-240h80v80h160v80H680v80h-80Zm-480-80v-80h400v80H120Z" />
                                        </svg>
                                        <span>Filter:</span>
                                    </>
                                ) : (
                                    <>
                                        {component === 'newComponent' ? (
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                height="24px"
                                                viewBox="0 -960 960 960"
                                                width="24px"
                                                fill="#1f1f1f"
                                            >
                                                <path d="M480-160v-80h120l180-240-180-240H160v200H80v-200q0-33 23.5-56.5T160-800h440q19 0 36 8.5t28 23.5l216 288-216 288q-11 15-28 23.5t-36 8.5H480Zm-10-320ZM200-120v-120H80v-80h120v-120h80v120h120v80H280v120h-80Z" />
                                            </svg>
                                        ) : (
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                height="24px"
                                                viewBox="0 -960 960 960"
                                                width="24px"
                                                fill="#1f1f1f"
                                            >
                                                <path d="M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h440q19 0 36 8.5t28 23.5l216 288-216 288q-11 15-28 23.5t-36 8.5H160Zm0-80h440l180-240-180-240H160v480Zm220-240Z" />
                                            </svg>
                                        )}
                                        <span>Druh jedla:</span>
                                    </>
                                )}
                            </>
                        </button>
                        <ul className={`${style.filter_menu} ${openFilterMenu ? style.show : ''}`}>
                            {(tagList || []).map((groupObj, index) => {
                                const isGroupVisible = (groupObj.tags || []).some((tagObj) =>
                                    handleFilterTagListArray(tagObj)
                                );
                                return (
                                    <li
                                        key={`${groupObj.id || index}${groupObj.groupName}`}
                                        className={style.menu_item}
                                    >
                                        <button
                                            onClick={() => setterOpen(groupObj)}
                                            type="button"
                                            className={`${style.dropdown_btn} ${component === 'viewComponent' && !isGroupVisible ? style.hide : ''} ${component !== 'viewComponent' ? style.canHover : ''}`}
                                            style={{}}
                                        >
                                            <span>{capitalize(groupObj.groupName)}</span>

                                            <b>
                                                {component === 'foodsComponent' &&
                                                foodTagsContainer &&
                                                Array.isArray(tagList)
                                                    ? `(${sumQt(groupObj)})`
                                                    : ''}
                                            </b>
                                            <svg
                                                className={`${style.arrow_icon} ${openTagGroup[groupObj.groupName] ? style.rotated : ''}`}
                                                xmlns="http://www.w3.org/2000/svg"
                                                height="24px"
                                                viewBox="0 -960 960 960"
                                                width="24px"
                                            >
                                                <path d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
                                            </svg>
                                        </button>
                                        {/* Zoznam skupin */}
                                        <ul
                                            className={`${style.sub_menu} ${openTagGroup[groupObj.groupName] ? style.show : ''}`}
                                        >
                                            {(groupObj.tags || []).map(
                                                (tagObj: any, index2: number) => {
                                                    return (
                                                        <li
                                                            key={`${groupObj.groupName}-${tagObj.foodTag}-${index2}`}
                                                        >
                                                            <label
                                                                htmlFor={`${groupObj.groupName}-${tagObj.foodTag}`}
                                                                className={`${style.checkbox_label} ${
                                                                    component === 'viewComponent' &&
                                                                    !handleFilterTagListArray(
                                                                        tagObj
                                                                    )
                                                                        ? style.hide
                                                                        : ''
                                                                } ${component !== 'viewComponent' ? style.canHover : ''}`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    id={`${groupObj.groupName}-${tagObj.foodTag}`}
                                                                    className={style.checkbox_input}
                                                                    checked={handleFilterTagListArray(
                                                                        tagObj
                                                                    )}
                                                                    onChange={() =>
                                                                        handleAddTagToFoodTagsList(
                                                                            tagObj
                                                                        )
                                                                    }
                                                                />
                                                                <span
                                                                    className={
                                                                        style.checkbox_custom
                                                                    }
                                                                ></span>
                                                                <span>
                                                                    {tagObj.label || tagObj.foodTag}
                                                                </span>
                                                                {component === 'foodsComponent' && (
                                                                    <b
                                                                        className={
                                                                            style.tagQuantity
                                                                        }
                                                                    >
                                                                        {props.foodTagsContainer &&
                                                                        Array.isArray(tagList)
                                                                            ? `  (${(tagList as any)[index].tags[index2].quantity})`
                                                                            : ''}
                                                                    </b>
                                                                )}
                                                            </label>
                                                        </li>
                                                    );
                                                }
                                            )}
                                        </ul>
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
