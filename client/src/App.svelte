<script>
    import { onMount } from 'svelte';
    import { authStore } from './stores/authStore.js';
    import Library from './pages/Library/Library.svelte';

    onMount(() => {
        authStore.initializeAuth();
    });
</script>

<main>
    <h1>MusicBite</h1>
    <p>Turn music practice into manageable bites</p>

    {#if $authStore.status === 'initializing'}
        <p>Checking session...</p>
    {:else if $authStore.status === 'authenticated'}
        <Library />
    {:else if $authStore.status === 'unauthenticated'}
        <p>Please log in</p>
    {:else if $authStore.status === 'error'}
        <p>{$authStore.errorMessage}</p>
        <button onclick={() => authStore.initializeAuth()}>
            Retry
        </button>
    {/if}
</main>
