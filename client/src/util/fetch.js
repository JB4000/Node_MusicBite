import { get } from 'svelte/store';
import { BASE_URL } from '../stores/environmentVariablesStore.js';

async function handleResponse(response) {
    if (response.status === 204) {
        return;
    }

    let result;

    if (response.headers.get('Content-Type')?.includes('application/json')) {
        result = await response.json();
    }

    if (!response.ok) {
        const error = new Error(
            result?.errorMessage || `HTTP error: ${response.status}`
        );

        error.status = response.status;

        throw error;
    }

    if (result === undefined) {
        throw new Error('Unexpected response format');
    }

    return result;
}

export async function fetchGet(endpoint) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        credentials: 'include'
    });

    return handleResponse(response);
}

export async function fetchPost(endpoint, body) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    return handleResponse(response);
}

export async function fetchPatch(endpoint, body) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    return handleResponse(response);
}

export async function fetchDelete(endpoint) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        method: 'DELETE',
        credentials: 'include'
    });

    return handleResponse(response);
}

export async function fetchFormData(endpoint, formData) {
    const response = await fetch(get(BASE_URL) + endpoint, {
        method: 'POST',
        credentials: 'include',
        body: formData
    });

    return handleResponse(response);
}
