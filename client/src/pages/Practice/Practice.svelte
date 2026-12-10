<script>
    import { onMount } from "svelte";
    import { Link } from "svelte-routing";
    import { fetchGet } from "../../util/fetch.js";
    import { authStore } from "../../stores/authStore.js";
    import { BASE_URL } from "../../stores/environmentVariablesStore.js";

    let { trackId } = $props();

    let track = $state(null);
    let isLoading = $state(true);
    let errorMessage = $state("");
    let playbackErrorMessage = $state("");

    function handleAudioError() {
        playbackErrorMessage = "The audio could not be loaded or played.";
    }

    onMount(async () => {
        try {
            const result = await fetchGet(`/api/tracks/${trackId}`);
            track = result.data;
        } catch (error) {
            if (error.status === 401) {
                authStore.setUnauthenticated();
            } else {
                errorMessage = error.message;
            }
        } finally {
            isLoading = false;
        }
    });
</script>

<Link to="/library">Back to Library</Link>

<h2>Practice</h2>

{#if isLoading}
    <p>Loading track...</p>
{:else if errorMessage}
    <p role="alert">{errorMessage}</p>
{:else if track}
    <h3>{track.title}</h3>

    {#if track.artist}
        <p>{track.artist}</p>
    {/if}

    {#if track.description}
        <p>{track.description}</p>
    {/if}

    <audio
        crossorigin="use-credentials"
        src={`${$BASE_URL}/api/tracks/${track.id}/audio`}
        controls
        preload="metadata"
        onerror={handleAudioError}
    ></audio>

    {#if playbackErrorMessage}
        <p role="alert">{playbackErrorMessage}</p>
    {/if}
{/if}
