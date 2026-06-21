<script lang="ts">
	import { enhance } from '$app/forms';
	import RecipeForm from '$lib/components/RecipeForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Modifier {data.recipe.title} · Menu Maison</title></svelte:head>

<div class="mb-6 flex items-center justify-between">
	<h1 class="text-2xl font-bold">Modifier la recette</h1>
	<form
		method="POST"
		action="?/delete"
		use:enhance
		onsubmit={(e) => {
			if (!confirm('Supprimer cette recette ?')) e.preventDefault();
		}}
	>
		<button type="submit" class="btn btn-outline btn-sm text-error">Supprimer</button>
	</form>
</div>

<RecipeForm
	utensils={data.utensils}
	allTagNames={data.allTagNames}
	initial={data.recipe}
	error={form?.error}
/>
