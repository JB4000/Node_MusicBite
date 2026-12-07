<script>
    import { onMount } from 'svelte';
    import { fetchGet } from './util/fetch.js';

    let tracks = $state([]);
    let isLoading = $state(true);
    let errorMessage = $state('');

    onMount(async () => {
        try {
            const result = await fetchGet('/api/tracks');
            tracks = result.data;
        } catch (error) {
            errorMessage = error.message;
        } finally {
            isLoading = false;
        }
    });
</script>

<main>
    <h1>MusicBite</h1>
    <p>Turn music practice into manageable bites</p>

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
</main>
