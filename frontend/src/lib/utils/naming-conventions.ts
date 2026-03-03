/**
 * UTILS: NAMING CONVENTIONS
 * 
 * Utility functions to convert between snake_case and camelCase.
 * Primarily used in Axios interceptors for automated DTO <-> Domain mapping.
 */

export type CaseTransformTarget = Record<string, any> | any[];

/**
 * Convert a string from snake_case to camelCase
 */
export function snakeToCamel(s: string): string {
    return s.replace(/(_\w)/g, (m) => m[1].toUpperCase());
}

/**
 * Convert a string from camelCase to snake_case
 */
export function camelToSnake(s: string): string {
    return s.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Recursively convert all keys in an object/array from snake_case to camelCase
 */
export function keysToCamel(data: any): any {
    if (Array.isArray(data)) {
        return data.map((v) => keysToCamel(v));
    } else if (data !== null && typeof data === 'object' && data.constructor === Object) {
        return Object.keys(data).reduce(
            (result, key) => ({
                ...result,
                [snakeToCamel(key)]: keysToCamel(data[key]),
            }),
            {}
        );
    }
    return data;
}

/**
 * Recursively convert all keys in an object/array from camelCase to snake_case
 */
export function keysToSnake(data: any): any {
    if (Array.isArray(data)) {
        return data.map((v) => keysToSnake(v));
    } else if (data !== null && typeof data === 'object' && data.constructor === Object) {
        return Object.keys(data).reduce(
            (result, key) => ({
                ...result,
                [camelToSnake(key)]: keysToSnake(data[key]),
            }),
            {}
        );
    }
    return data;
}
