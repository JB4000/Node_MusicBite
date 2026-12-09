import { writable } from 'svelte/store';
import { fetchGet, fetchPost } from '../util/fetch.js';

function createAuthStore() {
    const { subscribe, set } = writable({
        status: 'initializing',
        user: null,
        errorMessage: null
    });

    function setAuthenticated(user) {
        set({
            status: 'authenticated',
            user: user,
            errorMessage: null
        });
    }

    function setUnauthenticated() {
        set({
            status: 'unauthenticated',
            user: null,
            errorMessage: null
        });
    }

    async function initializeAuth() {
        set({
            status: 'initializing',
            user: null,
            errorMessage: null
        });

        try {
            const result = await fetchGet('/api/auth/me');

            setAuthenticated(result.data);
        } catch (error) {
            if (error.status === 401) {
                setUnauthenticated();
            } else {
                set({
                    status: 'error',
                    user: null,
                    errorMessage: error.message
                });
            }
        }
    }

    async function login(email, password) {
        const result = await fetchPost('/api/auth/login', {
            email,
            password
        });

        setAuthenticated(result.data);
    }

    async function signup(email, password) {
        const result = await fetchPost('/api/auth/signup', {
            email,
            password
        });

        setAuthenticated(result.data);
    }

    async function logout() {
        await fetchPost('/api/auth/logout');

        setUnauthenticated();
    }

    return {
        subscribe,
        initializeAuth,
        login,
        signup,
        logout,
        setUnauthenticated
    };
}

export const authStore = createAuthStore();
