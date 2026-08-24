import { useState, useEffect, useMemo, useRef } from 'react';
import style from '../assets/styles/components/TopicSidebar.module.css';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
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

export default function TopicSidebar(props: LeftSidebarProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    // #####  2. STATE  #######
    const foodTagsContainer = props.foodTagsContainer ?? [];
    const component = props.component;

    const filterTagListArray = [...props.onFoodTagSet];
    const handleAddTagToFoodTagsList = props.handleAddTagToFoodTagsList;

    const toggle = props.toggle;
    const setToggle = props.setToggle;

    const tagGroups = props.tagGroups || [];

    const tagList = useMemo(() => {
        return calculateTagQuantities(sortingGroups(tagGroups));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tagGroups, foodTagsContainer]);

    const [openFilterMenu, setOpenFilterMenu] = useState<boolean>(true);

    const [openTagGroup, setOpenTagGroup] = useState<Record<string, boolean>>({});

    // #####  3. API / MUTATIONS  #####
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
            component === 'newTopic' ||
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
            component === 'newTopic' ||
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

    return (
        <>
            <nav
                className={`${style.sidebar}  ${toggle ? style.isActive : ''}`}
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
                            onClick={() => setOpenFilterMenu(!openFilterMenu)}
                            type="button"
                            className={style.dropdown_btn}
                        >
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
                        </button>
                        <ul className={`${style.filter_menu} ${openFilterMenu ? style.show : ''}`}>
                            {(tagList || []).map((groupObj, index) => (
                                <li
                                    key={`${groupObj.id || index}${groupObj.groupName}`}
                                    className={style.menu_item}
                                >
                                    <button
                                        onClick={() => setterOpen(groupObj)}
                                        type="button"
                                        className={style.dropdown_btn}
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
                                                                !handleFilterTagListArray(tagObj)
                                                                    ? style.hide
                                                                    : ''
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                id={`${groupObj.groupName}-${tagObj.foodTag}`}
                                                                className={style.checkbox_input}
                                                                checked={
                                                                    component === 'newTopic'
                                                                        ? handleFilterTagListArray(
                                                                              tagObj
                                                                          )
                                                                        : false
                                                                }
                                                                onChange={() =>
                                                                    handleAddTagToFoodTagsList(
                                                                        tagObj
                                                                    )
                                                                }
                                                            />
                                                            <span
                                                                className={style.checkbox_custom}
                                                            ></span>
                                                            <span>
                                                                {tagObj.label || tagObj.foodTag}
                                                            </span>
                                                            {component === 'foodsComponent' && (
                                                                <b className={style.tagQuantity}>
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
                            ))}
                        </ul>
                    </li>
                </ul>
            </nav>
        </>
    );
}
