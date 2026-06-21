<script lang="ts">
	import RecipeForm from '$lib/components/RecipeForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	type Imported = {
		title: string;
		description: string | null;
		instructions: string | null;
		sourceUrl: string | null;
		imageUrl: string | null;
		prepMinutes: number | null;
		cookMinutes: number | null;
		servings: number | null;
		calories: number | null;
		ingredients: { name: string; quantity: string; unit: string }[];
		utensils: { id: string }[];
		tags: { name: string }[];
	};

	let imported = $state<Imported | null>(null);
	let importUrl = $state('');
	let importing = $state(false);
	let importError = $state<string | null>(null);
	let importedNotice = $state<string | null>(null);

	async function handleImport(event: SubmitEvent) {
		event.preventDefault();
		if (!importUrl.trim() || importing) return;
		importing = true;
		importError = null;
		importedNotice = null;
		try {
			const res = await fetch('/api/import-recipe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ url: importUrl })
			});
			const result = await res.json();
			if (res.ok && result.imported) {
				imported = result.imported as Imported;
				importedNotice = 'Recette importée ! Vérifie/complète ci-dessous puis enregistre.';
			} else {
				importError = result.error ?? 'Import impossible.';
			}
		} catch {
			importError = 'Import impossible pour le moment. Réessaie ou saisis à la main.';
		} finally {
			importing = false;
		}
	}
</script>

<svelte:head><title>Nouvelle recette · Menu Maison</title></svelte:head>

<h1 class="mb-6 text-2xl font-bold">Nouvelle recette</h1>

<div class="card bg-base-100 border-base-200 mb-4 border shadow-sm">
	<div class="card-body gap-3">
		<h2 class="card-title text-base">📥 Importer depuis un lien</h2>
		<p class="text-base-content/60 text-sm">
			Colle l'adresse d'une recette (Marmiton, 750g, Cuisine AZ…) et on remplit le formulaire
			automatiquement. Tu pourras vérifier et corriger avant d'enregistrer.
		</p>
		<form onsubmit={handleImport} class="flex flex-col gap-2 sm:flex-row">
			<input
				type="url"
				bind:value={importUrl}
				class="input w-full flex-1"
				placeholder="https://www.marmiton.org/recettes/..."
				required
			/>
			<button class="btn btn-primary" type="submit" disabled={importing}>
				{#if importing}
					<span class="loading loading-spinner loading-sm"></span> Import…
				{:else}
					Importer
				{/if}
			</button>
		</form>
		{#if importError}<div class="alert alert-warning text-sm">{importError}</div>{/if}
		{#if importedNotice}<div class="alert alert-success text-sm">{importedNotice}</div>{/if}
	</div>
</div>

<div class="divider text-base-content/50 text-sm">ou remplis à la main</div>

{#key imported}
	<RecipeForm
		utensils={data.utensils}
		allTagNames={data.allTagNames}
		initial={imported}
		error={form?.error}
	/>
{/key}
