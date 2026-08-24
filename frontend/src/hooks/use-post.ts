import axios from '../api/axios';
import { AxiosInstance } from 'axios';
import qs from 'qs';
import { IPutData, ISocMedia, IUnit, IUserForm } from '../types/foodTypes';
import Cookies from 'js-cookie';

export async function createRestoreStep(
    axiosPrivate: AxiosInstance,
    step: { id: number | string; deleted_at?: string | null }
) {
    return axiosPrivate.patch(`steps-restore/${step.id}/`, step);
}

export async function createDeleteTag(axiosPrivate: AxiosInstance, tag: { id: number }) {
    return axiosPrivate.delete(`foodTags/${tag.id}/`);
}
export async function createDeleteGroup(axiosPrivate: AxiosInstance, group: { id: number }) {
    return axiosPrivate.delete(`tagGroups/${group.id}/`);
}

export async function createDeleteUnit(axiosPrivate: AxiosInstance, unit: { id: number }) {
    return axiosPrivate.delete(`unit/${unit.id}/`);
}

export async function createDeleteSocMedia(axiosPrivate: AxiosInstance, socMedia: { id: number }) {
    return axiosPrivate.delete(`soc-media/${socMedia.id}/`);
}
export async function createRestoreUrl(
    axiosPrivate: AxiosInstance,
    url: { id: number | string; deleted_at?: string | null }
) {
    return axiosPrivate.patch(`url-restore/${url.id}/`, url);
}
export async function createPostUnit(
    axiosPrivate: AxiosInstance,
    { unit, zeroAllowed }: { unit: string; zeroAllowed: boolean }
) {
    return axiosPrivate.post('unit/', {
        unit,
        zeroAllowed,
    });
}

export async function createPostTopic(
    axiosPrivate: AxiosInstance,
    topic: string,
    message: string,
    foodTags: number[]
) {
    return axiosPrivate.post('topics/', {
        topic,
        message,
        foodTags,
    });
}

export async function createPostSocMedia(
    axiosPrivate: AxiosInstance,
    { social_media }: { social_media: string }
) {
    return axiosPrivate.post('soc-media/', {
        social_media,
    });
}

export async function createPostFoodTag(
    axiosPrivate: AxiosInstance,
    foodTag: { group: string; foodTag: string }
) {
    return axiosPrivate.post('foodTags/', foodTag);
}

export async function createPostTagGroup(
    axiosPrivate: AxiosInstance,
    tagGroup: { groupName: string }
) {
    return axiosPrivate.post('tagGroups/', tagGroup);
}

export async function createRestoreIngGroup(
    axiosPrivate: AxiosInstance,
    group: { id: number | string; is_deleted?: boolean; deleted_at?: string | null }
) {
    return axiosPrivate.patch(`ingredients-group-restore/${group.id}/`, group);
}

export async function createPostFood(
    axiosPrivate: AxiosInstance,
    food: {
        name: string;
        date: string;
        foodTags: number[];
        user: number;
        steps: { step: string; position: number }[];
        urls: { url: string; urlName: string }[];
        ingredientsGroup: any[];
    }
) {
    return axiosPrivate.post('foods/', food, {
        headers: { 'Content-Type': 'application/json' },
        withCredentials: true,
    });
}
export async function createRestoreFood(
    axiosPrivate: AxiosInstance,
    id: { id: number },
    param: { is_deleted: boolean }
) {
    const searchParams = param instanceof URLSearchParams ? Object.fromEntries(param) : param;

    return await axiosPrivate.post(
        `foods/${id.id}/restore/`,
        {},
        {
            params: searchParams,
            paramsSerializer: (params) => {
                return qs.stringify(params, { arrayFormat: 'repeat' });
            },
            headers: { 'Content-Type': 'application/json' },
            withCredentials: true,
        }
    );
}
export async function createRegisterNewAccount(
    axiosPrivate: AxiosInstance,
    register: {
        first_name: string;
        last_name: string;
        email: string;
    }
) {
    return axiosPrivate.post('register', register, {
        headers: { 'Content-Type': 'application/json' },
        withCredentials: true,
    });
}
export async function createPostLogin(login: { email: string; password: string }) {
    return axios.post('login', login, {
        headers: { 'Content-Type': 'application/json' },
        withCredentials: true,
    });
}

export async function createPostLogout(
    axiosPrivate: AxiosInstance,
    controller: AbortController,
    logout: { email: string }
) {
    return axiosPrivate.post('logout', logout, {
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': Cookies.get('csrftoken') },
        withCredentials: true,
        signal: controller.signal,
    });
}

export async function createPostPasswordChange(
    axiosPrivate: AxiosInstance,
    pswChange: {
        old_password: string;
        password: string;
        confirm_password: string;
    }
) {
    return axiosPrivate.post('change-password', pswChange, {
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': Cookies.get('csrftoken') },
        withCredentials: true,
    });
}

export async function createPutFood(
    axiosPrivate: AxiosInstance,
    food: {
        id: number;
        name: string;
        date: string;
        foodTags: number[];
        user: number;
        steps: { step: string; position: number }[];
        urls: { url: string; urlName: string }[];
        ingredientsGroup: any[];
    }
) {
    return axiosPrivate.put(`foods/${food.id}/`, food);
}

export async function createDeleteFood(
    axiosPrivate: AxiosInstance,
    food: { id: number | string; deleted_at?: string | null }
) {
    return axiosPrivate.delete(`foods/${food.id}/`);
}

export async function createPostImageFood(axiosPrivate: AxiosInstance, formdata: FormData) {
    return axiosPrivate.post('image/', formdata, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
}

export async function createPutImageFood(
    axiosPrivate: AxiosInstance,
    putFormdata: IPutData,
    controller: AbortController
) {
    return axiosPrivate.patch(`image/${putFormdata.id}/`, putFormdata.imageForm, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
        signal: controller.signal,
    });
}

export async function createRestoreImageFood(
    axiosPrivate: AxiosInstance,
    putFormdata: { id: number | string; imageForm: FormData },
    controller: AbortController
) {
    return axiosPrivate.patch(`image-restore/${putFormdata.id}/`, putFormdata.imageForm, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
        signal: controller.signal,
    });
}

export async function createDeleteImageFood(axiosPrivate: AxiosInstance, formdata: IPutData) {
    return await axiosPrivate.delete(`image/${formdata.id}/`);
}

export async function createPutUnits(
    axiosPrivate: AxiosInstance,
    controller: AbortController,
    units: IUnit[]
) {
    return axiosPrivate.put(`unit/update_positions/`, units, { signal: controller.signal });
}

export async function createPutSocMedia(
    axiosPrivate: AxiosInstance,
    controller: AbortController,
    social_media: ISocMedia[]
) {
    return axiosPrivate.put(`soc-media/update_positions/`, social_media, {
        signal: controller.signal,
    });
}

export async function createPutUser(
    axiosPrivate: AxiosInstance,
    controller: AbortController,
    user: { id: number; userForm: FormData | IUserForm }
) {
    return axiosPrivate.patch(`users-complete/${user.id}/`, user.userForm, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
        signal: controller.signal,
    });
}
