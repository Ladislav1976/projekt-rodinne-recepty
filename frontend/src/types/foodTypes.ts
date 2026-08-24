import { ChangeEvent, Dispatch, ReactNode, SetStateAction } from 'react';
import { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
export interface IDeletable {
    id: number | string;
    statusDelete?: boolean;
}

export interface IIngredient {
    id: number | string;
    ingredient: string;
}
export interface IUnit {
    id: number;
    unit: string;
    position: number;
    zeroAllowed: boolean;
}

export interface ITopic {
    id: number;
    author: number;
    topic: string;
    recipe?: number;
    recipe_name?: string;
}

export interface ISocMedia {
    id: number;
    social_media: string;
    position: number;
}
export interface IIngredients {
    id: number | string;
    ingredientName: IIngredient;
    quantity: number;
    units: IUnit;
    position: number;
    statusDelete: boolean;
    deleted_at?: string | null;
    is_deleted?: boolean;
}

export type TIngredientsWithStatus = IIngredients & {
    statusDelete: boolean;
};
export interface IGroup {
    deleted_at: string | null;
    groupName: string;
    id: number | string;
    ingredients: IIngredients[] | TIngredientsWithStatus[];
    is_deleted: boolean;
    position: number;
}

export type TGroupWithStatus = IGroup & {
    statusDelete: boolean;
};

export interface IStep {
    deleted_at?: string | null;
    step: string;
    id: number | string;
    is_deleted?: boolean;
    position?: number;
}

export type TStepWithStatus = IStep & {
    statusDelete: boolean;
};

export interface IUrlWithStatus {
    deleted_at?: string | null;
    urlName: string;
    url: string;
    id: number | string;
    is_deleted?: boolean;
    position?: number;
    statusDelete?: boolean;
}

export interface IBaseTag {
    id: number;
    foodTag: string;
}
export interface ITag extends IBaseTag {
    email?: string;
    searchTag?: string;
    deleted?: boolean;
}

export interface IResults {
    id: number;
    data: { id: number; [key: string]: any };
    status: number;
}

export interface IPutData {
    id: number | string;
    imageForm: FormData;
}

export interface ISocMedia {
    id: number;
    social_media: string;
    position: number;
}

export interface ISetSocMedia {
    platform: number | null;
    url_platform: string;
    isDeleted: boolean;
}

export interface IUserDetails {
    avatar: string;
    email: string;
    first_name: string;
    foods_count: number;
    id: number;
    is_active: boolean;
    is_superuser: boolean;
    last_name: string;
    role: string;
    upload_folder: string;
    available_social_media: ISocMedia[];
}
export interface IFoodTag {
    id: number;
    foodTag: string;
    group: number;
}
export interface ITopicDetails {
    author: IUserDetails;
    date: string;
    id: number;
    recipe: number;
    recipe_name: string;
    topic: string;
    foodTags: IFoodTag[];
}

export interface IDeletionLogs {
    id: number;
    is_successful: boolean;
    date_executed: string;
    foods_deleted: number;
    images_deleted: number;
    ingredients_groups_deleted: number;
    ingredients_deleted: number;
    steps_deleted: number;
    urls_deleted: number;
    total_freed_space: string;
    details: string;
}

export interface ILoginHistory {
    id: number;
    user: boolean;
    email: string;
    first_name: number;
    last_name: number;
    login_time: string;
    action: string;
    is_successful: boolean;
    details: string;
    ip_address: string;
    user_agent: string;
    browser: string;
    os: string;
    device: string;
    target_first_name: string;
    target_last_name: string;
    target_email: string;
}

export interface ILoginHistoryDownload {
    results: ILoginHistory[];
    usersQf: IUserDetails[];
    activities: ActivityItem[];
    next: string;
    previous: string;
    current: string;
    FirstItemsOnPage: number;
    LastItemsOnPage: number;
    TotalItems: number;
    TotalNumOfPages: number;
    available_dates: YearItem[];
}

interface MonthItem {
    month: number;
    weeks: number[];
}

interface YearItem {
    year: number;
    months: MonthItem[];
}
interface DeletionLogs {
    year: number;
    month: number;
}

export interface LeftSidebarDeletionLogsProps {
    itemsQf: {
        available_dates?: DeletionLogs[];
    };
    searchParams: any;
    updateSearch: (to: string, newParams: any) => void;
    setToggle: (flag: boolean) => void;
    toggle: boolean;
}
interface ActivityItem {
    value: string;
    label: string;
}
export interface LeftSidebarHistoryLoginProps {
    loginHisQf: {
        available_dates: YearItem[];
        usersQf: IUserDetails[];
        activities: ActivityItem[];
    };
    usersInclSuperuserQf: UseInfiniteQueryResult<InfiniteData<IUsersInclSuperuserPages>, Error>;
    searchParams: any;
    updateSearch: (to: string, newParams: any) => void;
    setToggle: (flag: boolean) => void;
    toggle: boolean;
    userSearch?: string;
    setUserSearch?: Dispatch<SetStateAction<string>>;
    isSearchingUser?: boolean;
}

export interface LeftSidebarUsersProps {
    itemsQf?: UseInfiniteQueryResult<InfiniteData<IUsersExSuperuserPages>, Error>;
    searchParams: any;
    updateSearch: (to: string, newParams: any) => void;
    setToggle: (flag: boolean) => void;
    toggle: boolean;
    userSearch?: string;
    setUserSearch?: Dispatch<SetStateAction<string>>;
    isSearchingUser?: boolean;
}

export interface IUserForm {
    id: number;
    email: string;
    role: string;
    is_active: boolean;
    first_name: string;
    last_name: string;
}
export type TUserWithStatus = IUserDetails & {
    statusDelete?: boolean;
};

export interface IImage {
    deleted_at?: string | null;
    is_deleted?: boolean;
    food?: number;
    id: number | string;
    image: string;
    position: number;
    upload_folder?: string;
}

export type TImageWIthStatus = IImage & {
    statusDelete?: boolean;
    imageForBackEnd: File;
};

export type TImageUpload = Omit<TImageWIthStatus, 'deleted_at' | 'is_deleted'>;
export interface IFoodTags {
    foodTag: string;
    group?: number;
    id: number;
    label?: string;
}
export interface IFoodTagWithStatus extends IFoodTags {
    statusDelete: boolean;
}

export interface IFoodTagWithQuantity extends IFoodTags {
    quantity?: number;
    email?: string;
    orderTag?: string;
}
export type TAnyTag = IBaseTag & Partial<ITag> & Partial<IUserDetails>;

export type TFilterTag = ITag | IUserDetails;

export interface ITagGroup {
    id: number;
    groupName: string;
    tags: IFoodTags[];
    foodTag?: string;
}

export interface IOrderingTags {
    id?: number;
    label: string;
    foodTag: string;
    icon: ReactNode;
}
export interface IOrderingGroups {
    groupName: string;
    tags: IOrderingTags[] | IUserDetails[];
}

export interface ITagGroupWithQuantity extends Omit<ITagGroup, 'tags'> {
    quantity?: number;
    tags: IFoodTagWithQuantity[];
}

export interface IFoodTagsContainer {
    tag_name: string;
    tag_num: number;
}
export interface IFood {
    id: number;
    date: string;
    deleted_at?: string | null;
    foodTags: TAnyTag[];
    images: IImage[];
    ingredientsGroup: IGroup[];
    is_deleted?: boolean;
    name: string;
    search_name: string;
    steps: IStep[];
    urls: IUrlWithStatus[];
    user: number;
    user_details: IUserDetails;
}

export interface IFoodFormatted {
    id: number;
    date: string;
    deleted_at?: string | null;
    tags: TAnyTag[];
    images: TImageWIthStatus[];
    ingredientsGroup: TGroupWithStatus[];
    is_deleted?: boolean;
    name: string;
    steps: TStepWithStatus[];
    urls: IUrlWithStatus[];
    user: TUserWithStatus;
    userCont: IUserDetails;
    tagGroupQf: ITagGroup[];
    unitsQf: IUnit[];
}

export interface IFoodFromFoodsQf {
    id: number;
    date: string;
    name: string;
    foodTags: IFoodTags[];
    user: IUserDetails;
    thumbnail_url: string;
    is_deleted: boolean;
}

export interface IDeletionLogs {
    id: number;
    date_executed: string;
    is_successful: boolean;
    foods_deleted: number;
    images_deleted: number;
    ingredients_groups_deleted: number;
    ingredients_deleted: number;
    steps_deleted: number;
    urls_deleted: number;
    total_freed_space: string;
    details: string;
}

export interface IngredientGroupProps {
    unitQf: IUnit[];
    group: TGroupWithStatus;
    [key: string]: any;
    index: number;
    markIngredientAsDeleted?: (group: TGroupWithStatus, ing: TIngredientsWithStatus) => void;
    addToIngredientList?: (
        group: TGroupWithStatus,
        quantity: number,
        unit: IUnit,
        ing: IIngredient
    ) => void;
    component: string;
    ingredientMove?: (group: TGroupWithStatus, move: number, ing: TIngredientsWithStatus) => void;
    ingredientsGroupMove?: (group: TGroupWithStatus, move: number) => void;
    markIngGroupAsDeleted?: (ing: TGroupWithStatus) => void;
    handleSetModalErrorMissing?: (message: string) => void;
    updateIngNameInIngredientsList?: (group: TGroupWithStatus, groupName: string) => void;
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId: number | null;
    showMessage: (message: string, isError: boolean) => void;
    setIsSaving: (flag: boolean) => void;
}

export interface IngredientInputProps {
    addToIngredientList?: (
        group: TGroupWithStatus,
        quantity: number,
        unit: IUnit,
        ing: IIngredient
    ) => void;
    addIngGroupToIngredientList?: (group: string) => void;
    updateIngNameInIngredientsList?: (group: TGroupWithStatus, groupName: string) => void;
    ingredientMove?: (group: TGroupWithStatus, move: number, ing: TIngredientsWithStatus) => void;
    ingredientsGroupMove?: (group: TGroupWithStatus, move: number) => void;
    ingredientsList: TGroupWithStatus[];
    handleSetModalErrorMissing?: (message: string) => void;
    markIngredientAsDeleted?: (group: TGroupWithStatus, ing: TIngredientsWithStatus) => void;
    markIngGroupAsDeleted?: (ing: TGroupWithStatus) => void;
    component: string;
    unitsDw: IUnit[];
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId?: number | null;
    showMessage?: (message: string, isError: boolean) => void;
    setIsSaving?: (flag: boolean) => void;
}

export interface StepsInputProps {
    stepsList: TStepWithStatus[];
    component: string;
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId?: number | null;
    showMessage?: (message: string, isError: boolean) => void;
    setIsSaving?: (flag: boolean) => void;
    stepMove?: (move: number, step: TStepWithStatus) => void;
    handleAddStep?: (step: TStepWithStatus, stepsList: TStepWithStatus[]) => void;
    updateStepList?: (step: TStepWithStatus) => void;
    markStepAsDeleted?: (step: TStepWithStatus) => void;
    handleSetModalErrorMissing?: (message: string) => void;
}

export interface StepsProps {
    step: TStepWithStatus;
    index: number;
    [key: string]: any;
    updateStepList?: (step: TStepWithStatus) => void;
    handleStepDelete: (step: TStepWithStatus) => void;
    stepMove?: (move: number, step: TStepWithStatus) => void;
    component: string;
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId: number | null;
    showMessage: (message: string, isError: boolean) => void;
    setIsSaving: (flag: boolean) => void;
}

export interface UrlsInputProps {
    urlList: IUrlWithStatus[];
    component: string;
    deleteUrl?: (url: IUrlWithStatus) => void;
    updateUrlList?: (url: IUrlWithStatus) => void;
    handleAddUrl?: (url: IUrlWithStatus, urlList: IUrlWithStatus[]) => void;
    handleSetModalErrorMissing?: (message: string) => void;
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId?: number | null;
    showMessage?: (message: string, isError: boolean) => void;
    setIsSaving?: (flag: boolean) => void;
}

export interface UrlProps {
    url: IUrlWithStatus;
    [key: string]: any;
    index: number;
    urlList: IUrlWithStatus[];
    component: string;
    handleUrlDelete: (url: IUrlWithStatus) => void;
    updateUrlList?: (url: IUrlWithStatus) => void;
    is_deleted?: boolean;
    deleted_at?: string | null;
    foodId: number | null;
    showMessage: (message: string, isError: boolean) => void;
    setIsSaving: (flag: boolean) => void;
}
export interface IUsersExSuperuserPages {
    results: IUserDetails[];
    next: string;
    previous: string;
    current: string;
    currentPage: number;
    FirstItemsOnPage: number;
    LastItemsOnPage: number;
    TotalItems: number;
    TotalNumOfPages: number;
}

export interface IUsersInclSuperuserPages {
    results: IUserDetails[];
    next: string;
    previous: string;
    current: string;
    currentPage: number;
    FirstItemsOnPage: number;
    LastItemsOnPage: number;
    TotalItems: number;
    TotalNumOfPages: number;
    activities: ActivityItem[];
}

export interface IUsersDownload {
    pages: IUsersExSuperuserPages[];
}

export interface LeftSidebarProps {
    onFoodTagSet: Set<TAnyTag>;
    handleAddTagToFoodTagsList: (tag: ITag) => void;
    foodTagsContainer?: IFoodTagsContainer[];
    orderingHandler?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    component: string;
    toggle: boolean;
    setToggle: (flag: boolean) => void;
    users?: UseInfiniteQueryResult<InfiniteData<IUsersExSuperuserPages>, Error>;
    tagGroups: ITagGroup[];
    total_foods_count?: number;
    userSearch?: string;
    setUserSearch?: Dispatch<SetStateAction<string>>;
    isSearchingUser?: boolean;
}

export interface FilterCategoryProps {
    type: string;
    tag: ITagGroupWithQuantity | ITagGroup | IOrderingGroups;
    [key: string]: any;
    index1?: number;
    handleAddTagToFoodTagsList: (tag: ITag) => void;
    foodTagsContainer?: IFoodTagsContainer[];
    filterTagListArray: TAnyTag[] | { foodTag: string }[];
    component: string;
    tagList?: ITagGroupWithQuantity[] | ITagGroup[] | IOrderingGroups;
}
export interface FilterOptionProps {
    open: boolean;
    [key: string]: any;
    tag: IFoodTagWithQuantity | IFoodTags | IOrderingTags | IUserDetails;
    type: string;
    index2: number;
    index1: number;
    handleFilterTagListArray: (tag: IFoodTagWithQuantity) => void;
    handleAddTagToFoodTagsList: (tag: ITag) => void;
    foodTagsContainer: IFoodTagsContainer[];
    component: string;
    tagList?: ITagGroupWithQuantity[] | ITagGroup[] | IOrderingGroups;
    filterTagListArray: TAnyTag[] | { foodTag: string }[];
}
export interface IFoodsFormatted {
    FirstItemsOnPage: number;
    LastItemsOnPage: number;
    TotalItems: number;
    TotalNumOfPages: number;
    current: string;
    currentPage: number;
    img_list: number[];
    next: string;
    previous: string;
    results: IFoodFromFoodsQf[];
    tagGroupQf: ITagGroup[];
    tagsQf: IFoodTags[];
    tags_list: IFoodTagsContainer[];
    total_foods_count: number;
    usersQf: IUserDetails[];
}

export interface ITopicsFormatted {
    FirstItemsOnPage: number;
    LastItemsOnPage: number;
    TotalItems: number;
    TotalNumOfPages: number;
    current: string;
    currentPage: number;
    img_list: number[];
    next: string;
    previous: string;
    results: ITopicDetails[];
    tagGroupQf: ITagGroup[];
    tagsQf: IFoodTags[];
    tags_list: IFoodTagsContainer[];
    total_foods_count: number;
    usersQf: IUserDetails[];
}
export interface FoodItemListProps {
    foods: IFoodFromFoodsQf[];
    filterTagList: Set<TAnyTag>;
    location: any;
    pageSizeChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    pageChange: (newPage: number) => void;
    page: number;
    pageSize: number | null;
    foodsQf: IFoodsFormatted;
    isMobile: boolean;
    handleImgLoader: () => void;
    handleNavToFood: (to: number) => void;
}

export interface PaginationPanelProps {
    pageChange: (newPage: number) => void;
    page: number;
    isMobile: boolean;
    itemsQf: any;
    pageSizeChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    pageSize: number | null;
}

export interface FoodItemProps {
    food: IFoodFromFoodsQf;
    [key: string]: any;
    handleImgLoader: () => void;
    location: any;
}

export interface ImageProps {
    imageURLs: TImageWIthStatus[];
    markImageAsDeleted?: (image: TImageWIthStatus) => void;
    setModalFlag: (flag: boolean) => void;
    handleImageSelect: (selectedImage: TImageWIthStatus) => void;
    handleImageChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleImgLoader: () => void;
    component: string;
    deleted_at?: string | null;
    is_deleted?: boolean;
    foodId?: number | null;
    showMessage?: (message: string, isError: boolean) => void;
    setIsSaving?: (flag: boolean) => void;
}

export interface ImgProps {
    setImgLoader: (flag: number) => void;
    [key: string]: any;
    image: TImageWIthStatus;
    imageURLs: TImageWIthStatus[];
    uploader: (image: TImageWIthStatus) => void;
    component: string;
    markImageAsDeleted: (image: TImageWIthStatus) => void;
    handleImgLoader: () => void;
    deleted_at: string | null;
    is_deleted: boolean;
    foodId: number | null;
    showMessage: (message: string, isError: boolean) => void;
    setIsSaving: (flag: boolean) => void;
}

export interface MenuToggleProps {
    toggle: boolean;
    setToggle: (tg: boolean) => void;
}

export interface PageButtonProps {
    [key: string]: any;
    pg: number;
    page: number;
    pageChange: (newPage: number) => void;
}
export interface RequireAuthProps {
    allowedRoles: string[];
}

export interface RightSidebarProps {
    toggle: boolean;
    setToggle: Dispatch<SetStateAction<boolean>>;
}

export interface StepInputMobileProps {
    step: string;
    index: number | string;
    handleOnChange: (step: string) => void;
    handleUpdateList: (step: string) => void;
    setModalFlag: Dispatch<SetStateAction<boolean>>;
}

export interface StepMobileProps {
    step: TStepWithStatus;
    index: number | string;
    handleOnChange: (step: string) => void;
    handleUpdateList: (step: TStepWithStatus) => void;
    setModalFlag: Dispatch<SetStateAction<boolean>>;
}

export interface TagProps {
    groups: ITagGroup[];
}

export interface TagInputProps {
    filterTagSet: Set<TAnyTag>;
    searchAddToTagList: (tag: string) => void;
    removeFromTagList: (tag: ITag) => void;
    setModalFlag: Dispatch<SetStateAction<boolean>>;
    isMobile: boolean;
}

export interface UserCardProps {
    [key: string]: any;
    userCard: IUserDetails | undefined;
    closeModal: () => void;
    handleUpdateStatus: (event: React.ChangeEvent<HTMLInputElement>) => void;
    handleUpdateRole: (newRole: string) => void;
    handlePostRole: (event: React.SubmitEvent<HTMLFormElement>) => void;
    status: boolean;
    role: string;
    firstName: string;
    setFirstName: Dispatch<SetStateAction<string>>;
    lastName: string;
    setLastName: Dispatch<SetStateAction<string>>;
}

export interface UserProfileProps {
    userQf: IUserDetails;
    socMediaSet: Set<ISetSocMedia>;
}

export interface LightboxProps {
    imageURLsList: TImageWIthStatus[];
    setImageURLsList: Dispatch<SetStateAction<TImageWIthStatus[]>>;
    closeModal: () => void;
    handleImageSelect: (selectedImage: TImageWIthStatus) => void;
    getPosition: (elementToFind: number | string, arrayElements: IDeletable[]) => number | null;
    isVisibleEdit: boolean;
    setIsVisibleEdit: Dispatch<SetStateAction<boolean>>;
    imagePosition: number;
    setImagePosition: Dispatch<SetStateAction<number>>;
    imageURLsUpdater?: (imageURLsList: TImageWIthStatus[]) => void;
    component: string;
}

export interface MessageProps {
    item: string;
    isError: boolean;
    setModalFlag: Dispatch<SetStateAction<boolean>>;
}

export interface ConfirmProps {
    setModalLoadingFlag: Dispatch<SetStateAction<boolean>>;
    setModalDeleteFlag: Dispatch<SetStateAction<boolean>>;

    message: string;
    do: () => void;
    isSaving: boolean;
    setIsSaving: Dispatch<SetStateAction<boolean>>;
    cancel: () => void;
    onCancel: string;
    onConfirm: string;
    isDelete: boolean;
}

export interface FoodProps {}

interface IContainerPartial {
    search: string;
    is_deleted: boolean;
    foodTags: string[];
    user__id__in: string[];
}

interface IContainerSpeakEasyPartial {
    search: string;
    is_deleted: boolean;
    topicTags: string[];
}
export interface IContainerParams {
    ordering: string;
    page_size: number;
    page: number;

    [key: string]: string | number | string[] | boolean | undefined;
}
interface IContainer {
    ordering: string;
    page_size: number;
    page: number;

    [key: string]: string | number | string[] | boolean | undefined;
}
export type TContainer = IContainer & Partial<IContainerPartial>;

export type TContainerSpeakEasy = IContainer & Partial<IContainerSpeakEasyPartial>;

export type TContainerParams = IContainerParams & Partial<IContainerPartial>;

export interface IAuth {
    accessToken: string | null;
    userRes: IUserDetails | null;
    csrfToken: string | null;
}

export interface IFoodSearch {
    page: number;
    page_size: number;
    search?: string;
    ordering: string;
    foodTags?: string;
    user__id__in?: string;
    is_deleted: boolean;
    // selectedId: string | undefined;
}

export interface ISpeakEasySearch {
    page: number;
    page_size: number;
    search?: string;
    ordering: string;
    topicTags?: string;
    is_deleted: boolean;
}

export interface IResetPasswordSearch {
    token: string;
}

export type PaginationPanelForDeletionLogs = {
    page: number;
    page_size: number;
    months: string;
};
export type PaginationPanelForUsers = {
    page: number;
    page_size: number;
};

export type PaginationPanelForLoginHistory = {
    page: number;
    page_size: number;
    weeks: string;
    user?: string;
};

export interface IPanelUserProfile {
    activeTab: string;
    setActiveTab: Dispatch<SetStateAction<string>>;
}
export interface ApiResponse {
    detail: string;
    errors?: any;
    success?: boolean;
}

export interface IChangePassword {
    userQf: IUserDetails;
    setIsSaving: React.Dispatch<React.SetStateAction<boolean>>;
    showMessage: (message: string, isError: boolean, setActiveTab?: () => void) => void;
    handlePswChangeSuccess: (message: string, isError: boolean) => void;
    setModalLoadingFlag: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface IChangeUserProfile {
    userQf: IUserDetails;

    handleSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;

    images: File[];
    imageContainer: {
        image: string;
        imageForBackEnd: File | null;
    };
    handleItemToDelete: (message: string, itemToDelete: string) => void;
    handleResetToOriginal: () => void;
    handleImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    addedSocMedia: number | null;
    setAddedSocMedia: Dispatch<SetStateAction<number | null>>;
    socMediaUrl: string;
    setSocMediaUrl: Dispatch<SetStateAction<string>>;
    handleUploadSocMedia: (social_media: ISetSocMedia) => void;
    socMediaSet: Set<ISetSocMedia>;
    makePlatformToDelete: (platform: ISocMedia) => void;
}
export interface InputAttributes<T> {
    value: T;
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export interface PasswordChangeProps {
    resetOldPwd: () => void;
    resetPwd: () => void;
    resetMatchPwd: () => void;
    setIsSaving: React.Dispatch<React.SetStateAction<boolean>>;
    handlePswChangeSuccess: (message: string, isError: boolean) => void;
}
