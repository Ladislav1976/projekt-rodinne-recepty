import style from '../assets/styles/pages/Foods.module.css';
import { useState, useEffect } from 'react';
import ModalSearch from '../modals/ModalSearch';
import TagInput from '../components/TagInput';
import TagInputMobile from '../reports/TagInputMobile';
import MenuToggle from '../components/MenuToggle';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import LeftSidebar from '../components/LeftSidebar';
import {
    TContainer,
    IFoodTags,
    ITag,
    ITagGroup,
    IUserDetails,
    TAnyTag,
    IContainerParams,
    TContainerParams,
    TFilterTag,
    ITopicDetails,
    IFoodTag,
} from '../types/foodTypes';
import { useAppStore } from '../zustand/useAppStore';
import { useAuthStore } from '../zustand/useAuthStore';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useUsersExclSuperuserInfiniteScrolling } from '../hooks/queries/useUsersInfiniteScrolling';
import { useTopicsListDownload } from '../hooks/queries/useTopicsListDownload';

const ROLES: string[] = ['User_edit', 'Editor', 'Admin'];

function SpeakEasy() {
    // #####  1. DATA HOOKS   #####

    const axiosPrivate = useAxiosPrivate();

    const { errMsg, setErrMsg, pageSize, ordering, setPage, setOrdering } = useAppStore();
    const auth = useAuthStore.getState();

    const navigate = useNavigate();

    // #####  2. STATE  #######
    const component = 'speakEasy';
    const [topics, setTopics] = useState<ITopicDetails[]>([]);
    const [users, setUsers] = useState<IUserDetails[]>([]);
    const [tagGroups, setTagGroups] = useState<ITagGroup[]>([]);
    const [foodTags, setFoodTags] = useState<IFoodTags[]>([]);
    const [toggle, setToggle] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [isError, setIsError] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [filterTagSet, setFilterTagSet] = useState<Set<TAnyTag>>(new Set([]));
    const [modalSearchFlag, setModalSearchFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);

    // #####  3. ROUTING  #####

    function updateSearch(to: string, newParams: any) {
        navigate({
            to: to,
            search: { ...searchParams, ...newParams },
            replace: true,
        });
    }
    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated/speakEasy-layout/speak-easy',
    });

    const foodTagsString = searchParams.foodTags;
    const foodTagsPar =
        typeof foodTagsString === 'string' ? foodTagsString.split(',').filter(Boolean) : [];

    const user__id__inString = searchParams.user__id__in;
    const user__id__inPar =
        typeof user__id__inString === 'string' ? user__id__inString.split(',').filter(Boolean) : [];

    const searchPar = searchParams.search;
    const pagePar = searchParams.page;

    const params = {
        ...searchParams,

        topicTags:
            typeof searchParams.topicTags === 'string'
                ? searchParams.topicTags.replace(/['"]/g, '')
                : undefined,

        user__id__in:
            typeof searchParams.user__id__in === 'string'
                ? searchParams.user__id__in.replace(/['"]/g, '')
                : undefined,
    };
    // #####  4. API / MUTATIONS  #####

    const topicsQf = useTopicsListDownload(axiosPrivate, params, auth);
    const usersQf = useUsersExclSuperuserInfiniteScrolling(axiosPrivate, '', auth);
    // console.log('topicsQf', topicsQf);

    // #####  5. USE_EFFECTS  #####

    useEffect(() => {
        if (!!topicsQf?.data) {
            searchLoader();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [topicsQf?.isLoading, topicsQf?.data, users, tagGroups]);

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

    useEffect(() => {
        if (!!topicsQf.data) {
            const data = topicsQf.data;
            const results = data.results || [];

            setUsers(data.usersQf || []);
            setTagGroups(data.tagGroupQf || []);
            setFoodTags(data.tagsQf || []);

            const transformedFoods = (results || []).filter(Boolean);

            if (isMobile && pagePar && pagePar > 1) {
                setTopics((prev: ITopicDetails[] | null) => {
                    if (prev === null) return [];
                    const existingIds = new Set(prev.map((f: ITopicDetails) => f.id));
                    const uniqueNew = transformedFoods.filter(
                        (f: ITopicDetails) => !existingIds.has(f.id)
                    );
                    return [...prev, ...uniqueNew];
                });
            } else {
                setTopics(transformedFoods);
            }
        }
    }, [topicsQf.data, topicsQf.isSuccess, isMobile, pagePar]);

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

    const dataReady = !topicsQf.isLoading;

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
                                                to: `/new-topic`,
                                            })
                                        }
                                    >
                                        <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                    </button>
                                </div>
                            ) : (
                                <div className={style.navPanel}>
                                    <button
                                        className={`${style.navButton}`}
                                        type="button"
                                        onClick={() =>
                                            navigate({
                                                to: `/new-topic`,
                                            })
                                        }
                                    >
                                        Nová téma
                                    </button>
                                </div>
                            ))}
                    </div>
                    <div className={style.main}>
                        <LeftSidebar
                            onFoodTagSet={filterTagSet}
                            handleAddTagToFoodTagsList={filterTagSetCheck}
                            foodTagsContainer={topicsQf?.data?.tags_list}
                            orderingHandler={orderingHandler}
                            component={component}
                            toggle={toggle}
                            setToggle={setToggle}
                            users={usersQf}
                            tagGroups={tagGroups || []}
                            total_foods_count={topicsQf?.data?.total_foods_count || 0}
                        />
                        <table>
                            <thead>
                                <tr>
                                    <th className={style.header}>Téma</th>
                                    <th className={style.header}>Označenie</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(topics || []).map((topic: ITopicDetails, i: number) => (
                                    <tr key={topic.id}>
                                        <td>{topic.topic}</td>
                                        <td>{topic?.foodTags.map((a: IFoodTag) => a.foodTag)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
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

export default SpeakEasy;
