<script>
    import { onMount } from "svelte";
    import { formatTimecode } from "../../util/formatTimecode.js";
    import { parseTimecode } from "../../util/parseTimecode.js";

    let {
        editDraft = $bindable(),
        autoPreview = $bindable(),
        originalLoop,
        trackDurationMs,
        isSavingEdit,
        editSaveError,
        saveEditedLoop,
        closeLoopEditor,
        playPreview,
        stopPreview,
        isPreviewing,
    } = $props();

    const PREVIEW_MS = 1000;

    const boundaryKeys = {
        q: ["start", -100],
        w: ["start", -10],
        e: ["start", 10],
        r: ["start", 100],
        a: ["end", -100],
        s: ["end", -10],
        d: ["end", 10],
        f: ["end", 100],
    };

    let editor;

    let nameTouched = $state(false);
    let startTouched = $state(false);
    let endTouched = $state(false);

    let startMs = $derived(parseTimecode(editDraft.startTime));
    let endMs = $derived(parseTimecode(editDraft.endTime));

    let nameError = $derived(validateName());
    let startError = $derived(validateStart());
    let endError = $derived(validateEnd());

    let validTimes = $derived(
        startMs !== null &&
            endMs !== null &&
            endMs > startMs &&
            endMs <= trackDurationMs,
    );

    let durationMs = $derived(validTimes ? endMs - startMs : null);

    let changes = $derived(getChanges());

    let canSave = $derived(
        !isSavingEdit &&
            !nameError &&
            !startError &&
            !endError &&
            Object.keys(changes).length > 0,
    );

    onMount(() => {
        editor.focus();
    });

    function validateName() {
        const name = editDraft.name.trim();

        if (!name) {
            return "Loop name is required.";
        }

        if (name.length > 200) {
            return "Loop name must be at most 200 characters.";
        }

        return "";
    }

    function validateStart() {
        if (startMs === null) {
            return "Enter a start time such as 01:23.450.";
        }

        if (startMs >= trackDurationMs) {
            return "Start must be before the end of the track.";
        }

        return "";
    }

    function validateEnd() {
        if (endMs === null) {
            return "Enter an end time such as 01:27.800.";
        }

        if (endMs > trackDurationMs) {
            return `End exceeds the track duration of ${formatTimecode(trackDurationMs)}.`;
        }

        if (startMs !== null && endMs <= startMs) {
            return "End must be after start.";
        }

        return "";
    }

    function getChanges() {
        const changes = {};
        const name = editDraft.name.trim();

        if (name !== originalLoop.name) {
            changes.name = name;
        }

        if (startMs !== originalLoop.startTimeMs) {
            changes.startTimeMs = startMs;
        }

        if (endMs !== originalLoop.endTimeMs) {
            changes.endTimeMs = endMs;
        }

        return changes;
    }

    function getAdjustedTime(boundary, stepMs) {
        if (isSavingEdit || !validTimes) {
            return null;
        }

        if (boundary === "start") {
            const next = Math.max(0, startMs + stepMs);

            return next === startMs || next >= endMs ? null : next;
        }

        const next = Math.min(trackDurationMs, endMs + stepMs);

        return next === endMs || next <= startMs ? null : next;
    }

    function adjustBoundary(boundary, stepMs) {
        const adjustedTime = getAdjustedTime(boundary, stepMs);

        if (adjustedTime === null) {
            return;
        }

        stopPreview();

        if (boundary === "start") {
            editDraft.startTime = formatTimecode(adjustedTime);
        } else {
            editDraft.endTime = formatTimecode(adjustedTime);
        }

        if (autoPreview) {
            previewBoundary(boundary, "inside");
        }
    }

    function previewBoundary(boundary, mode) {
        if (!validTimes || isSavingEdit) {
            return;
        }

        if (mode === "inside") {
            if (boundary === "start") {
                playPreview(startMs, Math.min(startMs + PREVIEW_MS, endMs));
            } else {
                playPreview(Math.max(endMs - PREVIEW_MS, startMs), endMs);
            }

            return;
        }

        const positionMs = boundary === "start" ? startMs : endMs;

        playPreview(
            Math.max(0, positionMs - PREVIEW_MS),
            Math.min(trackDurationMs, positionMs + PREVIEW_MS),
        );
    }

    function handleKeydown(event) {
        if (
            isSavingEdit ||
            event.defaultPrevented ||
            event.isComposing ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.shiftKey
        ) {
            return;
        }

        const target = event.target;

        if (
            !(target instanceof HTMLElement) ||
            target.isContentEditable ||
            target.closest('input[type="text"], textarea, select, audio')
        ) {
            return;
        }

        const adjustment = boundaryKeys[event.key.toLowerCase()];

        if (!adjustment) {
            return;
        }

        event.preventDefault();

        const [boundary, stepMs] = adjustment;

        adjustBoundary(boundary, stepMs);
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (!canSave) {
            return;
        }

        saveEditedLoop(changes);
    }
