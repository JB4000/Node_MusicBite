import { get } from 'svelte/store';
import { BASE_URL } from '../stores/environmentVariablesStore.js';

export async function fetchGet(endpoint) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        credentials: 'include'
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.errorMessage || `HTTP error: ${response.status}`);
    }

    return result;
}
