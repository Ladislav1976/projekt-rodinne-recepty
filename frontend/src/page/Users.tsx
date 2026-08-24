import { useEffect, useState } from 'react';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import style from '../assets/styles/pages/Users.module.css';
import { useUsers } from '../hooks/queries/useUsers';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import user_image from '../image/user_image.png';
import { faCircle } from '@fortawesome/free-solid-svg-icons';

import ModalUserCard from '../modals/ModalUserCard';

import { IUserDetails, IUserForm } from '../types/foodTypes';
import PanelAdmin from '../components/PanelAdmin';
import { useAuthStore } from '../zustand/useAuthStore';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAppStore } from '../zustand/useAppStore';
import { usePutUser } from '../hooks/mutations/usePutUser';
import Modal from '../modals/Modal';
import SaveLoading from '../reports/SaveLoading';
import PaginationPanel from '../components/PaginationPanel';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useInView } from 'react-intersection-observer';
import UserSettings from '../components/UserSettings';
import LeftSidebarUsers from '../components/LeftSidebarUsers';
import useDebounce from '../hooks/useDebounce';
import { useUsersExclSuperuserInfiniteScrolling } from '../hooks/queries/useUsersInfiniteScrolling';

const ROLES: { role: string; viewRole: string }[] = [
    { role: 'Admin', viewRole: 'Admin' },
    { role: 'User_readOnly', viewRole: 'Read' },
    {
        role: 'User_edit',
        viewRole: 'Self Edit',
    },
    { role: 'Editor', viewRole: 'Edit' },
];

