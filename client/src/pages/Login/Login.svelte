<script>
    import { Link, navigate } from 'svelte-routing';
    import { authStore } from '../../stores/authStore.js';

    let email = $state('');
    let password = $state('');
    let isLoading = $state(false);
    let errorMessage = $state('');

    async function handleLogin(event) {
        event.preventDefault();

        if (isLoading) {
            return;
        }

        isLoading = true;
        errorMessage = '';

        try {
            await authStore.login(email, password);
            navigate('/library', { replace: true });
        } catch (error) {
            errorMessage = error.message;
        } finally {
            isLoading = false;
        }
    }
</script>

<h2>Login</h2>

<form onsubmit={handleLogin}>
    <div>
        <label for="email">Email</label>
        <input
            id="email"
            type="email"
            bind:value={email}
            autocomplete="email"
            required
        />
    </div>

    <div>
        <label for="password">Password</label>
        <input
            id="password"
            type="password"
            bind:value={password}
            autocomplete="current-password"
            required
        />
    </div>

    {#if errorMessage}
        <p role="alert">{errorMessage}</p>
    {/if}

    <button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging in...' : 'Log in'}
    </button>
</form>

<p>Don't have an account? <Link to="/signup">Sign up</Link></p>
