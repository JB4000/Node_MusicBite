<script>
    import { onMount } from "svelte";
    import { fetchGet } from "../../util/fetch.js";
    import { authStore } from "../../stores/authStore.js";

    let tracks = $state([]);
    let isLoading = $state(true);
    let errorMessage = $state("");

    onMount(async () => {
        try {
            const result = await fetchGet("/api/tracks");
            tracks = result.data;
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

<h2>Tracks</h2>

{#if isLoading}
    <p>Loading tracks...</p>
{:else if errorMessage}
    <p>{errorMessage}</p>
{:else if tracks.length === 0}
    <p>No tracks found</p>
{:else}
    {#each tracks as track (track.id)}
        <h3>{track.title}</h3>
        <p>{track.artist}</p>
    {/each}
{/if}
