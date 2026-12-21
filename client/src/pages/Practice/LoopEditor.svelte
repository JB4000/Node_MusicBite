<script>
    import { onMount } from "svelte";

    let { editDraft = $bindable(), cancelEditingLoop } = $props();
    let nameInput;

    onMount(() => {
        nameInput.focus();
    });
</script>

<section aria-labelledby="edit-loop-heading">
    <h3 id="edit-loop-heading">Edit loop</h3>

    <div>
        <label for="edit-loop-name">Name</label>
        <input
            id="edit-loop-name"
            type="text"
            bind:this={nameInput}
            bind:value={editDraft.name}
        />
    </div>

    <div>
        <label for="edit-loop-start">Start (mm:ss.mmm)</label>
        <input
            id="edit-loop-start"
            type="text"
            bind:value={editDraft.startTime}
        />
    </div>

    <div>
        <label for="edit-loop-end">End (mm:ss.mmm)</label>
        <input id="edit-loop-end" type="text" bind:value={editDraft.endTime} />
    </div>

    <button type="button" onclick={cancelEditingLoop}>Cancel</button>
</section>
