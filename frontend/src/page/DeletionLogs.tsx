import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import style from '../assets/styles/pages/DeletionLogs.module.css';
import PanelAdmin from '../components/PanelAdmin';

import { useDeletionLogs } from '../hooks/queries/useDeletionLogs';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { IDeletionLogs } from '../types/foodTypes';
import { useAuthStore } from '../zustand/useAuthStore';
import { faCircle } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useState } from 'react';
import PaginationPanel from '../components/PaginationPanel';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useInView } from 'react-intersection-observer';
import LeftSidebarDeletionLogs from '../components/LeftSidebarDeletionLogs';
import { useAppStore } from '../zustand/useAppStore';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';

export default function DeletionLogs() {
    // #####  1. DATA HOOKS   #####
    const axiosPrivate = useAxiosPrivate();
    const auth = useAuthStore.getState();
    const { errMsg, setErrMsg, toggleDelLogs, setToggleDelLogs } = useAppStore();
    const navigate = useNavigate();
    const token = auth.accessToken;

    // #####  2. STATE  #######
    const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth <= 768);
    const [isError, setIsError] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');

    const [data, setData] = useState<IDeletionLogs[]>([]);

    const { ref: refTop, inView: inViewTop } = useInView();
    const { ref: refBottom, inView: inViewBottom } = useInView();

    // #####  3. ROUTING  #####
    const searchParams = useSearch({
        from: '/persist/persist-layout/authenticated-admin/adm/deletion-logs',
    });
    const pagePar = searchParams.page;
    const pageSizePar = searchParams.page_size;

    const monthsPar = searchParams.months;
    // #####  4. API / MUTATIONS  #####

    const deletionLogsQf = useDeletionLogs(axiosPrivate, searchParams, token);

    // #####  5. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        if (!!deletionLogsQf) {
            const results = deletionLogsQf?.data?.results || [];
            const transformedFoods = (results || []).filter(Boolean);

            if (isMobile && pagePar && pagePar > 1) {
                setData((prev: IDeletionLogs[] | null) => {
                    if (prev === null) return [];
                    const existingIds = new Set(prev.map((f: IDeletionLogs) => f.id));
                    const uniqueNew = transformedFoods.filter(
                        (f: IDeletionLogs) => !existingIds.has(f.id)
                    );
                    return [...prev, ...uniqueNew];
                });
            } else {
                setData(transformedFoods);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deletionLogsQf?.data, isMobile, pagePar, monthsPar]);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (deletionLogsQf.isLoading || deletionLogsQf.isFetching || !isMobile) return;
        if (inViewBottom && deletionLogsQf?.data?.next) {
            const currentP = pagePar || 1;
            pageChange(currentP + 1);
        }
        if (data.length < pageSizePar && inViewTop && deletionLogsQf?.data?.previous) {
            const currentP = pagePar || 1;
            pageChange(currentP - 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        inViewTop,
        inViewBottom,
        isMobile,
        deletionLogsQf.isFetching,
        deletionLogsQf.isLoading,
        deletionLogsQf?.data?.next,
        deletionLogsQf?.data?.previous,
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
    if (deletionLogsQf.isError) {
        return <div className={style.emptyMessage}>Systém je dočasne nedostupný.</div>;
    }
    return (
        <>
            <div className={style.main}>
                {isMobile && <div ref={refTop} style={{ height: '2px' }} />}

                <div className={style.container}>
                    <PanelAdmin />
                    <LeftSidebarDeletionLogs
                        itemsQf={deletionLogsQf?.data || []}
                        searchParams={searchParams}
                        updateSearch={updateSearch}
                        toggle={toggleDelLogs}
                        setToggle={setToggleDelLogs}
                    />
                    <div className={style.logsContent}>
                        {data?.length ? (
                            <>
                                {
                                    <div className={style.tableCard}>
                                        <h3>História záznamov</h3>
                                        <div className={style.tableWrapper}>
                                            <table className={style.tableDeletionLogs}>
                                                <thead>
                                                    <tr>
                                                        <th className={style.header}>Status</th>
                                                        <th className={style.header}>
                                                            Dátum a čas
                                                        </th>
                                                        <th className={style.header}>Receptov</th>
                                                        <th className={style.header}>Fotiek</th>
                                                        <th className={style.header}>Skupín</th>
                                                        <th className={style.header}>
                                                            Ingrediencií
                                                        </th>
                                                        <th className={style.header}>Postupov</th>
                                                        <th className={style.header}>Url</th>
                                                        <th className={style.header}>
                                                            Uvoľnené miesto
                                                        </th>
                                                        <th className={style.header}>
                                                            Podrobnosti
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {(data || []).map(
                                                        (log: IDeletionLogs, i: number) => (
                                                            <tr key={log.date_executed}>
                                                                <td>
                                                                    <FontAwesomeIcon
                                                                        style={{
                                                                            width: '2rem',
                                                                            color: log?.is_successful
                                                                                ? 'rgb(1, 168, 1)'
                                                                                : 'rgb(201, 3, 3)',
                                                                        }}
                                                                        icon={faCircle}
                                                                    ></FontAwesomeIcon>
                                                                </td>
                                                                <td>
                                                                    {log?.date_executed && (
                                                                        <>
                                                                            <strong
                                                                                style={{
                                                                                    fontWeight:
                                                                                        'bold',
                                                                                }}
                                                                            >
                                                                                {new Date(
                                                                                    log.date_executed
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
                                                                                {`\u00A0`},
                                                                                {new Date(
                                                                                    log.date_executed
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

                                                                <td>{log?.foods_deleted}</td>
                                                                <td>{log?.images_deleted}</td>
                                                                <td>
                                                                    {
                                                                        log?.ingredients_groups_deleted
                                                                    }
                                                                </td>
                                                                <td>{log?.ingredients_deleted}</td>
                                                                <td>{log?.steps_deleted}</td>
                                                                <td>{log?.urls_deleted}</td>
                                                                <td>{log?.total_freed_space}</td>
                                                                <td>{log?.details}</td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>{' '}
                                        </div>{' '}
                                    </div>
                                }
                            </>
                        ) : (
                            <p className={style.emptyMessage}>Zoznam protokolov nie je dostupný</p>
                        )}

                        {data?.length > 0 && (
                            <PaginationPanel
                                pageChange={pageChange}
                                page={pagePar}
                                isMobile={isMobile}
                                itemsQf={deletionLogsQf?.data || []}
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
