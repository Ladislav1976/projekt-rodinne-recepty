import style from '../assets/styles/pages/Foods.module.css';
import { useState, useEffect, useMemo, useRef } from 'react';
import ModalSearch from '../modals/ModalSearch';
import FoodItemList from '../components/FoodItemList';
import TagInput from '../components/TagInput';
import TagInputMobile from '../reports/TagInputMobile';
import MenuToggle from '../components/MenuToggle';
import { useNavigate, useLocation, useSearch } from '@tanstack/react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { faTrashCan } from '@fortawesome/free-regular-svg-icons';
import useAxiosPrivate from '../hooks/useAxiosPrivate';

import { useFoodsListDownload } from '../hooks/queries/useFoodsListDownload';
import LeftSidebar from '../components/LeftSidebar';
import {
    TContainer,
    IFoodFromFoodsQf,
    IFoodTags,
    ITag,
    ITagGroup,
    IUserDetails,
    TAnyTag,
    IContainerParams,
    TContainerParams,
    TFilterTag,
    IUsersExSuperuserPages,
} from '../types/foodTypes';
import { useAppStore } from '../zustand/useAppStore';
import { useAuthStore } from '../zustand/useAuthStore';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useUsersExclSuperuserInfiniteScrolling } from '../hooks/queries/useUsersInfiniteScrolling';
import { useInView } from 'react-intersection-observer';
import useDebounce from '../hooks/useDebounce';

const ROLES: string[] = ['User_edit', 'Editor', 'Admin'];

