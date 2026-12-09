<script>
    import { Link } from 'svelte-routing';
    import { authStore } from '../stores/authStore.js';

    let isLoading = $state(false);
    let errorMessage = $state('');

    async function handleLogout() {
        if (isLoading) {
            return;
        }

        isLoading = true;
        errorMessage = '';

        try {
            await authStore.logout();
        } catch (error) {
            errorMessage = error.message;
        } finally {
            isLoading = false;
        }
    }
</script>

<nav>
    <Link to="/">Home</Link>

    {#if $authStore.status === 'authenticated'}
        <Link to="/library">Library</Link>

        <button onclick={handleLogout} disabled={isLoading}>
            {isLoading ? 'Logging out...' : 'Logout'}
        </button>

        <p>Signed in as {$authStore.user.email}</p>
    {:else if $authStore.status === 'unauthenticated'}
        <Link to="/login">Login</Link>
        <Link to="/signup">Signup</Link>
    {/if}
</nav>

{#if errorMessage}
    <p role="alert">{errorMessage}</p>
{/if}
