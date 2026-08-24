// refreshToken.ts
import api from '../api/axios';

export async function refreshToken(signal?: AbortSignal) {
    try {
        const response = await api.post('token-refresh', {}, { signal });

        return {
            accessToken: response.data.access.access,
            csrfToken: response.headers['x-csrftoken'],
            userRes: response.data.user,
        };
    } catch {
        return null;
    }
}
