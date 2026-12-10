<script>
    import { onMount } from "svelte";
    import { Router, Route } from "svelte-routing";
    import { authStore } from "./stores/authStore.js";
    import Library from "./pages/Library/Library.svelte";
    import Practice from "./pages/Practice/Practice.svelte";
    import Login from "./pages/Login/Login.svelte";
    import Signup from "./pages/Signup/Signup.svelte";
    import ProtectedRoute from "./components/ProtectedRoute.svelte";
    import Redirect from "./components/Redirect.svelte";
    import Navbar from "./components/Navbar.svelte";

    const url = "";

    onMount(() => {
        authStore.initializeAuth();
    });
</script>

<Router {url}>
    <main>
        <h1>MusicBite</h1>
        <p>Turn music practice into manageable bites</p>

        {#if $authStore.status === "initializing"}
            <p>Checking session...</p>
        {:else if $authStore.status === "error"}
            <p>{$authStore.errorMessage}</p>
            <button onclick={() => authStore.initializeAuth()}> Retry </button>
        {:else}
            <Navbar />

            <Route path="/">
                <Redirect
                    to={$authStore.status === "authenticated"
                        ? "/library"
                        : "/login"}
                />
            </Route>

            <Route path="/login">
                {#if $authStore.status === "authenticated"}
                    <Redirect to="/library" />
                {:else}
                    <Login />
                {/if}
            </Route>

            <Route path="/signup">
                {#if $authStore.status === "authenticated"}
                    <Redirect to="/library" />
                {:else}
                    <Signup />
                {/if}
            </Route>

            <Route path="/library">
                <ProtectedRoute>
                    <Library />
                </ProtectedRoute>
            </Route>

            <Route path="/practice/:id" let:params>
                <ProtectedRoute>
                    {#key params.id}
                        <Practice trackId={params.id} />
                    {/key}
                </ProtectedRoute>
            </Route>

            <Route path="*">
                <Redirect
                    to={$authStore.status === "authenticated"
                        ? "/library"
                        : "/login"}
                />
            </Route>
        {/if}
    </main>
</Router>