export default function Users() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const controller = new AbortController();
    const axiosPrivate = useAxiosPrivate();
    const { errMsg, setErrMsg, toggleDelLogs, setToggleDelLogs } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    const navigate = useNavigate();

    // #####  2. STATE  #######
    const [modalAdminFlag, setModalAdminFlag] = useState<boolean>(false);
    const [userCard, setUserCard] = useState<IUserDetails>();

    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [loadedImagesCount, setLoadedImagesCount] = useState<number>(0);
    const [message, setMessage] = useState<string>('');
    const [isError, setIsError] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);

    const [role, setRole] = useState<string>('');
    const [roleDefault, setRoleDefault] = useState<string>('');
    const [statusDefault, setStatusDefault] = useState<boolean>(false);
    const [status, setStatus] = useState<boolean>(false);

    const [firstName, setFirstName] = useState<string>('');
    const [lastName, setLastName] = useState<string>('');

    const [data, setData] = useState<IUserDetails[]>([]);

    const [userSearch, setUserSearch] = useState<string>('');
    const [isSearchingUser, setIsSearchingUser] = useState<boolean>(false);

    const { ref: refTop, inView: inViewTop } = useInView();
    const { ref: refBottom, inView: inViewBottom } = useInView();

    // #####  3. ROUTING  #####
    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated-admin/adm/management',
    });

    const params = {
        ...searchParams,

        user: Array.isArray(searchParams.user)
            ? searchParams.user.join(',')
            : typeof searchParams.user === 'string'
              ? searchParams.user.replace(/['"]/g, '')
              : undefined,
    };
    const pagePar = searchParams.page;
    const pageSizePar = searchParams.page_size;
    const usersPar = searchParams.user;

    // #####  4. API / MUTATIONS  #####
    const debouncedUserSearch = useDebounce(userSearch, 500);
    const usersQf = useUsers(axiosPrivate, params, token);
    const usersInfiniteQf = useUsersExclSuperuserInfiniteScrolling(
        axiosPrivate,
        debouncedUserSearch,
        auth
    );

    const putUser = usePutUser({
        axiosPrivate,
        controller,
        token,
        setModalLoadingFlag,
        handlePutUserResponse,
    });

    // #####  5. USE_EFFECTS  #####
    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        if (userCard) {
            setStatus(userCard?.is_active);
            setFirstName(userCard?.first_name);
            setLastName(userCard?.last_name);
            setRole(userCard.role);
        }
    }, [userCard]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (!!usersQf) {
            const results = usersQf?.data?.results || [];
            const transformedFoods = (results || []).filter(Boolean);

            if (isMobile && pagePar && pagePar > 1) {
                setData((prev: IUserDetails[] | null) => {
                    if (prev === null) return [];
                    const existingIds = new Set(prev.map((f: IUserDetails) => f.id));
                    const uniqueNew = transformedFoods.filter(
                        (f: IUserDetails) => !existingIds.has(f.id)
                    );
                    return [...prev, ...uniqueNew];
                });
            } else {
                setData(transformedFoods);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [usersQf?.data, isMobile, pagePar]);

    useEffect(() => {
        if (usersQf.isLoading || usersQf.isFetching || !isMobile) return;
        if (inViewBottom && usersQf?.data?.next) {
            const currentP = pagePar || 1;
            pageChange(currentP + 1);
        }
        if (data.length < pageSizePar && inViewTop && usersQf?.data?.previous) {
            const currentP = pagePar || 1;
            pageChange(currentP - 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        inViewTop,
        inViewBottom,
        isMobile,
        usersQf.isFetching,
        usersQf.isLoading,
        usersQf?.data?.next,
        usersQf?.data?.previous,
        pagePar,
    ]);

    useEffect(() => {
        if (!userSearch) {
            setIsSearchingUser(false);
        }
        if (usersInfiniteQf.data || !usersInfiniteQf.isLoading) {
            setIsSearchingUser(false);
        }
        if (
            userSearch &&
            isSearchingUser === false &&
            (usersInfiniteQf.isLoading || usersInfiniteQf.isFetching)
        ) {
            setIsSearchingUser(true);
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userSearch, debouncedUserSearch, usersQf]);

    useEffect(() => {
        if (!usersPar) {
            setUserSearch('');
        }
    }, [usersPar]);
    // #####  6. EVENT HANDLERS  #####

    function updateSearch(to: string, newParams: any) {
        navigate({
            to: to,
            search: { ...searchParams, ...newParams },
            replace: true,
        });
    }

    function pageChange(newPage: number) {
        let container = {
            page_size: pageSizePar,
            page: newPage,
        };

        updateSearch('.', container);
    }

    function pageSizeChange(event: React.ChangeEvent<HTMLSelectElement>) {
        let container = {
            page_size: Number(event.target.value),
            page: 1,
        };

        updateSearch('.', container);
    }

    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }
    function closeModal() {
        setModalAdminFlag(false);
    }

    function handleImgLoader() {
        setLoadedImagesCount((prev) => prev + 1);
    }

    function handlePutUserResponse(isError: boolean) {
        if (isError) {
            closeModal();
            setStatus(statusDefault);
            setStatusDefault(false);
            showMessage(`Záznam sa nepodarilo uložiť`, true);
        } else {
            closeModal();
            showMessage(`Záznam bol uložený`, false);
        }
    }

    function showMessage(message: string, isError: boolean) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        if (!isError) {
            setTimeout(() => {
                setMessage('');
                setErrMsg('');
                setModalMessageFlag(false);
            }, 3000);
        }
    }

    function handleUpdateStatus(event: React.ChangeEvent<HTMLInputElement>) {
        if (!statusDefault) {
            setStatusDefault(status);
            setStatus(event.target.checked ? true : false);
        } else {
            setStatus(event.target.checked ? true : false);
        }
    }

    function handleUpdateRole(newRole: string) {
        if (!roleDefault) {
            if (role !== 'Admin') {
                setRoleDefault(role);
                setRole(newRole);
            }
        } else {
            if (role !== 'Admin') {
                setRole(newRole);
            }
        }
    }
    function handlePostRole(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!userCard) return;
        interface IFormdata {
            id: number;
            userForm: IUserForm;
        }
        const formdataPut: IFormdata = {
            id: userCard.id,
            userForm: {
                id: userCard.id,
                email: userCard.email,
                first_name: firstName,
                last_name: lastName,
                role: role,
                is_active: status,
            },
        };
        if (roleDefault !== '' || statusDefault !== null) {
            putUser.mutate(formdataPut);
        }
    }

    if (usersQf.isError) {
        return <div className={style.emptyMessage}>Systém je dočasne nedostupný.</div>;
    }

    const allImagesLoaded = loadedImagesCount >= (data ? data.length - 1 : 0);
    return (
        <>
            {
                <div
                    className={style.main}
                    style={{
                        opacity: allImagesLoaded ? 1 : 0,
                        visibility: allImagesLoaded ? 'visible' : 'hidden',
                    }}
                >
                    {isMobile && <div ref={refTop} style={{ height: '2px' }} />}
                    <div className={style.usersContent}>
                        <PanelAdmin />
                        <LeftSidebarUsers
                            toggle={toggleDelLogs}
                            setToggle={setToggleDelLogs}
                            itemsQf={usersInfiniteQf}
                            userSearch={userSearch}
                            setUserSearch={setUserSearch}
                            isSearchingUser={isSearchingUser}
                            searchParams={searchParams}
                            updateSearch={updateSearch}
                        />
                        <form className={style.form}>
                            <div className={style.tableCard}>
                                <h3>Zoznam užívateľov</h3>
                                <div className={style.tableWrapper}>
                                    {data?.length ? (
                                        <>
                                            {
                                                <table className={style.tableUsers}>
                                                    <thead>
                                                        <tr>
                                                            <th className={style.header}></th>
                                                            <th className={style.header}>P.č.</th>
                                                            <th className={style.header}>Meno</th>
                                                            <th className={style.header}>
                                                                Priezvisko
                                                            </th>
                                                            <th className={style.header}>Práva</th>
                                                            <th className={style.header}>Status</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(data || []).map(
                                                            (user: IUserDetails, i: number) => (
                                                                <tr
                                                                    key={user.id}
                                                                    onClick={() => {
                                                                        setModalAdminFlag(true);
                                                                        setUserCard(user);
                                                                    }}
                                                                >
                                                                    <td>
                                                                        <button
                                                                            type="button"
                                                                            className={
                                                                                style.imageButton
                                                                            }
                                                                            aria-label="Zobraziť profil užívateľa v detaile"
                                                                        >
                                                                            <img
                                                                                className={
                                                                                    style.image
                                                                                }
                                                                                src={
                                                                                    user.avatar ||
                                                                                    user_image
                                                                                }
                                                                                alt=""
                                                                                onLoad={() => {
                                                                                    handleImgLoader();
                                                                                }}
                                                                                onError={(e) => {
                                                                                    e.currentTarget.src =
                                                                                        user_image;
                                                                                    handleImgLoader();
                                                                                }}
                                                                            />
                                                                        </button>
                                                                    </td>
                                                                    <td>{i + 1}</td>
                                                                    <td>{user?.first_name}</td>
                                                                    <td>{user?.last_name}</td>
                                                                    <td>
                                                                        {ROLES.map((r) =>
                                                                            r.role === user?.role
                                                                                ? r.viewRole
                                                                                : ''
                                                                        )}
                                                                    </td>
                                                                    <td
                                                                        style={{
                                                                            color: user?.is_active
                                                                                ? 'rgb(1, 168, 1)'
                                                                                : '#999',
                                                                        }}
                                                                    >
                                                                        <FontAwesomeIcon
                                                                            style={{
                                                                                width: '2rem',
                                                                                color: user?.is_active
                                                                                    ? 'rgb(1, 168, 1)'
                                                                                    : '#999',
                                                                            }}
                                                                            icon={faCircle}
                                                                        ></FontAwesomeIcon>
                                                                        {user?.is_active ? (
                                                                            <span>aktívny</span>
                                                                        ) : (
                                                                            <span>neaktívny</span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            }
                                        </>
                                    ) : (
                                        <p className={style.emptyMessage}>
                                            Zoznam užívateľov nie je dostupný
                                        </p>
                                    )}
                                </div>
                            </div>{' '}
                            {data?.length > 0 && (
                                <PaginationPanel
                                    pageChange={pageChange}
                                    page={pagePar}
                                    isMobile={isMobile}
                                    itemsQf={usersQf?.data || []}
                                    pageSizeChange={pageSizeChange}
                                    pageSize={pageSizePar}
                                />
                            )}
                        </form>
                    </div>
                    {isMobile && <div ref={refBottom} style={{ height: '2px' }} />}
                </div>
            }
            <ModalUserCard visible={modalAdminFlag} setModalFlag={setModalAdminFlag}>
                <UserSettings
                    key={userCard?.id || ''}
                    userCard={userCard}
                    closeModal={closeModal}
                    handleUpdateStatus={handleUpdateStatus}
                    handleUpdateRole={handleUpdateRole}
                    handlePostRole={handlePostRole}
                    status={status}
                    role={role}
                    firstName={firstName}
                    setFirstName={setFirstName}
                    lastName={lastName}
                    setLastName={setLastName}
                ></UserSettings>
            </ModalUserCard>
            <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                <Message
                    item={message}
                    isError={isError}
                    setModalFlag={handleCloseModalMessage}
                ></Message>
            </ModalMessage>
            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading />
            </Modal>
        </>
    );
}
