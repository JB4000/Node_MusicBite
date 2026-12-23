<script>
    import { onMount, onDestroy, tick } from "svelte";
    import { Link } from "svelte-routing";
    import LoopEditor from "./LoopEditor.svelte";
    import LoopTable from "./LoopTable.svelte";
    import {
        fetchGet,
        fetchPost,
        fetchPatch,
        fetchDelete,
    } from "../../util/fetch.js";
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
    let editDraft = $state(null);
    let autoPreview = $state(true);

    let displayedSpeed = $derived(
        editDraft ? editDraft.speedPercentage : speedPercentage,
    );

    let originalLoop = $derived(
        loops.find((loop) => loop.id === editDraft?.id),
    );
    let isSavingEdit = $state(false);
    let editSaveError = $state("");
    let editButton = null;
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
    let activePreview = $state(null);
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
        if (editDraft) {
            editDraft.speedPercentage = percentage;
            return;
        }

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

        const range = activePreview ?? activeLoop;

        if (!range || audioElement.paused || audioElement.seeking) {
            return;
        }

        if (getPlaybackPositionMs() >= range.endTimeMs) {
            if (activePreview) {
                stopPreview();
                return;
            }

            audioElement.currentTime = range.startTimeMs / 1000;
        }

        animationFrameId = requestAnimationFrame(monitorLoop);
    }

    function startLoopMonitoring() {
        stopLoopMonitoring();

        if (
            (activePreview || activeLoop) &&
            !audioElement.paused &&
            !audioElement.seeking
        ) {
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

    function stopPreview() {
        if (!activePreview) {
            return;
        }

        stopLoopMonitoring();
        activePreview = null;
        audioElement.pause();
    }

    async function playPreview(startTimeMs, endTimeMs) {
        if (
            !editDraft ||
            isSavingEdit ||
            !Number.isSafeInteger(startTimeMs) ||
            !Number.isSafeInteger(endTimeMs) ||
            startTimeMs < 0 ||
            endTimeMs <= startTimeMs ||
            endTimeMs > track.durationMs
        ) {
            return;
        }

        stopPreview();
        deactivateLoop();

        activePreview = {
            startTimeMs,
            endTimeMs,
        };

        const preview = activePreview;

        playbackErrorMessage = "";

        try {
            setPlaybackSpeed(editDraft.speedPercentage);

            audioElement.currentTime = startTimeMs / 1000;

            await audioElement.play();

            if (activePreview === preview) {
                startLoopMonitoring();
            }
        } catch (error) {
            if (activePreview !== preview) {
                return;
            }

            stopPreview();

            if (error.name !== "AbortError") {
                playbackErrorMessage = "The preview could not be played.";
            }
        }
    }

    function startEditingLoop(loop, button) {
        if (
            editDraft ||
            isSavingLoop ||
            isDeletingLoop ||
            loopToDeleteId !== null
        ) {
            return;
        }

        stopLoop();
        editButton = button;
        editDraft = {
            id: loop.id,
            name: loop.name,
            startTime: formatTimecode(loop.startTimeMs),
            endTime: formatTimecode(loop.endTimeMs),
            speedPercentage: loop.speedPercentage,
        };

        setPlaybackSpeed(editDraft.speedPercentage);
    }

    async function closeLoopEditor() {
        stopPreview();
        audioElement.pause();

        editDraft = null;
        editSaveError = "";

        setPlaybackSpeed(speedPercentage);

        await tick();

        editButton?.focus();
        editButton = null;
    }

    async function saveEditedLoop(changes) {
        if (
            !originalLoop ||
            isSavingEdit ||
            Object.keys(changes).length === 0
        ) {
            return;
        }

        stopPreview();

        const loop = originalLoop;

        isSavingEdit = true;
        editSaveError = "";

        try {
            const result = await fetchPatch(`/api/loops/${loop.id}`, changes);

            const updatedLoop = result.data;

            loop.name = updatedLoop.name;
            loop.startTimeMs = updatedLoop.startTimeMs;
            loop.endTimeMs = updatedLoop.endTimeMs;

            loops.sort((a, b) => a.startTimeMs - b.startTimeMs || a.id - b.id);

            await closeLoopEditor();
        } catch (error) {
            if (error.status === 401) {
                authStore.setUnauthenticated();
            } else if (error.status === 400) {
                editSaveError = error.message;
            } else if (error.status === 404) {
                editSaveError =
                    "This loop no longer exists. Cancel and reload the page.";
            } else {
                editSaveError =
                    "Could not confirm that the loop was saved. Please try again.";
            }
        } finally {
            isSavingEdit = false;
        }
    }

    function cancelDeleteLoop() {
        loopToDeleteId = null;
        loopDeleteError = "";
    }

    function requestDeleteLoop(loop) {
        loopToDeleteId = loop.id;
        loopDeleteError = "";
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

    function handleAudioPause() {
        if (!audioElement.paused) {
            return;
        }

        stopLoopMonitoring();

        if (!audioElement.seeking) {
            activePreview = null;
        }
    }

    function handleSeeked() {
        const range = activePreview ?? activeLoop;

        if (!range || audioElement.seeking) {
            return;
        }

        const positionMs = getPlaybackPositionMs();

        if (positionMs < range.startTimeMs || positionMs >= range.endTimeMs) {
            if (activePreview) {
                stopLoopMonitoring();
                activePreview = null;
            } else {
                deactivateLoop();
            }

            return;
        }

        startLoopMonitoring();
    }

    function handleAudioEnded() {
        if (!audioElement.ended) {
            return;
        }

        if (activePreview) {
            stopPreview();
            return;
        }

        if (activeLoop) {
            playLoop(activeLoop);
        }
    }

    function handleAudioError() {
        stopLoopMonitoring();
        activeLoopId = null;
        activePreview = null;
        playbackErrorMessage = "The audio could not be loaded or played.";
    }

    onDestroy(() => {
        stopLoopMonitoring();
        activeLoopId = null;
        activePreview = null;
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
        onpause={handleAudioPause}
        onseeking={stopLoopMonitoring}
        onseeked={handleSeeked}
        onended={handleAudioEnded}
        onerror={handleAudioError}
    ></audio>

    <div>
        <label for="playback-speed">
            {editDraft ? "Editing speed" : "Playback speed"}:
            {displayedSpeed}%
        </label>

        <input
            id="playback-speed"
            type="range"
            min={MIN_SPEED}
            max={MAX_SPEED}
            step="1"
            value={displayedSpeed}
            oninput={(event) =>
                setPlaybackSpeed(event.currentTarget.valueAsNumber)}
        />

        <button
            type="button"
            onclick={() => setPlaybackSpeed(displayedSpeed - 5)}
        >
            −5%
        </button>

        <button
            type="button"
            onclick={() => setPlaybackSpeed(displayedSpeed + 5)}
        >
            +5%
        </button>

        <button type="button" onclick={() => setPlaybackSpeed(DEFAULT_SPEED)}>
            Reset to 100%
        </button>
    </div>

    {#if editDraft && originalLoop}
        <LoopEditor
            bind:editDraft
            bind:autoPreview
            {originalLoop}
            trackDurationMs={track.durationMs}
            {isSavingEdit}
            {editSaveError}
            {saveEditedLoop}
            {closeLoopEditor}
            {playPreview}
            {stopPreview}
            isPreviewing={activePreview !== null}
        />
    {/if}

    <section hidden={editDraft !== null}>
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
            <LoopTable
                {loops}
                {activeLoopId}
                isEditing={editDraft !== null}
                {isSavingLoop}
                {startEditingLoop}
                {loopToDeleteId}
                {isDeletingLoop}
                {loopDeleteError}
                {playLoop}
                {stopLoop}
                {saveLoopSpeed}
                {requestDeleteLoop}
                {cancelDeleteLoop}
                {deleteLoop}
            />
        {/if}
    </section>

    {#if playbackErrorMessage}
        <p role="alert">{playbackErrorMessage}</p>
    {/if}
{/if}
