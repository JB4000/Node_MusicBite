<script>
    import { Link, navigate } from 'svelte-routing';
    import { authStore } from '../../stores/authStore.js';

    let email = $state('');
    let password = $state('');
    let confirmPassword = $state('');
    let isLoading = $state(false);
    let errorMessage = $state('');

    async function handleSignup(event) {
        event.preventDefault();

        if (isLoading) {
            return;
        }

        errorMessage = '';

        if (password !== confirmPassword) {
            errorMessage = 'Passwords do not match';
            return;
        }

        isLoading = true;

        try {
            await authStore.signup(email, password);
            navigate('/library', { replace: true });
        } catch (error) {
            errorMessage = error.message;
        } finally {
            isLoading = false;
        }
    }
</script>

<h2>Signup</h2>

<form onsubmit={handleSignup}>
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
            autocomplete="new-password"
            minlength="8"
            required
        />
    </div>

    <div>
        <label for="confirmPassword">Confirm password</label>
        <input
            id="confirmPassword"
            type="password"
            bind:value={confirmPassword}
            autocomplete="new-password"
            required
        />
    </div>

    {#if errorMessage}
        <p role="alert">{errorMessage}</p>
    {/if}

    <button type="submit" disabled={isLoading}>
        {isLoading ? 'Signing up...' : 'Sign up'}
    </button>
</form>

<p>Already have an account? <Link to="/login">Log in</Link></p>
