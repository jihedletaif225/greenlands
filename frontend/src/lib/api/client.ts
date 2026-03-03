import axios from "axios";
import { keysToCamel, keysToSnake } from "@/lib/utils/naming-conventions";

export const clientApi = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || "/api/v1",
    withCredentials: true,
});

/**
 * NAMING CONVENTION INTERCEPTORS (ACL)
 * 
 * Auto-converts response keys from snake_case to camelCase
 * and request keys from camelCase to snake_case.
 */
clientApi.interceptors.response.use((response) => {
    if (response.data) {
        response.data = keysToCamel(response.data);
    }
    return response;
});

clientApi.interceptors.request.use((config) => {
    if (config.data && !(config.data instanceof FormData)) {
        config.data = keysToSnake(config.data);
    }
    if (config.params) {
        config.params = keysToSnake(config.params);
    }
    return config;
});
