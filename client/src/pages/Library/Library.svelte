<script>
    import { onMount } from "svelte";
    import { Link } from "svelte-routing";
    import io from "socket.io-client";
    import { fetchGet } from "../../util/fetch.js";
    import { authStore } from "../../stores/authStore.js";
    import { BASE_URL } from "../../stores/environmentVariablesStore.js";
    import TrackImport from "../../components/TrackImport.svelte";

    let tracks = $state([]);
    let isLoading = $state(true);
    let errorMessage = $state("");

    function handleTrackImported(track) {
        tracks = [...tracks, track];
    }

    function handleUnauthorized() {
        authStore.setUnauthenticated();
    }

    async function loadTracks() {
        try {
            const result = await fetchGet("/api/tracks");
            tracks = result.data;
            errorMessage = "";
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
            } else {
                errorMessage = error.message;
            }
        } finally {
            isLoading = false;
        }
    }

    onMount(() => {
        loadTracks();

        const socket = io($BASE_URL, {
            withCredentials: true
        });

        return () => {
            socket.disconnect();
        };
    });
</script>

<h2>Tracks</h2>

{#if isLoading}
    <p>Loading tracks...</p>
{:else if errorMessage}
    <p>{errorMessage}</p>
{:else}
    <TrackImport
        onTrackImported={handleTrackImported}
        onUnauthorized={handleUnauthorized}
    />

    {#if tracks.length === 0}
        <p>No tracks found</p>
    {:else}
        {#each tracks as track (track.id)}
            <h3>{track.title}</h3>
            <p>{track.artist}</p>
            <Link to={`/practice/${track.id}`}>Practice</Link>
        {/each}
    {/if}
{/if}
