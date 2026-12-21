<script>
    import { formatTimecode } from "../../util/formatTimecode.js";

    let {
        loops,
        activeLoopId,
        isEditing,
        isSavingLoop,
        startEditingLoop,
        loopToDeleteId,
        isDeletingLoop,
        loopDeleteError,
        playLoop,
        stopLoop,
        saveLoopSpeed,
        requestDeleteLoop,
        cancelDeleteLoop,
        deleteLoop,
    } = $props();
</script>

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
                    {formatTimecode(loop.endTimeMs - loop.startTimeMs)}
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
                            disabled={isEditing}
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

                            <button type="button" onclick={cancelDeleteLoop}>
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
                            disabled={isEditing ||
                                isSavingLoop ||
                                isDeletingLoop ||
                                loopToDeleteId !== null}
                            onclick={(event) =>
                                startEditingLoop(loop, event.currentTarget)}
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            disabled={isDeletingLoop || isEditing}
                            onclick={() => requestDeleteLoop(loop)}
                        >
                            Remove
                        </button>
                    {/if}
                </td>
            </tr>
        {/each}
    </tbody>
</table>
