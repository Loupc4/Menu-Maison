<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const r = data.recipe;
</script>

<svelte:head><title>{r.title} · Menu Maison</title></svelte:head>

<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
	<div>
		<h1 class="text-2xl font-bold">{r.title}</h1>
		{#if r.description}<p class="text-base-content/70 mt-1">{r.description}</p>{/if}
	</div>
	<div class="flex gap-2">
		<a href="/recettes/{r.id}/edit" class="btn btn-outline btn-sm">Modifier</a>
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
</div>

{#if r.imageUrl}
	<img src={r.imageUrl} alt={r.title} class="mb-4 max-h-80 w-full rounded-lg object-cover" />
{/if}

<div class="mb-4 flex flex-wrap gap-2 text-sm">
	{#if r.prepMinutes}<span class="badge badge-outline">⏱️ Prépa {r.prepMinutes} min</span>{/if}
	{#if r.cookMinutes}<span class="badge badge-outline">🔥 Cuisson {r.cookMinutes} min</span>{/if}
	{#if r.servings}<span class="badge badge-outline">👥 {r.servings} pers.</span>{/if}
	{#if r.calories}<span class="badge badge-warning badge-outline">🔥 {r.calories} kcal</span>{/if}
	{#each r.utensils as u (u.id)}<span class="badge badge-primary badge-outline">{u.icon} {u.name}</span>{/each}
	{#each r.tags as t (t.id)}<span class="badge badge-ghost">{t.name}</span>{/each}
</div>

{#if r.sourceUrl}
	<a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" class="link link-primary mb-4 block text-sm">
		🔗 Voir la recette originale
	</a>
{/if}

<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
	<div class="md:col-span-1">
		<div class="mb-2 flex items-center justify-between">
			<h2 class="font-semibold">Ingrédients</h2>
			{#if r.ingredients.length > 0}
				<form method="POST" action="?/addToShoppingList" use:enhance>
					<button type="submit" class="btn btn-ghost btn-xs">🛒 Ajouter aux courses</button>
				</form>
			{/if}
		</div>
		<ul class="flex flex-col gap-1">
			{#each r.ingredients as ing (ing.id)}
				<li class="text-sm">
					<span class="font-medium">{ing.quantity ?? ''} {ing.unit ?? ''}</span> {ing.name}
				</li>
			{/each}
		</ul>
	</div>

	<div class="md:col-span-2">
		<h2 class="mb-2 font-semibold">Instructions</h2>
		<p class="whitespace-pre-line">{r.instructions ?? 'Pas d’instructions renseignées.'}</p>
	</div>
</div>
