import axios from "axios";
import { cookies } from "next/headers";
import { keysToCamel, keysToSnake } from "@/lib/utils/naming-conventions";

export const serverApi = axios.create({
    baseURL: process.env.NEXT_PRIVATE_API_URL,
    withCredentials: true,
});

serverApi.interceptors.request.use(async (config) => {
    try {
        const cookieStore = await cookies();
        const cookieString = cookieStore.toString();

        if (cookieString) {
            config.headers.Cookie = cookieString;
        }
    } catch (error) {
        // We are likely outside a request scope (e.g., generateStaticParams)
        // In this case, we just proceed without attaching cookies.
    }

    return config;
});

/**
 * NAMING CONVENTION INTERCEPTORS (ACL)
 * 
 * Auto-converts response keys from snake_case to camelCase
 * and request keys from camelCase to snake_case.
 */
serverApi.interceptors.response.use((response) => {
    if (response.data) {
        response.data = keysToCamel(response.data);
    }
    return response;
});

serverApi.interceptors.request.use((config) => {
    if (config.data && !(config.data instanceof FormData)) {
        config.data = keysToSnake(config.data);
    }
    if (config.params) {
        config.params = keysToSnake(config.params);
    }
    return config;
});
