<script>
    import { onMount } from "svelte";
    import { Link } from "svelte-routing";
    import io from "socket.io-client";
    import { fetchGet } from "../../util/fetch.js";
    import { authStore } from "../../stores/authStore.js";
    import { BASE_URL } from "../../stores/environmentVariablesStore.js";
    import TrackImport from "../../components/TrackImport.svelte";

    let tracks = $state([]);
    let isLoading = $state(true);
    let errorMessage = $state("");

    let latestRequestId = 0;

    function handleTrackImported(track) {
        const trackExists = tracks.some((existingTrack) => {
            return existingTrack.id === track.id;
        });

        if (!trackExists) {
            tracks = [...tracks, track];
        }
    }

    function handleUnauthorized() {
        authStore.setUnauthenticated();
    }

    async function loadTracks() {
        latestRequestId++;
        const requestId = latestRequestId;
        const tracksAtStart = tracks;

        try {
            const result = await fetchGet("/api/tracks");

            if (requestId !== latestRequestId) {
                return;
            }

            if (tracksAtStart !== tracks) {
                const missingTrack = tracks.some((track) => {
                    return !result.data.some((item) => item.id === track.id);
                });

                if (missingTrack) {
                    return loadTracks();
                }
            }

            tracks = result.data;
            errorMessage = "";
        } catch (error) {
            if (requestId !== latestRequestId) {
                return;
            }

            if (error.status === 401) {
                handleUnauthorized();
            } else {
                errorMessage = error.message;
            }
        } finally {
            if (requestId === latestRequestId) {
                isLoading = false;
            }
        }
    }

    onMount(() => {
        loadTracks();

        const socket = io($BASE_URL, {
            withCredentials: true,
        });

        let hasConnected = false;

        function handleConnect() {
            if (hasConnected) {
                loadTracks();
            }

            hasConnected = true;
        }

        function handleDisconnect(reason) {
            if (reason === "io server disconnect") {
                handleUnauthorized();
            }
        }

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("server-library-updated", loadTracks);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("server-library-updated", loadTracks);

            socket.disconnect();
        };
    });
</script>

<h2>Tracks</h2>

{#if isLoading}
    <p>Loading tracks...</p>
{:else if errorMessage}
    <p>{errorMessage}</p>
{:else}
    <TrackImport
        onTrackImported={handleTrackImported}
        onUnauthorized={handleUnauthorized}
    />

    {#if tracks.length === 0}
        <p>No tracks found</p>
    {:else}
        {#each tracks as track (track.id)}
            <h3>{track.title}</h3>
            <p>{track.artist}</p>
            <Link to={`/practice/${track.id}`}>Practice</Link>
        {/each}
    {/if}
{/if}
