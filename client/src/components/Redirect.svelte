<script>
    import { navigate } from 'svelte-routing';

    let { to } = $props();

    $effect(() => {
        navigate(to, { replace: true });
    });
</script>
