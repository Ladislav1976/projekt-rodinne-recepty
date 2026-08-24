import { useState, useEffect } from 'react';
import axios from '../api/axios';

const CSFR_URL = 'csrf-cookie';
export default function CSRFToken() {
    const [csrfToken, setCsrfToken] = useState<string | null>(null);

    const getCookie = (name: string): string | null => {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            let cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                let cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === name + '=') {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }

        return cookieValue;
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                await axios.get(CSFR_URL);
            } catch (err) {
                console.error(err);
            }
        };

        fetchData();
        setCsrfToken(getCookie('csrftoken'));
    }, []);

    return <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken ?? ''} />;
}