</script>

<svelte:window onkeydown={handleKeydown} />

{#snippet adjustmentButtons(boundary, steps)}
    {#each steps as stepMs (stepMs)}
        <button
            type="button"
            disabled={getAdjustedTime(boundary, stepMs) === null}
            onclick={() => adjustBoundary(boundary, stepMs)}
            aria-label={`Move ${boundary} ${Math.abs(stepMs)} milliseconds ${stepMs < 0 ? "earlier" : "later"}`}
        >
            {stepMs > 0 ? "+" : ""}{stepMs}
        </button>
    {/each}
{/snippet}

<section aria-labelledby="edit-loop-heading" bind:this={editor} tabindex="-1">
    <h3 id="edit-loop-heading">Edit loop</h3>

    <form onsubmit={handleSubmit}>
        <div>
            <label for="edit-loop-name">Name</label>
            <input
                id="edit-loop-name"
                type="text"
                bind:value={editDraft.name}
                onblur={() => (nameTouched = true)}
                disabled={isSavingEdit}
            />

            {#if nameTouched && nameError}
                <p role="alert">{nameError}</p>
            {/if}
        </div>

        <div>
            <label>
                <input
                    type="checkbox"
                    bind:checked={autoPreview}
                    disabled={isSavingEdit}
                />
                Automatically preview boundary adjustments
            </label>
        </div>

        <p>Adjust boundaries in milliseconds (ms)</p>

        <div>
            <label for="edit-loop-start">Start (mm:ss.mmm)</label>

            <div>
                <input
                    id="edit-loop-start"
                    type="text"
                    bind:value={editDraft.startTime}
                    oninput={stopPreview}
                    onblur={() => (startTouched = true)}
                    disabled={isSavingEdit}
                />

                {@render adjustmentButtons("start", [-100, -10, 10, 100])}
            </div>

            {#if startTouched && startError}
                <p role="alert">{startError}</p>
            {/if}
        </div>

        <div>
            <label for="edit-loop-end">End (mm:ss.mmm)</label>

            <div>
                <input
                    id="edit-loop-end"
                    type="text"
                    bind:value={editDraft.endTime}
                    oninput={stopPreview}
                    onblur={() => (endTouched = true)}
                    disabled={isSavingEdit}
                />

                {@render adjustmentButtons("end", [-100, -10, 10, 100])}
            </div>

            {#if (startTouched || endTouched) && endError}
                <p role="alert">{endError}</p>
            {/if}
        </div>

        <p>
            Duration: {durationMs === null ? "-" : formatTimecode(durationMs)}
        </p>

        <p>
            Duration: {durationMs === null ? "-" : formatTimecode(durationMs)}
        </p>

        <h4>Preview</h4>

        <div>
            <button
                type="button"
                disabled={!validTimes || isSavingEdit}
                onclick={() => previewBoundary("start", "inside")}
            >
                Inside start
            </button>

            <button
                type="button"
                disabled={!validTimes || isSavingEdit}
                onclick={() => previewBoundary("start", "across")}
            >
                Across start
            </button>
        </div>

        <div>
            <button
                type="button"
                disabled={!validTimes || isSavingEdit}
                onclick={() => previewBoundary("end", "inside")}
            >
                Inside end
            </button>

            <button
                type="button"
                disabled={!validTimes || isSavingEdit}
                onclick={() => previewBoundary("end", "across")}
            >
                Across end
            </button>
        </div>

        <div>
            <button
                type="button"
                disabled={!validTimes || isSavingEdit}
                onclick={() => playPreview(startMs, endMs)}
            >
                Full loop
            </button>

            <button
                type="button"
                disabled={!isPreviewing}
                onclick={stopPreview}
            >
                Stop
            </button>
        </div>

        {#if editSaveError}
            <p role="alert">{editSaveError}</p>
        {/if}

        <button type="submit" disabled={!canSave}>
            {isSavingEdit ? "Saving…" : "Save"}
        </button>

        <button type="button" onclick={closeLoopEditor} disabled={isSavingEdit}>
            Cancel
        </button>
    </form>
</section>
