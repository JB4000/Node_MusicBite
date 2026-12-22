<script>
    import { onMount } from "svelte";
    import { formatTimecode } from "../../util/formatTimecode.js";
    import { parseTimecode } from "../../util/parseTimecode.js";

    let {
        editDraft = $bindable(),
        originalLoop,
        trackDurationMs,
        isSavingEdit,
        editSaveError,
        saveEditedLoop,
        closeLoopEditor,
    } = $props();

    let nameInput;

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
        nameInput.focus();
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

    function handleSubmit(event) {
        event.preventDefault();

        if (!canSave) {
            return;
        }

        saveEditedLoop(changes);
    }
</script>

<section aria-labelledby="edit-loop-heading">
    <h3 id="edit-loop-heading">Edit loop</h3>

    <form onsubmit={handleSubmit}>
        <div>
            <label for="edit-loop-name">Name</label>
            <input
                id="edit-loop-name"
                type="text"
                bind:this={nameInput}
                bind:value={editDraft.name}
                onblur={() => (nameTouched = true)}
                disabled={isSavingEdit}
            />

            {#if nameTouched && nameError}
                <p role="alert">{nameError}</p>
            {/if}
        </div>

        <div>
            <label for="edit-loop-start">Start (mm:ss.mmm)</label>
            <input
                id="edit-loop-start"
                type="text"
                bind:value={editDraft.startTime}
                onblur={() => (startTouched = true)}
                disabled={isSavingEdit}
            />

            {#if startTouched && startError}
                <p role="alert">{startError}</p>
            {/if}
        </div>

        <div>
            <label for="edit-loop-end">End (mm:ss.mmm)</label>
            <input
                id="edit-loop-end"
                type="text"
                bind:value={editDraft.endTime}
                onblur={() => (endTouched = true)}
                disabled={isSavingEdit}
            />

            {#if (startTouched || endTouched) && endError}
                <p role="alert">{endError}</p>
            {/if}
        </div>

        <p>
            Duration: {durationMs === null ? "—" : formatTimecode(durationMs)}
        </p>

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
