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

    const MIN_SPEED = 25;
    const MAX_SPEED = 150;
    const DEFAULT_SPEED = 100;

    let speedPercentage = $state(DEFAULT_SPEED);
    let audioElement = $state(null);

    function setPlaybackSpeed(percentage) {
        speedPercentage = Math.min(MAX_SPEED, Math.max(MIN_SPEED, percentage));

        audioElement.preservesPitch = true;
        audioElement.playbackRate = speedPercentage / 100;
    }

    function handleRateChange() {
        const percentage = Math.round(audioElement.playbackRate * 100);

        if (percentage < MIN_SPEED || percentage > MAX_SPEED) {
            setPlaybackSpeed(percentage);
        } else {
            speedPercentage = percentage;
        }
    }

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
        bind:this={audioElement}
        crossorigin="use-credentials"
        src={`${$BASE_URL}/api/tracks/${track.id}/audio`}
        controls
        preload="metadata"
        onratechange={handleRateChange}
        onerror={handleAudioError}
    ></audio>

    <div>
        <label for="playback-speed">
            Playback speed: {speedPercentage}%
        </label>

        <input
            id="playback-speed"
            type="range"
            min={MIN_SPEED}
            max={MAX_SPEED}
            step="1"
            value={speedPercentage}
            oninput={(event) =>
                setPlaybackSpeed(event.currentTarget.valueAsNumber)}
        />

        <button
            type="button"
            onclick={() => setPlaybackSpeed(speedPercentage - 5)}
        >
            −5%
        </button>

        <button
            type="button"
            onclick={() => setPlaybackSpeed(speedPercentage + 5)}
        >
            +5%
        </button>

        <button type="button" onclick={() => setPlaybackSpeed(DEFAULT_SPEED)}>
            Reset to 100%
        </button>
    </div>

    {#if playbackErrorMessage}
        <p role="alert">{playbackErrorMessage}</p>
    {/if}
{/if}
