<script>
    import { onMount, onDestroy } from "svelte";
    import { Link } from "svelte-routing";
    import { fetchGet, fetchPost, fetchDelete } from "../../util/fetch.js";
    import {
        scheduleSpeedSave,
        saveLoopSpeed,
    } from "../../util/loopSpeedSaver.js";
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

    let loops = $state([]);
    let loopToDeleteId = $state(null);
    let isDeletingLoop = $state(false);
    let loopDeleteError = $state("");
    let isLoadingLoops = $state(true);
    let loopLoadError = $state("");
    let isSavingLoop = $state(false);
    let loopSaveError = $state("");
    let nextLoopNumber = $state(1);
    let draftLoopName = $state("");

    let activeLoopId = $state(null);
    let activeLoop = $derived(loops.find((loop) => loop.id === activeLoopId));
    let animationFrameId = null;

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

    function updateSpeedState(percentage) {
        speedPercentage = percentage;

        if (activeLoop && activeLoop.speedPercentage !== percentage) {
            activeLoop.speedPercentage = percentage;

            if (isDeletingLoop && loopToDeleteId === activeLoop.id) {
                activeLoop.speedSave.pending = true;
                activeLoop.speedSave.error = "";
                return;
            }

            scheduleSpeedSave(activeLoop);
        }
    }

    function setPlaybackSpeed(percentage) {
        const clampedPercentage = Math.min(
            MAX_SPEED,
            Math.max(MIN_SPEED, percentage),
        );

        updateSpeedState(clampedPercentage);

        audioElement.preservesPitch = true;
        audioElement.playbackRate = clampedPercentage / 100;
    }

    function handleRateChange() {
        const percentage = Math.round(audioElement.playbackRate * 100);

        if (percentage < MIN_SPEED || percentage > MAX_SPEED) {
            setPlaybackSpeed(percentage);
        } else {
            updateSpeedState(percentage);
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
        loopSaveError = "";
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

    function toPracticeLoop(loop) {
        const { workingSpeed, ...fields } = loop;

        return {
            ...fields,
            speedPercentage: Math.round(workingSpeed * 100),
            speedSave: {
                timerId: null,
                pending: false,
                inProgress: false,
                error: "",
            },
        };
    }

    function skipUsedLoopNames() {
        while (loops.some((loop) => loop.name === `Loop ${nextLoopNumber}`)) {
            nextLoopNumber++;
        }
    }

    async function loadLoops() {
        isLoadingLoops = true;
        loopLoadError = "";

        try {
            const result = await fetchGet(`/api/tracks/${track.id}/loops`);
            loops = result.data.map(toPracticeLoop);
            nextLoopNumber = loops.length + 1;
            skipUsedLoopNames();
        } catch (error) {
            if (error.status === 401) {
                authStore.setUnauthenticated();
            } else {
                loopLoadError = "Could not load saved loops.";
            }
        } finally {
            isLoadingLoops = false;
        }
    }

    async function addLoop() {
        if (
            isLoadingLoops ||
            loopLoadError ||
            isSavingLoop ||
            loopDurationMs === null
        ) {
            return;
        }

        const body = {
            name: draftLoopName.trim() || `Loop ${nextLoopNumber}`,
            startTimeMs: draftLoop.startTimeMs,
            endTimeMs: draftLoop.endTimeMs,
            workingSpeed: speedPercentage / 100,
        };

        isSavingLoop = true;
        loopSaveError = "";

        try {
            const result = await fetchPost(
                `/api/tracks/${track.id}/loops`,
                body,
            );
            const createdLoop = toPracticeLoop(result.data);

            loops.push(createdLoop);
            loops.sort((a, b) => a.startTimeMs - b.startTimeMs || a.id - b.id);

            nextLoopNumber++;
            skipUsedLoopNames();
            clearDraftLoop();
        } catch (error) {
            if (error.status === 401) {
                authStore.setUnauthenticated();
            } else if (error.status === 400) {
                loopSaveError = error.message;
            } else {
                loopSaveError =
                    "Could not confirm the save. Check saved loops before retrying.";
            }
        } finally {
            isSavingLoop = false;
        }
    }

    function clearDraftLoop() {
        loopSaveError = "";
        draftLoop.startTimeMs = null;
        draftLoop.endTimeMs = null;
        draftLoopName = "";
    }

    function stopLoopMonitoring() {
        if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
    }

    function monitorLoop() {
        animationFrameId = null;

        if (!activeLoop || audioElement.paused || audioElement.seeking) {
            return;
        }

        if (getPlaybackPositionMs() >= activeLoop.endTimeMs) {
            audioElement.currentTime = activeLoop.startTimeMs / 1000;
        }

        animationFrameId = requestAnimationFrame(monitorLoop);
    }

    function startLoopMonitoring() {
        stopLoopMonitoring();

        if (activeLoop && !audioElement.paused) {
            animationFrameId = requestAnimationFrame(monitorLoop);
        }
    }

    async function playLoop(loop) {
        stopLoopMonitoring();

        activeLoopId = loop.id;
        playbackErrorMessage = "";

        setPlaybackSpeed(loop.speedPercentage);
        audioElement.currentTime = loop.startTimeMs / 1000;

        try {
            await audioElement.play();

            if (activeLoopId === loop.id) {
                startLoopMonitoring();
            }
        } catch (error) {
            if (error.name === "AbortError" || activeLoopId !== loop.id) {
                return;
            }

            activeLoopId = null;
            playbackErrorMessage = "The loop could not be played.";
        }
    }

    function deactivateLoop() {
        stopLoopMonitoring();
        activeLoopId = null;
    }

    function stopLoop() {
        deactivateLoop();
        audioElement.pause();
    }

    async function deleteLoop(loop) {
        const save = loop.speedSave;

        if (isDeletingLoop || loopToDeleteId !== loop.id || save.inProgress) {
            return;
        }

        isDeletingLoop = true;
        loopDeleteError = "";

        clearTimeout(save.timerId);
        save.timerId = null;

        try {
            await fetchDelete(`/api/loops/${loop.id}`);

            if (activeLoopId === loop.id) {
                stopLoop();
            }

            loops = loops.filter((item) => item.id !== loop.id);
            loopToDeleteId = null;
        } catch (error) {
            if (error.status === 401) {
                authStore.setUnauthenticated();
                return;
            }

            loopDeleteError =
                "Could not confirm deletion. Check saved loops before retrying.";

            if (save.pending && !save.error) {
                saveLoopSpeed(loop);
            }
        } finally {
            isDeletingLoop = false;
        }
    }

    function handleSeeked() {
        if (!activeLoop) {
            return;
        }

        const positionMs = getPlaybackPositionMs();

        if (
            positionMs < activeLoop.startTimeMs ||
            positionMs >= activeLoop.endTimeMs
        ) {
            deactivateLoop();
            return;
        }

        startLoopMonitoring();
    }

    function handleAudioEnded() {
        if (activeLoop && audioElement.ended) {
            playLoop(activeLoop);
        }
    }

    function handleAudioError() {
        stopLoopMonitoring();
        activeLoopId = null;
        playbackErrorMessage = "The audio could not be loaded or played.";
    }

    onDestroy(() => {
        stopLoopMonitoring();
        activeLoopId = null;
        audioElement?.pause();

        loops.forEach((loop) => {
            if (loop.speedSave.timerId !== null) {
                saveLoopSpeed(loop);
            }
        });
    });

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

        if (track) {
            await loadLoops();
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
        onplaying={startLoopMonitoring}
        onpause={stopLoopMonitoring}
        onseeking={stopLoopMonitoring}
        onseeked={handleSeeked}
        onended={handleAudioEnded}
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

        <button type="button" onclick={markLoopStart} disabled={isSavingLoop}>
            Mark start
        </button>

        <button
            type="button"
            onclick={handleMarkEnd}
            disabled={isSavingLoop || draftLoop.startTimeMs === null}
        >
            Mark end
        </button>

        <button
            type="button"
            onclick={clearDraftLoop}
            disabled={isSavingLoop || draftLoop.startTimeMs === null}
        >
            Clear
        </button>

        <p>Start: {formatTimecode(draftLoop.startTimeMs)}</p>
        <p>End: {formatTimecode(draftLoop.endTimeMs)}</p>
        <p>Duration: {formatTimecode(loopDurationMs)}</p>

        {#if loopValidationError}
            <p role="alert">{loopValidationError}</p>
        {/if}

        <div>
            <label for="loop-name">Loop name</label>

            <input
                id="loop-name"
                maxlength="200"
                disabled={isSavingLoop}
                type="text"
                bind:value={draftLoopName}
                placeholder={`Loop ${nextLoopNumber}`}
            />

            <button
                type="button"
                onclick={addLoop}
                disabled={isLoadingLoops ||
                    !!loopLoadError ||
                    isSavingLoop ||
                    loopDurationMs === null}
            >
                {isSavingLoop ? "Saving..." : "Add loop"}
            </button>
        </div>

        {#if loopSaveError}
            <p role="alert">{loopSaveError}</p>
        {/if}
    </section>

    <section>
        <h3>
            Loops{isLoadingLoops || loopLoadError ? "" : ` (${loops.length})`}
        </h3>

        {#if isLoadingLoops}
            <p role="status">Loading saved loops...</p>
        {:else if loopLoadError}
            <p role="alert">{loopLoadError}</p>
            <button type="button" onclick={loadLoops}>Retry</button>
        {:else if loops.length === 0}
            <p>No loops added yet.</p>
        {:else}
            <table>
                <thead>
                    <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Start</th>
                        <th scope="col">End</th>
                        <th scope="col">Duration</th>
                        <th scope="col">Speed</th>
                        <th scope="col">Playback</th>
                        <th scope="col">Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {#each loops as loop (loop.id)}
                        <tr>
                            <td>{loop.name}</td>
                            <td>{formatTimecode(loop.startTimeMs)}</td>
                            <td>{formatTimecode(loop.endTimeMs)}</td>
                            <td>
                                {formatTimecode(
                                    loop.endTimeMs - loop.startTimeMs,
                                )}
                            </td>
                            <td>
                                {loop.speedPercentage}%

                                {#if loop.speedSave.error}
                                    <p role="alert">{loop.speedSave.error}</p>

                                    <button
                                        type="button"
                                        disabled={isDeletingLoop &&
                                            loopToDeleteId === loop.id}
                                        onclick={() => saveLoopSpeed(loop)}
                                    >
                                        Retry
                                    </button>
                                {/if}
                            </td>
                            <td>
                                {#if activeLoopId === loop.id}
                                    <button type="button" onclick={stopLoop}>
                                        Stop loop
                                    </button>
                                {:else}
                                    <button
                                        type="button"
                                        onclick={() => playLoop(loop)}
                                    >
                                        Play loop
                                    </button>
                                {/if}
                            </td>
                            <td>
                                {#if loopToDeleteId === loop.id}
                                    {#if isDeletingLoop}
                                        <span role="status">Deleting...</span>
                                    {:else}
                                        <span>Delete loop?</span>

                                        <button
                                            type="button"
                                            disabled={loop.speedSave.inProgress}
                                            onclick={() => deleteLoop(loop)}
                                        >
                                            Delete
                                        </button>

                                        <button
                                            type="button"
                                            onclick={() => {
                                                loopToDeleteId = null;
                                                loopDeleteError = "";
                                            }}
                                        >
                                            Cancel
                                        </button>

                                        {#if loopDeleteError}
                                            <p role="alert">
                                                {loopDeleteError}
                                            </p>
                                        {/if}
                                    {/if}
                                {:else}
                                    <button
                                        type="button"
                                        disabled={isDeletingLoop}
                                        onclick={() => {
                                            loopToDeleteId = loop.id;
                                            loopDeleteError = "";
                                        }}
                                    >
                                        Remove
                                    </button>
                                {/if}
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        {/if}
    </section>

    {#if playbackErrorMessage}
        <p role="alert">{playbackErrorMessage}</p>
    {/if}
{/if}