function Foods() {
    // #####  1. DATA HOOKS   #####

    const axiosPrivate = useAxiosPrivate();
    const location = useLocation();
    const scrollDirectionRef = useRef<'down' | 'up'>('down');

    const { errMsg, setErrMsg, pageSize, ordering, setPage, setPageSize, setOrdering } =
        useAppStore();
    const auth = useAuthStore.getState();

    const navigate = useNavigate();

    // #####  2. STATE  #######
    const component = 'foodsComponent';
    const [foods, setFoods] = useState<IFoodFromFoodsQf[]>([]);

    const [tagGroups, setTagGroups] = useState<ITagGroup[]>([]);
    const [foodTags, setFoodTags] = useState<IFoodTags[]>([]);
    const [toggle, setToggle] = useState<boolean>(false);
    const [loadedImagesCount, setLoadedImagesCount] = useState<number>(0);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [isError, setIsError] = useState<boolean>(false);
    const [isSearchingUser, setIsSearchingUser] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [filterTagSet, setFilterTagSet] = useState<Set<TAnyTag>>(new Set([]));

    const [userSearch, setUserSearch] = useState<string>('');

    const [modalSearchFlag, setModalSearchFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);

    const [isInitialized, setIsInitialized] = useState(false);

    const { ref: refTop, inView: inViewTop } = useInView();
    const { ref: refBottom, inView: inViewBottom } = useInView();

    // #####  3. ROUTING  #####

    function updateSearch(to: string, newParams: any) {
        navigate({
            to: to,
            search: { ...searchParams, ...newParams },
            replace: true,
        });
    }

    const allImagesLoaded = loadedImagesCount >= foods.length;

    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated/foods-layout/recepty',
    });
    const paramsIsDeletedTrue = { is_deleted: true };
    const foodTagsString = searchParams.foodTags;
    const foodTagsPar =
        typeof foodTagsString === 'string' ? foodTagsString.split(',').filter(Boolean) : [];

    const user__id__inString = searchParams.user__id__in;
    const user__id__inPar =
        typeof user__id__inString === 'string' ? user__id__inString.split(',').filter(Boolean) : [];

    const searchPar = searchParams.search;
    const pageSizePar = searchParams.page_size;
    const pagePar = searchParams.page;
    const selectedIdPar = searchParams.selectedId;

    const is_deletedPar = searchParams.is_deleted;

    const params = {
        ...searchParams,

        foodTags:
            typeof searchParams.foodTags === 'string'
                ? searchParams.foodTags.replace(/['"]/g, '')
                : undefined,

        user__id__in:
            typeof searchParams.user__id__in === 'string'
                ? searchParams.user__id__in.replace(/['"]/g, '')
                : undefined,
    };

    const prevFiltersRef = useRef({
        foodTags: foodTagsString,
        user__id__in: user__id__inString,
        search: searchPar,
        is_deleted: is_deletedPar,
    });
    // #####  4. API / MUTATIONS  #####
    const debouncedUserSearch = useDebounce(userSearch, 500);
    const foodsQf = useFoodsListDownload(axiosPrivate, params, auth);
    const usersQf = useUsersExclSuperuserInfiniteScrolling(axiosPrivate, debouncedUserSearch, auth);

    // #####  5. USE_EFFECTS  #####
    const users: IUserDetails[] = useMemo(() => {
        if (!usersQf.data?.pages) return [];
        return usersQf.data.pages.flatMap((page: IUsersExSuperuserPages) => page.results || page);
    }, [usersQf.data]);

    useEffect(() => {
        if (!!foodsQf?.data) {
            searchLoader();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [foodsQf?.isLoading, foodsQf?.data, users, tagGroups]);

    useEffect(() => {
        if (!userSearch) {
            setIsSearchingUser(false);
        }
        if (usersQf.data || !usersQf.isLoading) {
            setIsSearchingUser(false);
        }
        if (userSearch && isSearchingUser === false && (usersQf.isLoading || usersQf.isFetching)) {
            setIsSearchingUser(true);
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userSearch, debouncedUserSearch, usersQf]);

    useEffect(() => {
        setLoadedImagesCount(0);
    }, []);

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    const [containerLoadedPages, setContainerLoadedPages] = useState<number[]>(
        pagePar ? [Number(pagePar)] : [1]
    );

    useEffect(() => {
        setIsInitialized(false);
        if (pagePar) {
            setContainerLoadedPages((prev) =>
                prev.includes(Number(pagePar)) ? prev : [...prev, Number(pagePar)]
            );
        }
    }, [pagePar]);

    useEffect(() => {
        if (!isInitialized) return;
        const currentP: number = pagePar || 1;

        if (
            !selectedIdPar &&
            pagePar &&
            inViewBottom &&
            isMobile &&
            !foodsQf.isFetching &&
            !foodsQf.isLoading &&
            foodsQf?.data?.next &&
            foods.length !== foodsQf?.data?.TotalItems &&
            !containerLoadedPages.includes(currentP + 1)
        ) {
            scrollDirectionRef.current = 'down';
            setContainerLoadedPages((prev) => [...prev, currentP + 1]);
            pageChange(currentP + 1);
        } else if (
            selectedIdPar &&
            pagePar &&
            // !inViewBottom &&
            isMobile &&
            !foodsQf.isFetching &&
            !foodsQf.isLoading &&
            foodsQf?.data?.next &&
            foods.length !== foodsQf?.data?.TotalItems &&
            !containerLoadedPages.includes(currentP + 1)
        ) {
            scrollDirectionRef.current = 'down';
            setContainerLoadedPages((prev) => [...prev, currentP + 1]);
            pageChange(currentP + 1);
        } else if (
            !selectedIdPar &&
            pagePar &&
            inViewTop &&
            isMobile &&
            !foodsQf.isFetching &&
            !foodsQf.isLoading &&
            foodsQf?.data?.previous &&
            currentP > 1 &&
            !containerLoadedPages.includes(currentP - 1)
        ) {
            scrollDirectionRef.current = 'up';
            setContainerLoadedPages((prev) => [...prev, currentP - 1]);
            pageChange(currentP - 1);
        } else if (
            selectedIdPar &&
            pagePar &&
            isMobile &&
            !foodsQf.isFetching &&
            !foodsQf.isLoading &&
            foodsQf?.data?.previous &&
            currentP > 1 &&
            !containerLoadedPages.includes(currentP - 1)
        ) {
            scrollDirectionRef.current = 'up';
            setContainerLoadedPages((prev) => [...prev, currentP - 1]);
            pageChange(currentP - 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        inViewTop,
        inViewBottom,
        isMobile,
        foodsQf.isFetching,
        foodsQf.isLoading,
        foodsQf.data?.previous,
        foodsQf.data?.next,
        pagePar,
        containerLoadedPages,
    ]);

    useEffect(() => {
        if (!!foodsQf.data) {
            const data = foodsQf.data;
            const results = data.results || [];

            setTagGroups(data.tagGroupQf || []);
            setFoodTags(data.tagsQf || []);

            const transformedFoods = (results || []).filter(Boolean);
            const filtersChanged =
                prevFiltersRef.current.foodTags !== foodTagsString ||
                prevFiltersRef.current.user__id__in !== user__id__inString ||
                prevFiltersRef.current.search !== searchPar ||
                prevFiltersRef.current.is_deleted !== is_deletedPar;

            if (filtersChanged) {
                prevFiltersRef.current = {
                    foodTags: foodTagsString,
                    user__id__in: user__id__inString,
                    search: searchPar,
                    is_deleted: is_deletedPar,
                };
                setFoods(transformedFoods);
                // Resetujeme aj načítané stránky na aktuálnu stránku
                setContainerLoadedPages(pagePar ? [Number(pagePar)] : [1]);
            } else if (isMobile && pagePar && pagePar > 0) {
                setFoods((prev: IFoodFromFoodsQf[] | null) => {
                    const currentPrev = prev || [];
                    const existingIds = new Set(currentPrev.map((f: IFoodFromFoodsQf) => f.id));
                    const uniqueNew = transformedFoods.filter(
                        (f: IFoodFromFoodsQf) => !existingIds.has(f.id)
                    );
                    if (scrollDirectionRef.current === 'up') {
                        return [...uniqueNew, ...currentPrev];
                    } else {
                        return [...currentPrev, ...uniqueNew];
                    }
                });
            } else {
                setFoods(transformedFoods);
            }
            setIsInitialized(true);
        }
    }, [
        foodsQf.data,
        foodsQf.isSuccess,
        isMobile,
        pagePar,
        foodTagsString,
        user__id__inString,
        searchPar,
        is_deletedPar,
    ]);

    useEffect(() => {
        if (isMobile && selectedIdPar && allImagesLoaded) {
            const timer = setTimeout(() => {
                const element = document.getElementById(selectedIdPar);

                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 100);

            return () => clearTimeout(timer);
        }
    }, [selectedIdPar, allImagesLoaded, isMobile]);

    useEffect(() => {
        if (!user__id__inString) {
            setUserSearch('');
        }
    }, [user__id__inString]);
    // #####  6. EVENT HANDLERS  #####

    function orderingHandler(event: React.ChangeEvent<HTMLInputElement>) {
        let container = {
            ordering: event.target.value,
            page_size: pageSize,
            page: 1,
            foodTags: [],
            user__id__in: [],
        };

        setPage(1);

        updateSearch('.', container);

        setOrdering(event.target.value);
    }

    function pageSizeChange(event: React.ChangeEvent<HTMLSelectElement>) {
        let container = {
            ordering: ordering,
            page_size: Number(event.target.value),
            page: 1,
        };

        updateSearch('.', container);

        setPageSize(Number(event.target.value));
        setPage(1);
    }

    function pageChange(newPage: number) {
        let container = {
            ordering: ordering,
            page_size: pageSize,
            page: newPage,
        };

        setPage(newPage);
        updateSearch('.', container);
    }

    function searchLoader() {
        if (!foodTags || !users) return;
        let updatedSet = new Set(filterTagSet);
        let changed = false;
        let container: TContainer = {
            ordering: ordering,
            page_size: pageSize,
            page: 1,
        };

        if (
            searchPar &&
            !tagSearchInArray([...updatedSet], {
                id: 0,
                searchTag: searchPar,
                foodTag: searchPar,
            })
        ) {
            updatedSet.add({ id: 0, searchTag: searchPar, foodTag: searchPar });

            container.search = searchPar;
            changed = true;
        }

        if (foodTagsPar.length > 0 && foodTags) {
            foodTagsPar.forEach((id: string) => {
                const tagObj = foodTags.find((tag: IFoodTags) => tag.id === Number(id));

                if (tagObj && !tagSearchInArray([...updatedSet], tagObj)) {
                    updatedSet.add(tagObj);
                    container?.foodTags?.push(String(tagObj.id));
                    changed = true;
                }
            });
        }
        if (user__id__inPar.length > 0 && users) {
            user__id__inPar.forEach((id: string) => {
                const userObj = users.find((u) => u.id === Number(id));
                if (userObj && !tagSearchInArray([...updatedSet], userObj)) {
                    updatedSet.add({
                        ...userObj,
                        foodTag: `${userObj.first_name} ${userObj.last_name}`,
                    });
                    container?.user__id__in?.push(String(userObj.id));

                    changed = true;
                }
            });
        }

        if (changed) {
            setFilterTagSet(updatedSet);
            updateSearch('.', container);
        }
    }

    function getTagsByType(set: Set<TAnyTag>, mode: string): (string | number)[] {
        return Array.from(set)
            .filter((item) => {
                switch (mode) {
                    case 'email':
                        return !!item?.email;
                    case 'search':
                        return !!item?.searchTag;
                    case 'deleted':
                        return !!item?.deleted;
                    case 'tag':
                        return !item?.email;
                    default:
                        return false;
                }
            })
            .map((item) => {
                if (mode === 'search') return item.searchTag;
                if (mode === 'deleted') return item.deleted;
                return item.id;
            })
            .filter((val): val is string | number => Boolean(val));
    }

    function updateQueryParam(
        item: (string | number | undefined)[],
        variable: string,
        container: IContainerParams
    ) {
        const filteredItems = item.filter(
            (val): val is string | number => val !== undefined && val !== null
        );
        if (filteredItems.length > 0) {
            container[variable] = filteredItems.join(',');
        } else {
            container[variable] = undefined;
        }

        return container;
    }
    function addTagToFoodTagSet(tag: ITag, array: Set<TAnyTag>) {
        let newTagSet = new Set(array);

        newTagSet.add(tag);
        let container = {
            ordering: ordering,
            page_size: pageSize,
            page: 1,
        };

        updateQueryParam(getTagsByType(newTagSet, 'tag'), 'foodTags', container);
        updateQueryParam(getTagsByType(newTagSet, 'email'), 'user__id__in', container);
        updateQueryParam(getTagsByType(newTagSet, 'search'), 'search', container);
        updateQueryParam(getTagsByType(newTagSet, 'deleted'), 'is_deleted', container);

        updateSearch('.', container);

        setFilterTagSet(newTagSet);
        setPage(1);
    }

    function searchAddToTagList(tag: string) {
        if (!tag) return;
        searchParams.selectedId = undefined;

        addTagToFoodTagSet(
            {
                id: 0,
                searchTag: tag,
                foodTag: tag,
            },
            new Set()
        );
    }

    function removeFromTagSet(tag: ITag) {
        let is_deleted_changed = false;
        function handleFilterTagSet(tag: ITag) {
            return Array.from(filterTagSet).filter((item) => {
                const idMatch = item?.id === tag?.id;

                const tagMatch =
                    Boolean(item?.id !== 0) &&
                    Boolean(item?.foodTag && tag?.foodTag) &&
                    item?.foodTag?.toLowerCase() === tag?.foodTag?.toLowerCase();
                const emailMatch =
                    Boolean(item?.id !== 0) &&
                    Boolean(item?.email && tag?.email) &&
                    item?.email === tag?.email;
                const searchMatch =
                    Boolean(item?.id === 0) &&
                    Boolean(item?.searchTag && tag?.searchTag) &&
                    item?.searchTag === tag?.searchTag;
                const deletedMatch =
                    Boolean(item?.id === 0) &&
                    Boolean(item?.deleted && tag?.deleted) &&
                    item?.deleted === tag?.deleted;

                if (idMatch && deletedMatch) {
                    is_deleted_changed = true;
                }

                const match =
                    (tagMatch && idMatch) ||
                    (emailMatch && idMatch) ||
                    (idMatch && searchMatch) ||
                    (idMatch && deletedMatch);
                return !match;
            });
        }
        const newFilterTagSet = new Set(handleFilterTagSet(tag));
        setFilterTagSet(newFilterTagSet);
        let container: TContainerParams = {
            ordering: ordering,
            page_size: pageSize,
            page: 1,
        };

        updateQueryParam(getTagsByType(newFilterTagSet, 'tag'), 'foodTags', container);
        updateQueryParam(getTagsByType(newFilterTagSet, 'email'), 'user__id__in', container);
        updateQueryParam(getTagsByType(newFilterTagSet, 'search'), 'search', container);
        if (is_deleted_changed) {
            container.is_deleted = false;
        } else {
            updateQueryParam(getTagsByType(newFilterTagSet, 'deleted'), 'is_deleted', container);
        }

        updateSearch('.', container);
    }

    function tagSearchInArray(array: TAnyTag[], tag: TFilterTag) {
        if (!tag || !array) return false;
        const t = tag as any;
        return array.some((item) => {
            const idMatch = item?.id === t?.id;
            const tagMatch =
                Boolean(item?.id !== 0) &&
                Boolean(item?.foodTag && t?.foodTag) &&
                item.foodTag?.toLowerCase() === t.foodTag?.toLowerCase();
            const emailMatch =
                Boolean(item?.id !== 0) &&
                Boolean(item?.email && t?.email) &&
                item.email === t.email;
            const searchMatch =
                Boolean(item?.id === 0) &&
                Boolean(item?.searchTag && t?.searchTag) &&
                item?.searchTag === t?.searchTag;
            const deletedMatch =
                Boolean(item?.id === 0) &&
                Boolean(item?.deleted && t?.deleted) &&
                item?.foodTag === t?.foodTag &&
                item?.deleted === t?.deleted;

            return (tagMatch && idMatch) || (emailMatch && idMatch) || searchMatch || deletedMatch;
        });
    }
    function filterTagSetCheck(tag: ITag) {
        searchParams.selectedId = undefined;
        const response = tagSearchInArray([...filterTagSet], tag);

        if (!response) {
            addTagToFoodTagSet(tag, filterTagSet);
        } else {
            removeFromTagSet(tag);
        }
    }

    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
    }
    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }
    function handleImgLoader() {
        setLoadedImagesCount((prev) => prev + 1);
    }
    function handleNavToFood(to: number) {
        const params = {
            is_deleted: is_deletedPar,
            search: searchPar,
            foodTags: foodTagsString,
            user__id__in: user__id__inString,
        };
        navigate({
            to: '/recept/$id',
            params: { id: to.toString() },
            search: { ...params, selectedId: `food-${to}` },
        });
    }
    const dataReady = !foodsQf.isLoading && allImagesLoaded;
    return (
        <>
            <>
                <div
                    className={style.foods}
                    style={{
                        opacity: dataReady ? 1 : 0,
                        visibility: dataReady ? 'visible' : 'hidden',
                    }}
                >
                    {isMobile && (
                        <div
                            ref={refTop}
                            style={{ height: '2px', position: 'absolute', top: '-2px' }}
                        />
                    )}
                    <div className={style.panel}>
                        <MenuToggle toggle={toggle} setToggle={setToggle} />
                        <TagInput
                            filterTagSet={filterTagSet}
                            searchAddToTagList={searchAddToTagList}
                            removeFromTagList={removeFromTagSet}
                            setModalFlag={setModalSearchFlag}
                            isMobile={isMobile}
                        />
                        {(auth?.userRes?.role ? ROLES.includes(auth?.userRes?.role) : false) &&
                            (isMobile ? (
                                <div className={style.buttonBox}>
                                    <button
                                        className={`${style.button}`}
                                        type="button"
                                        onClick={() =>
                                            navigate({
                                                to: `/novy_recept` as any,
                                            })
                                        }
                                    >
                                        <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                    </button>
                                    <button
                                        className={style.button}
                                        onClick={() =>
                                            navigate({
                                                to: `/recepty-vymazane`,
                                                search: { ...paramsIsDeletedTrue },
                                            })
                                        }
                                        type="button"
                                        style={{
                                            visibility: is_deletedPar ? 'hidden' : 'visible',
                                        }}
                                    >
                                        <FontAwesomeIcon
                                            className={style.faTrashCan}
                                            icon={faTrashCan}
                                        />
                                    </button>
                                </div>
                            ) : (
                                <div className={style.navPanel}>
                                    <button
                                        className={`${style.navButton}`}
                                        type="button"
                                        onClick={() =>
                                            navigate({
                                                to: `/novy_recept`,
                                            })
                                        }
                                    >
                                        Nový recept
                                    </button>
                                    <button
                                        className={style.navButton}
                                        onClick={() =>
                                            navigate({
                                                to: `/recepty-vymazane`,
                                                search: { ...paramsIsDeletedTrue },
                                            })
                                        }
                                        type="button"
                                        style={{
                                            visibility: is_deletedPar ? 'hidden' : 'visible',
                                        }}
                                    >
                                        Kôš
                                    </button>
                                </div>
                            ))}
                    </div>
                    <div className={style.main}>
                        <LeftSidebar
                            onFoodTagSet={filterTagSet}
                            handleAddTagToFoodTagsList={filterTagSetCheck}
                            foodTagsContainer={foodsQf?.data?.tags_list}
                            orderingHandler={orderingHandler}
                            component={component}
                            toggle={toggle}
                            setToggle={setToggle}
                            users={usersQf}
                            tagGroups={tagGroups || []}
                            total_foods_count={foodsQf?.data?.total_foods_count || 0}
                            userSearch={userSearch}
                            setUserSearch={setUserSearch}
                            isSearchingUser={isSearchingUser}
                        />

                        <FoodItemList
                            foods={foods}
                            filterTagList={filterTagSet}
                            location={location}
                            pageSizeChange={pageSizeChange}
                            pageChange={pageChange}
                            page={Number(pagePar)}
                            pageSize={pageSizePar}
                            foodsQf={foodsQf?.data || []}
                            isMobile={isMobile}
                            handleImgLoader={handleImgLoader}
                            handleNavToFood={handleNavToFood}
                        ></FoodItemList>
                        {isMobile && (
                            <div
                                ref={refBottom}
                                style={{
                                    height: '2px',
                                    position: 'absolute',
                                    bottom: '0px',
                                }}
                            ></div>
                        )}
                    </div>

                    <ModalSearch visible={modalSearchFlag} setModalFlag={setModalSearchFlag}>
                        <TagInputMobile
                            filterTagSet={filterTagSet}
                            searchAddToTagList={searchAddToTagList}
                            removeFromTagList={removeFromTagSet}
                            setModalFlag={setModalSearchFlag}
                            isMobile={isMobile}
                        />
                    </ModalSearch>
                    <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                        <Message
                            item={message}
                            isError={isError}
                            setModalFlag={handleCloseModalMessage}
                        ></Message>
                    </ModalMessage>
                </div>
            </>
        </>
    );
}

export default Foods;
