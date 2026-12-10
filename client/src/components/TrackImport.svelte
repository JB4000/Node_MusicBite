<script>
    import { fetchFormData } from "../util/fetch.js";

    let { onTrackImported, onUnauthorized } = $props();

    const MAX_FILE_SIZE = 250_000_000;

    let audioFile = $state(null);
    let title = $state("");
    let artist = $state("");
    let description = $state("");
    let isUploading = $state(false);
    let errorMessage = $state("");
    let successMessage = $state("");

    function handleFileChange(event) {
        audioFile = event.currentTarget.files[0] ?? null;
        errorMessage = "";
        successMessage = "";
    }

    async function handleImport(event) {
        event.preventDefault();

        if (isUploading) {
            return;
        }

        errorMessage = "";
        successMessage = "";

        if (!audioFile) {
            errorMessage = "Please select an audio file.";
            return;
        }

        if (audioFile.size > MAX_FILE_SIZE) {
            errorMessage = "The audio file must not exceed 250 MB.";
            return;
        }

        const form = event.currentTarget;
        const formData = new FormData();

        formData.append("audio", audioFile);
        formData.append("title", title);
        formData.append("artist", artist);
        formData.append("description", description);

        isUploading = true;

        try {
            const result = await fetchFormData("/api/tracks", formData);

            onTrackImported(result.data);

            form.reset();
            audioFile = null;
            title = "";
            artist = "";
            description = "";

            successMessage = "Track imported successfully.";
        } catch (error) {
            if (error.status === 401) {
                onUnauthorized();
            } else {
                errorMessage = error.message;
            }
        } finally {
            isUploading = false;
        }
    }
</script>

<h3>Import audio</h3>

<p>Supported formats: MP3 and WAV. Maximum file size: 250 MB.</p>

<form onsubmit={handleImport}>
    <div>
        <label for="audio">Audio file</label>
        <input
            id="audio"
            type="file"
            accept=".mp3,.wav"
            onchange={handleFileChange}
            disabled={isUploading}
            required
        />
    </div>

    <div>
        <label for="track-title">Title (optional)</label>
        <input
            id="track-title"
            type="text"
            bind:value={title}
            placeholder="Defaults to filename"
            maxlength="200"
            disabled={isUploading}
        />
    </div>

    <div>
        <label for="track-artist">Artist (optional)</label>
        <input
            id="track-artist"
            type="text"
            bind:value={artist}
            maxlength="200"
            disabled={isUploading}
        />
    </div>

    <div>
        <label for="track-description">Description (optional)</label>
        <textarea
            id="track-description"
            bind:value={description}
            maxlength="2000"
            disabled={isUploading}
        ></textarea>
    </div>

    {#if errorMessage}
        <p role="alert">{errorMessage}</p>
    {/if}

    {#if successMessage}
        <p role="status">{successMessage}</p>
    {/if}

    <button type="submit" disabled={isUploading}>
        {isUploading ? "Importing..." : "Import track"}
    </button>
</form>
