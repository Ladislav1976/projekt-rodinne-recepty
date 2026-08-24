import {
    createRouter,
    createRoute,
    Outlet,
    redirect,
    createRootRouteWithContext,
} from '@tanstack/react-router';
import {
    IFoodSearch,
    IAuth,
    IResetPasswordSearch,
    IUserDetails,
    PaginationPanelForDeletionLogs,
    PaginationPanelForLoginHistory,
    PaginationPanelForUsers,
    TContainer,
    ISpeakEasySearch,
} from './types/foodTypes';
import Unauthorized from './page/Unauthorized';
import Login from './page/Login';
import Reset from './page/Reset';
import ResetPassword from './page/ResetPassword';
import NotFound from './page/NotFound';
import axios from './api/axios';

import { useAuthStore } from './zustand/useAuthStore';

import PersistLayout from './layouts/PersistLayout';

import FoodsLayout from './layouts/FoodsLayout';
import Foods from './page/Foods';
import { queryClient } from './queryClient';

import { axiosPrivate } from './api/axios';
import Users from './page/Users';
import Categories from './page/Categories';
import Units from './page/Units';
import RegisterNewAccount from './page/RegisterNewAccount';
import AdminLayout from './layouts/AdminLayout';
import EditFood from './page/EditFood';
import NewFood from './page/NewFood';
import SubmitFood from './page/SubmitFood';
import ViewFood from './page/ViewFood';
import { useAppStore } from './zustand/useAppStore';
import { isCancelledError } from '@tanstack/react-query';
import FoodsDeleted from './page/FoodsDeleted';
import FoodsDeletedLayout from './layouts/FoodsDeletedLayout';
import GeneralError from './page/GeneralError';
import DeletionLogs from './page/DeletionLogs';
import {
    getDataPrivate,
    getDataPrivateID,
    getDataPrivateInfiniteScrolling,
    getDataPrivateParams,
} from './hooks/use-get';
import { usePersistStore } from './zustand/usePersistStore';
import LoginHistory from './page/LoginHistory';
import UsersLayout from './layouts/UsersLayout';
import UserProfile from './page/UserProfile';
import SocialMedia from './page/SocialMedia';
import SpeakEasyLayout from './layouts/SpeakEasyLayout';
import SpeakEasy from './page/SpeakEasy';
import NewTopic from './components/NewTopic';

export type MyRouterContext = {
    auth: IAuth | null;
    csrfToken: string | null;
    userCont: IUserDetails;
    page: number;
    pageSize: number;
    ordering: string;
    persist: boolean;
};

export type Roles = {
    User_edit: string;
    Editor: string;
    Admin: string;
    User_readOnly: string;
};
const ROLES: Roles = {
    User_edit: 'User_edit',
    Editor: 'Editor',
    Admin: 'Admin',
    User_readOnly: 'User_readOnly',
};
const rootRoute = createRootRouteWithContext<MyRouterContext>()({
    component: () => <Outlet />,
});

const unauthorizedRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/unauthorized',
    component: Unauthorized,
});
const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',

    component: Login,
});

const resetRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/reset',
    component: Reset,
});
const resetPasswordRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/reset-password',
    component: ResetPassword,
    validateSearch: (search: Record<string, unknown>): IResetPasswordSearch => {
        return {
            token: (search.token as string) || '',
        };
    },
});
const notFoundRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '*',
    component: NotFound,
});

const persistLoginRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'persist',

    beforeLoad: async ({ location }) => {
        const auth = useAuthStore.getState();

        const isPersist = usePersistStore.getState().rememberMe === 'true';

        if (auth.accessToken) return;
        if (!isPersist) {
            throw redirect({
                to: '/login',
                search: {
                    from: location.pathname,
                    ...location.search,
                },
                replace: true,
            });
        }
        try {
            const response = await axios.post('token-refresh', {});
            useAuthStore.getState().setAuth({
                accessToken: response.data.access.access,
                csrfToken: response.headers['x-csrftoken'],
                userRes: response.data.user,
            });

            return;
        } catch (err) {
            console.error('Refresh zlyhal v beforeLoad', err);

            throw redirect({
                to: '/login',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
    },
    component: () => <Outlet />,
});

const persistLayoutRoute = createRoute({
    getParentRoute: () => persistLoginRoute,
    id: 'persist-layout',
    component: PersistLayout,
});

const authRoute = createRoute({
    getParentRoute: () => persistLayoutRoute,
    id: 'authenticated',
    beforeLoad: async ({ location }) => {
        const allowedRoles = [ROLES.User_edit, ROLES.User_readOnly, ROLES.Editor, ROLES.Admin];
        const auth = useAuthStore.getState();

        if (!auth.accessToken || !auth.userRes) {
            throw redirect({
                to: '/login',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
        if (!allowedRoles.includes(auth?.userRes?.role)) {
            throw redirect({
                to: '/unauthorized',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
    },
    component: () => <Outlet />,
});

const foodsLayoutRoute = createRoute({
    getParentRoute: () => authRoute,
    id: 'foods-layout',
    component: FoodsLayout,
});

const foodsDeletedLayoutRoute = createRoute({
    getParentRoute: () => authRoute,
    id: 'foodsDeleted-layout',
    component: FoodsDeletedLayout,
});

const speakEasyLayoutRoute = createRoute({
    getParentRoute: () => authRoute,
    id: 'speakEasy-layout',
    component: SpeakEasyLayout,
});

const foodsIndexRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/',
    beforeLoad: async () => {
        throw redirect({
            to: `/recepty`,
        });
    },
});

const foodsRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/recepty',

    validateSearch: (search: Record<string, unknown>): IFoodSearch => {
        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 20,
            search: (search?.search as string) || undefined,
            ordering: (search?.ordering as string) || 'date',
            foodTags: (search.foodTags as string) || undefined,
            user__id__in: (search?.user__id__in as string) || undefined,
            // selectedId: search?.selectedId ? String(search.selectedId) : undefined,
            is_deleted: false,
        };
    },
    loaderDeps: ({ search }) => ({ search }),

    loader: async ({ deps: { search }, location }) => {
        const auth = useAuthStore.getState();

        const token = auth.accessToken;

        const params = {
            ...search,
            foodTags:
                typeof search.foodTags === 'string'
                    ? search.foodTags.replace(/['"]/g, '')
                    : undefined,
            user__id__in:
                typeof search.user__id__in === 'string'
                    ? search.user__id__in.replace(/['"]/g, '')
                    : undefined,
        } as unknown as TContainer;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await Promise.all([
                queryClient.ensureQueryData({
                    queryKey: ['foodsList', params, token],
                    queryFn: async ({ queryKey, signal }) =>
                        getDataPrivateParams(axiosPrivate, queryKey, params, signal),

                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
                queryClient.ensureQueryData({
                    queryKey: ['foodsList-filters-data', token],
                    queryFn: ({ queryKey, signal }) =>
                        getDataPrivate(axiosPrivate, queryKey, signal),
                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
                // eslint-disable-next-line @tanstack/query/exhaustive-deps
                queryClient.ensureInfiniteQueryData({
                    queryKey: ['users-ex-superuser', '', token],
                    queryFn: ({ queryKey, signal, pageParam }) =>
                        getDataPrivateInfiniteScrolling(
                            axiosPrivate,
                            queryKey,
                            pageParam,
                            '',
                            signal
                        ),
                    initialPageParam: 1,
                    getNextPageParam: (lastPage: any, allPages: any) => {
                        if (lastPage.currentPage < lastPage.TotalNumOfPages) {
                            return lastPage.currentPage + 1;
                        }
                        return undefined;
                    },

                    retry: 3,
                    retryDelay: 1000,
                    staleTime: 5 * 60 * 1000,
                }),
            ]);
        } catch (error: any) {
            if (isCancelledError(error)) {
                return null;
            }
            if (error?.response?.status === 404 && search.page > 1) {
                throw redirect({
                    to: location.pathname,
                    search: {
                        ...search,
                        page: 1,
                    },
                    replace: true,
                });
            }
            throw error;
        }
    },

    component: Foods,
});

const foodsDeletedRoute = createRoute({
    getParentRoute: () => foodsDeletedLayoutRoute,
    path: '/recepty-vymazane',

    validateSearch: (search: Record<string, unknown>): IFoodSearch => {
        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 20,
            search: (search?.search as string) || undefined,
            ordering: (search?.ordering as string) || 'date',
            foodTags: (search.foodTags as string) || undefined,
            user__id__in: (search?.user__id__in as string) || undefined,
            // selectedId: search?.selectedId ? String(search.selectedId) : undefined,
            is_deleted: true,
        };
    },
    loaderDeps: ({ search }) => ({ search }),

    loader: async ({ deps: { search }, location }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;
        const params = {
            ...search,
            foodTags:
                typeof search.foodTags === 'string'
                    ? search.foodTags.replace(/['"]/g, '')
                    : undefined,
            user__id__in:
                typeof search.user__id__in === 'string'
                    ? search.user__id__in.replace(/['"]/g, '')
                    : undefined,
        } as unknown as TContainer;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await Promise.all([
                queryClient.ensureQueryData({
                    queryKey: ['foodsList-deleted', params, token],
                    queryFn: async ({ queryKey, signal }) =>
                        getDataPrivateParams(axiosPrivate, queryKey, params, signal),

                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
                queryClient.ensureQueryData({
                    queryKey: ['foodsList-filters-data', token],
                    queryFn: ({ queryKey, signal }) =>
                        getDataPrivate(axiosPrivate, queryKey, signal),
                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
                // eslint-disable-next-line @tanstack/query/exhaustive-deps
                queryClient.ensureInfiniteQueryData({
                    queryKey: ['users-ex-superuser', '', token],
                    queryFn: ({ queryKey, signal, pageParam }) =>
                        getDataPrivateInfiniteScrolling(
                            axiosPrivate,
                            queryKey,
                            pageParam,
                            '',
                            signal
                        ),
                    initialPageParam: 1,
                    getNextPageParam: (lastPage: any, allPages: any) => {
                        if (lastPage.currentPage < lastPage.TotalNumOfPages) {
                            return lastPage.currentPage + 1;
                        }
                        return undefined;
                    },

                    retry: 3,
                    retryDelay: 1000,
                    staleTime: 5 * 60 * 1000,
                }),
            ]);
        } catch (error: any) {
            if (isCancelledError(error)) {
                return null;
            }
            if (error?.response?.status === 404 && search.page > 1) {
                throw redirect({
                    to: location.pathname,
                    search: {
                        ...search,
                        page: 1,
                    },
                    replace: true,
                });
            }
            throw error;
        }
    },

    component: FoodsDeleted,
});

const speakEasyRoute = createRoute({
    getParentRoute: () => speakEasyLayoutRoute,
    path: '/speak-easy',

    validateSearch: (search: Record<string, unknown>): ISpeakEasySearch => {
        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 20,
            search: (search?.search as string) || undefined,
            ordering: (search?.ordering as string) || 'date',
            topicTags: (search.topicTags as string) || undefined,
            // user__id__in: (search?.user__id__in as string) || undefined,
            is_deleted: false,
        };
    },
    // loaderDeps: ({ search }) => ({ search }),

    // loader: async ({ deps: { search } }) => {
    //     const auth = useAuthStore.getState();
    //     const token = auth.accessToken;
    //     const params = {
    //         ...search,
    //         foodTags:
    //             typeof search.foodTags === 'string'
    //                 ? search.foodTags.replace(/['"]/g, '')
    //                 : undefined,
    //     };

    //     try {
    //         // eslint-disable-next-line @tanstack/query/exhaustive-deps
    //         return await Promise.all([
    //             queryClient.ensureQueryData({
    //                 queryKey: ['foodsList-deleted', params, token],
    //                 queryFn: async ({ queryKey, signal }) =>
    //                     getDataPrivateParams(axiosPrivate, queryKey, params, signal),

    //                 staleTime: 1000 * 10,
    //                 retry: 3,
    //                 retryDelay: 1000,
    //             }),
    //             queryClient.ensureQueryData({
    //                 queryKey: ['foodsList-filters-data', token],
    //                 queryFn: ({ queryKey, signal }) =>
    //                     getDataPrivate(axiosPrivate, queryKey, signal),
    //                 staleTime: 1000 * 10,
    //                 retry: 3,
    //                 retryDelay: 1000,
    //             }),
    //         ]);
    //     } catch (error) {
    //         if (isCancelledError(error)) {
    //             return null;
    //         }
    //         throw error;
    //     }
    // },

    component: SpeakEasy,
});

const newTopicRoute = createRoute({
    getParentRoute: () => speakEasyLayoutRoute,
    path: '/new-topic',

    component: NewTopic,
});

const viewFoodRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/recept/$id',
    validateSearch: (search: Record<string, unknown>) => {
        return {
            is_deleted: search?.is_deleted === 'true' || search?.is_deleted === true,
        };
    },

    loaderDeps: ({ search }) => ({ search }),

    loader: async ({ params: { id }, deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        const params = {
            ...search,
        };

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['foods', Number(id), params, token],
                queryFn: ({ queryKey, signal }) =>
                    getDataPrivateID(axiosPrivate, queryKey, params, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: ViewFood,
});

const SubmitFoodRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/recept/$id/email',
    validateSearch: (search: Record<string, unknown>) => {
        return {
            from: (search.from as string) || undefined,
        };
    },
    component: SubmitFood,
});

const newFoodRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/novy_recept',
    component: NewFood,
});

const editFoodRoute = createRoute({
    getParentRoute: () => foodsLayoutRoute,
    path: '/recept/$id/edit',
    component: EditFood,
    validateSearch: (search: Record<string, unknown>) => {
        return {
            is_deleted: search?.is_deleted === 'true' || search?.is_deleted === true,
        };
    },
    loaderDeps: ({ search }) => ({ search }),
    beforeLoad: async ({ location }) => {
        const auth = useAuthStore.getState();
        const useUI = useAppStore.getState();
        const allowedRoles = [ROLES.User_edit, ROLES.Editor, ROLES.Admin];
        if (!allowedRoles.includes(auth?.userRes?.role || '')) {
            throw redirect({
                to: '/unauthorized',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
        if (auth?.userRes?.role === 'User_edit' && useUI.userCont?.id !== auth?.userRes?.id) {
            throw redirect({
                to: '/unauthorized',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
    },

    loader: async ({ params: { id }, deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        const params = {
            ...search,
        };

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['foods', Number(id), params, token],
                queryFn: ({ queryKey, signal }) =>
                    getDataPrivateID(axiosPrivate, queryKey, params, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
});

// const changePasswordRoute = createRoute({
//     getParentRoute: () => usersProfileRoute,
//     id: 'change-password',
//     component: ChangePassword,
// });

const usersLayoutRoute = createRoute({
    getParentRoute: () => authRoute,
    id: 'users-layout',
    component: UsersLayout,
});
const usersProfileRoute = createRoute({
    getParentRoute: () => usersLayoutRoute,
    path: '/user-profile/$id',
    loaderDeps: ({ search }) => ({ search }),
    loader: async ({ params: { id }, deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['users-complete', String(id), token],
                queryFn: ({ queryKey, signal }) =>
                    getDataPrivateID(axiosPrivate, queryKey, undefined, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: UserProfile,
});
const authAdminRoute = createRoute({
    getParentRoute: () => persistLayoutRoute,
    id: 'authenticated-admin',
    beforeLoad: async ({ location }) => {
        const auth = useAuthStore.getState();
        const useUI = useAppStore.getState();
        const allowedRoles = [ROLES.Admin];

        if (!allowedRoles.includes(auth?.userRes?.role || '')) {
            throw redirect({
                to: '/unauthorized',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
        if (auth?.userRes?.role === 'User_edit' && useUI.userCont?.id !== auth?.userRes?.id) {
            throw redirect({
                to: '/login',
                search: { from: location.pathname, ...location.search },
                replace: true,
            });
        }
    },
    component: () => <Outlet />,
});

const adminLayoutRoute = createRoute({
    getParentRoute: () => authAdminRoute,
    path: '/adm',
    beforeLoad: ({ location }) => {
        const auth = useAuthStore.getState();
        if (auth?.userRes?.role !== 'Admin') {
            throw redirect({
                to: '/unauthorized',
                search: { from: location.pathname, search: location.search },
                replace: true,
            });
        }
    },
    component: AdminLayout,
});

const adminCategoriesRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'category',
    loader: async () => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['tagGroups', token],
                queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: Categories,
});
const adminUsersRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'management',
    validateSearch: (search: Record<string, unknown>): PaginationPanelForUsers => {
        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 10,
        };
    },
    loaderDeps: ({ search }) => ({ search }),
    loader: async ({ deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['users-ex-superuser', search, token],
                queryFn: ({ queryKey, signal }) =>
                    getDataPrivateParams(axiosPrivate, queryKey, search, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: Users,
});

const adminSocialMediaRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'social_media',

    loader: async () => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['soc-media', token],
                queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: SocialMedia,
});

const adminUnitsRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'units',

    loader: async () => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['unit', token],
                queryFn: ({ queryKey, signal }) => getDataPrivate(axiosPrivate, queryKey, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: Units,
});
const adminRegisterRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'register',
    component: RegisterNewAccount,
});

const adminDeletionLogsRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'deletion-logs',
    validateSearch: (search: Record<string, unknown>): PaginationPanelForDeletionLogs => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
        const defaultMonth = `${currentYear}-${currentMonth}`;

        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 10,
            months: search?.months ? String(search?.months) : defaultMonth,
        };
    },
    loaderDeps: ({ search }) => ({ search }),
    loader: async ({ deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await queryClient.ensureQueryData({
                queryKey: ['deletion-logs', search, token],
                queryFn: async ({ queryKey, signal }) =>
                    getDataPrivateParams(axiosPrivate, queryKey, search, signal),
                staleTime: 1000 * 10,
                retry: 3,
                retryDelay: 1000,
            });
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: DeletionLogs,
});

const adminLoginHistoryRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: 'login-history',
    validateSearch: (search: Record<string, unknown>): PaginationPanelForLoginHistory => {
        const getISOWeek = (date: Date) => {
            const d = new Date(date.getTime());
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() + 4 - (d.getDay() || 7));
            const yearStart = new Date(d.getFullYear(), 0, 1);
            return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
        };

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentWeek = String(getISOWeek(now)).padStart(2, '0');
        const defaultWeek = `${currentYear}-${currentWeek}`;

        return {
            page: Number(search?.page) || 1,
            page_size: Number(search?.page_size) || 10,
            weeks: search?.weeks ? String(search?.weeks) : defaultWeek,
            user: search?.user ? String(search?.user) : undefined,
        };
    },
    loaderDeps: ({ search }) => ({ search }),
    loader: async ({ deps: { search } }) => {
        const auth = useAuthStore.getState();
        const token = auth.accessToken;

        const params = {
            ...search,

            user: Array.isArray(search.user)
                ? search.user.join(',')
                : typeof search.user === 'string'
                  ? search.user.replace(/['"]/g, '')
                  : undefined,
        };

        try {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps
            return await Promise.all([
                queryClient.ensureQueryData({
                    queryKey: ['login-history', params, token],
                    queryFn: async ({ queryKey, signal }) =>
                        getDataPrivateParams(axiosPrivate, queryKey, params, signal),
                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
                queryClient.ensureQueryData({
                    queryKey: ['users-incl-superuser', token],
                    queryFn: ({ queryKey, signal }) =>
                        getDataPrivate(axiosPrivate, queryKey, signal),
                    staleTime: 1000 * 10,
                    retry: 3,
                    retryDelay: 1000,
                }),
            ]);
        } catch (error) {
            if (isCancelledError(error)) {
                return null;
            }
            throw error;
        }
    },
    component: LoginHistory,
});
const routeTree: any = rootRoute.addChildren([
    loginRoute,
    unauthorizedRoute,
    resetRoute,
    resetPasswordRoute,
    persistLoginRoute.addChildren([
        persistLayoutRoute.addChildren([
            authRoute.addChildren([
                foodsLayoutRoute.addChildren([
                    foodsIndexRoute,
                    foodsRoute,
                    viewFoodRoute,
                    newFoodRoute,
                    editFoodRoute,
                    SubmitFoodRoute,
                ]),
                foodsDeletedLayoutRoute.addChildren([foodsDeletedRoute]),
                usersLayoutRoute.addChildren([usersProfileRoute]),
                speakEasyLayoutRoute.addChildren([speakEasyRoute, newTopicRoute]),
            ]),
            authAdminRoute.addChildren([
                adminLayoutRoute.addChildren([
                    adminCategoriesRoute,
                    adminUsersRoute,
                    adminSocialMediaRoute,
                    adminUnitsRoute,
                    adminRegisterRoute,
                    adminDeletionLogsRoute,
                    adminLoginHistoryRoute,
                ]),
            ]),
        ]),
    ]),
    notFoundRoute,
]);

export const router = createRouter({
    routeTree,

    defaultPendingMinMs: 0,
    defaultErrorComponent: GeneralError,
});

declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router;
    }
}
