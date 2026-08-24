import style from '../assets/styles/pages/LoginHistory.module.css';

import { useNavigate, useSearch } from '@tanstack/react-router';
import PaginationPanel from '../components/PaginationPanel';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import { useAppStore } from '../zustand/useAppStore';
import { useAuthStore } from '../zustand/useAuthStore';
import PanelAdmin from '../components/PanelAdmin';
import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { ILoginHistory } from '../types/foodTypes';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircle } from '@fortawesome/free-solid-svg-icons';
import LeftSidebarHistoryLogin from '../components/LeftSidebarHistoryLogin';
// import { useLoginHistoryDownload } from '../hooks/queries/useLoginHistoryDownload';
import useDebounce from '../hooks/useDebounce';
import { useLoginHistory } from '../hooks/queries/useLoginHistory';
import { useUsersInclSuperuserInfiniteScrolling } from '../hooks/queries/useUsersInclSuperuserInfiniteScrolling';

export default function LoginHistory() {
    // #####  1. DATA HOOKS & ROUTING  #####

    const axiosPrivate = useAxiosPrivate();
    const { errMsg, setErrMsg, toggleDelLogs, setToggleDelLogs } = useAppStore();
    const auth = useAuthStore.getState();
    const token = auth?.accessToken || '';

    const navigate = useNavigate();

    // #####  2. STATE  #######
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [isError, setIsError] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [data, setData] = useState<ILoginHistory[]>([]);
    const [userSearch, setUserSearch] = useState<string>('');

    const [isSearchingUser, setIsSearchingUser] = useState<boolean>(false);

    const { ref: refTop, inView: inViewTop } = useInView();
    const { ref: refBottom, inView: inViewBottom } = useInView();

    // #####  3. ROUTING  #####
    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated-admin/adm/login-history',
    });
    const pagePar = searchParams.page;
    const pageSizePar = searchParams.page_size;

    const monthsPar = searchParams.months;
    const usersPar = searchParams.user;

    const params = {
        ...searchParams,

        user: Array.isArray(searchParams.user)
            ? searchParams.user.join(',')
            : typeof usersPar === 'string'
              ? usersPar.replace(/['"]/g, '')
              : undefined,
    };

    // #####  4. API / MUTATIONS  #####
    const debouncedUserSearch = useDebounce(userSearch, 500);
    const loginHisQf = useLoginHistory(axiosPrivate, params, token);

    const usersInclSuperuserQf = useUsersInclSuperuserInfiniteScrolling(
        axiosPrivate,
        debouncedUserSearch,
        token
    );

    // #####  5. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);
    useEffect(() => {
        if (!userSearch) {
            setIsSearchingUser(false);
        }
        if (usersInclSuperuserQf.data || !usersInclSuperuserQf.isLoading) {
            setIsSearchingUser(false);
        }
        if (
            userSearch &&
            isSearchingUser === false &&
            (usersInclSuperuserQf.isLoading || usersInclSuperuserQf.isFetching)
        ) {
            setIsSearchingUser(true);
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userSearch, debouncedUserSearch, usersInclSuperuserQf]);

    useEffect(() => {
        if (!usersPar) {
            setUserSearch('');
        }
    }, [usersPar]);

    useEffect(() => {
        if (!!loginHisQf) {
            const results = loginHisQf?.data?.results || [];
            const transformedFoods = results.filter(Boolean);
            if (isMobile && pagePar && pagePar > 1) {
                setData((prev: ILoginHistory[] | null) => {
                    if (prev === null) return [];
                    const existingIds = new Set(prev.map((f: ILoginHistory) => f.id));
                    const uniqueNew = transformedFoods.filter(
                        (f: ILoginHistory) => !existingIds.has(f.id)
                    );
                    return [...prev, ...uniqueNew];
                });
            } else {
                setData(transformedFoods);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loginHisQf?.data, isMobile, pagePar, monthsPar]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (loginHisQf.isLoading || loginHisQf.isFetching || !isMobile) return;
        if (inViewBottom && loginHisQf?.data?.next && data.length <= loginHisQf?.data?.TotalItems) {
            const currentP = pagePar || 1;
            pageChange(currentP + 1);
        }
        // if (
        //     inViewTop &&
        //     loginHisQf?.data?.previous &&
        //     data.length <= loginHisQf?.data?.TotalItems
        // ) {
        //     const currentP = pagePar || 1;
        //     pageChange(currentP - 1);
        // }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        inViewTop,
        inViewBottom,
        isMobile,
        loginHisQf.isFetching,
        loginHisQf.isLoading,
        loginHisQf?.data?.next,
        loginHisQf?.data?.previous,
        pagePar,
    ]);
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
            months: monthsPar,
        };

        updateSearch('.', container);
    }

    function pageSizeChange(event: React.ChangeEvent<HTMLSelectElement>) {
        let container = {
            page_size: Number(event.target.value),
            page: 1,
            months: monthsPar,
        };

        updateSearch('.', container);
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
    const getStatusClass = (action: string, is_successful: boolean) => {
        const actionStyles: Record<string, string> = {
            Prihlásenie: style.actionLogin,
            Odhlásenie: style.actionLogout,
            'Zmena hesla': style.actionPasswordChange,
            'Reset hesla': style.actionReset,
            'Vyžiadanie hesla': style.actionResetRequest,
            Registrácia: style.actionRegister,
        };

        const baseClass = actionStyles[action] || style.defaultAction;
        const stateClass = is_successful ? style.success : style.fail;
        return `${baseClass} ${stateClass}`;
    };
    if (loginHisQf.isError) {
        return <div className={style.emptyMessage}>Systém je dočasne nedostupný.</div>;
    }

    return (
        <>
            <div className={style.main}>
                {isMobile && <div ref={refTop} style={{ height: '2px' }} />}

                <div className={style.container}>
                    <PanelAdmin />
                    <LeftSidebarHistoryLogin
                        loginHisQf={loginHisQf?.data || []}
                        usersInclSuperuserQf={usersInclSuperuserQf}
                        searchParams={searchParams}
                        updateSearch={updateSearch}
                        toggle={toggleDelLogs}
                        setToggle={setToggleDelLogs}
                        userSearch={userSearch}
                        setUserSearch={setUserSearch}
                        isSearchingUser={isSearchingUser}
                    />
                    <div className={style.historyContent}>
                        {data?.length ? (
                            <>
                                {
                                    <div className={style.tableCard}>
                                        <h3>Audit log</h3>
                                        <div className={style.tableWrapper}>
                                            <table className={style.tableLoginHistory}>
                                                <thead>
                                                    <tr>
                                                        <th className={style.header}>Udalosť</th>
                                                        <th className={style.header}>Status</th>
                                                        <th className={style.header}>
                                                            Dátum a čas
                                                        </th>
                                                        <th className={style.header}>Meno</th>
                                                        <th className={style.header}>Priezvisko</th>
                                                        <th className={style.header}>Detaily</th>
                                                        <th className={style.header}>Email</th>
                                                        <th className={style.header}>IP adresa</th>
                                                        <th className={style.header}>Prehliadač</th>
                                                        <th className={style.header}>OS</th>
                                                        <th className={style.header}>Zariadenie</th>
                                                        <th className={style.header}>Agent</th>
                                                        <th className={style.header}>Meno</th>
                                                        <th className={style.header}>Priezvisko</th>
                                                        <th className={style.header}>Email</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {(data || []).map(
                                                        (log: ILoginHistory, i: number) => (
                                                            <tr
                                                                className={`${log.is_successful ? style.statusOK : style.statusFailed}`}
                                                                key={log.id}
                                                            >
                                                                <td
                                                                    className={`${getStatusClass(log.action, log.is_successful)}`}
                                                                >
                                                                    <FontAwesomeIcon
                                                                        icon={faCircle}
                                                                    ></FontAwesomeIcon>
                                                                    <span>{log?.action}</span>
                                                                </td>
                                                                <td>
                                                                    {log?.is_successful
                                                                        ? 'COMPLETED'
                                                                        : 'FAILED'}
                                                                </td>
                                                                <td>
                                                                    {log?.login_time && (
                                                                        <>
                                                                            <strong
                                                                                style={{
                                                                                    fontWeight:
                                                                                        'bold',
                                                                                }}
                                                                            >
                                                                                {new Date(
                                                                                    log.login_time
                                                                                ).toLocaleDateString(
                                                                                    'sk-SK',
                                                                                    {
                                                                                        year: 'numeric',
                                                                                        month: 'numeric',
                                                                                        day: 'numeric',
                                                                                    }
                                                                                )}
                                                                            </strong>
                                                                            <span>
                                                                                ,{`\u00A0`}
                                                                                {new Date(
                                                                                    log.login_time
                                                                                ).toLocaleTimeString(
                                                                                    'sk-SK',
                                                                                    {
                                                                                        hour: '2-digit',
                                                                                        minute: '2-digit',
                                                                                    }
                                                                                )}
                                                                            </span>
                                                                        </>
                                                                    )}
                                                                </td>
                                                                <td>{log?.first_name}</td>
                                                                <td>{log?.last_name}</td>
                                                                <td>{log?.details}</td>
                                                                <td>{log?.email}</td>
                                                                <td>{log?.ip_address}</td>
                                                                <td>{log?.browser}</td>
                                                                <td>{log?.os}</td>
                                                                <td>{log?.device}</td>
                                                                <td>{log?.user_agent}</td>
                                                                <td>{log?.target_first_name}</td>
                                                                <td>{log?.target_last_name}</td>
                                                                <td>{log?.target_email}</td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                }
                            </>
                        ) : (
                            <p className={style.emptyMessage}>
                                Neboli nájdené žiadne záznamy pre vybrané filtre.
                            </p>
                        )}
                        {data?.length > 0 && (
                            <PaginationPanel
                                pageChange={pageChange}
                                page={pagePar}
                                isMobile={isMobile}
                                itemsQf={loginHisQf.data || []}
                                pageSizeChange={pageSizeChange}
                                pageSize={pageSizePar}
                            />
                        )}
                    </div>
                </div>

                <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                    <Message
                        item={message}
                        isError={isError}
                        setModalFlag={handleCloseModalMessage}
                    ></Message>
                </ModalMessage>
                {isMobile && <div ref={refBottom} style={{ height: '2px' }} />}
            </div>
        </>
    );
}
