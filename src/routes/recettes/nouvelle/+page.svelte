<script lang="ts">
	import RecipeForm from '$lib/components/RecipeForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Nouvelle recette · Menu Maison</title></svelte:head>

<h1 class="mb-6 text-2xl font-bold">Nouvelle recette</h1>

<RecipeForm utensils={data.utensils} allTagNames={data.allTagNames} initial={null} error={form?.error} />
