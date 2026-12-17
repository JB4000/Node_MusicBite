<script>
    import { onMount } from "svelte";
    import { Link } from "svelte-routing";
    import { fetchGet } from "../../util/fetch.js";
    import { formatTimecode } from "../../util/formatTimecode.js";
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

    let draftLoop = $state({
        startTimeMs: null,
        endTimeMs: null,
    });

    let loopValidationError = $derived(validateDraftLoop());

    let loopDurationMs = $derived(
        draftLoop.startTimeMs !== null &&
            draftLoop.endTimeMs !== null &&
            !loopValidationError
            ? draftLoop.endTimeMs - draftLoop.startTimeMs
            : null,
    );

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

    function validateDraftLoop() {
        if (draftLoop.startTimeMs === null || draftLoop.endTimeMs === null) {
            return "";
        }

        if (draftLoop.startTimeMs < 0) {
            return "The loop cannot start before the beginning of the track";
        }

        if (draftLoop.endTimeMs <= draftLoop.startTimeMs) {
            return "The end of the loop must be after the start";
        }

        if (draftLoop.endTimeMs > track.durationMs) {
            return "The loop cannot end after the end of the track";
        }

        return "";
    }

    function getPlaybackPositionMs() {
        return Math.round(audioElement.currentTime * 1000);
    }

    function markLoopStart() {
        draftLoop.startTimeMs = getPlaybackPositionMs();
        draftLoop.endTimeMs = null;
    }

    function markLoopEnd() {
        draftLoop.endTimeMs = getPlaybackPositionMs();
    }

    function handleMarkEnd() {
        markLoopEnd();
        audioElement.pause();
    }

    function clearDraftLoop() {
        draftLoop.startTimeMs = null;
        draftLoop.endTimeMs = null;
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

    <section>
        <h3>Create loop</h3>

        <button type="button" onclick={markLoopStart}> Mark start </button>

        <button
            type="button"
            onclick={handleMarkEnd}
            disabled={draftLoop.startTimeMs === null}
        >
            Mark end
        </button>

        <button
            type="button"
            onclick={clearDraftLoop}
            disabled={draftLoop.startTimeMs === null}
        >
            Clear
        </button>

        <p>Start: {formatTimecode(draftLoop.startTimeMs)}</p>
        <p>End: {formatTimecode(draftLoop.endTimeMs)}</p>
        <p>Duration: {formatTimecode(loopDurationMs)}</p>

        {#if loopValidationError}
            <p role="alert">{loopValidationError}</p>
        {/if}
    </section>

    {#if playbackErrorMessage}
        <p role="alert">{playbackErrorMessage}</p>
    {/if}
{/if}
