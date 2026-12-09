<script>
    import { navigate } from 'svelte-routing';
    import { authStore } from '../stores/authStore.js';

    let { children } = $props();

    $effect(() => {
        if ($authStore.status === 'unauthenticated') {
            navigate('/login', { replace: true });
        }
    });
</script>

{#if $authStore.status === 'authenticated'}
    {@render children()}
{/if}
