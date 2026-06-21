<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Recettes · Menu Maison</title></svelte:head>

<div class="mb-6 flex flex-wrap items-center justify-between gap-3">
	<h1 class="text-2xl font-bold">Recettes</h1>
	<a href="/recettes/nouvelle" class="btn btn-primary">+ Nouvelle recette</a>
</div>

<form method="GET" class="mb-6 flex flex-wrap gap-3">
	<input
		type="search"
		name="q"
		placeholder="Rechercher une recette..."
		class="input flex-1"
		value={data.filters.search}
	/>
	<select name="utensil" class="select w-auto">
		<option value="">Tous les ustensiles</option>
		{#each data.utensils as u (u.id)}
			<option value={u.id} selected={u.id === data.filters.utensilId}>{u.icon} {u.name}</option>
		{/each}
	</select>
	<select name="tag" class="select w-auto">
		<option value="">Tous les tags</option>
		{#each data.tags as t (t.id)}
			<option value={t.id} selected={t.id === data.filters.tagId}>{t.name}</option>
		{/each}
	</select>
	<select name="sort" class="select w-auto" onchange={(e) => e.currentTarget.form?.requestSubmit()}>
		<option value="title" selected={data.filters.sort === 'title'}>A → Z</option>
		<option value="time" selected={data.filters.sort === 'time'}>⏱️ Plus rapide</option>
		<option value="calories" selected={data.filters.sort === 'calories'}>🔥 Moins de kcal</option>
		<option value="recent" selected={data.filters.sort === 'recent'}>🆕 Récentes</option>
	</select>
	<button class="btn btn-primary" type="submit">Filtrer</button>
</form>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
	{#each data.recipes as r (r.id)}
		<a href="/recettes/{r.id}" class="card card-hoverable bg-base-100 border-base-300 overflow-hidden border shadow-sm">
			{#if r.imageUrl}
				<figure class="h-40 overflow-hidden">
					<img src={r.imageUrl} alt={r.title} class="h-full w-full object-cover" />
				</figure>
			{:else}
				<div class="from-primary/15 to-accent/15 flex h-28 items-center justify-center bg-gradient-to-br text-4xl">
					🍽️
				</div>
			{/if}
			<div class="card-body p-4">
				<h2 class="card-title text-base">{r.title}</h2>
				<div class="text-base-content/60 flex flex-wrap gap-x-3 gap-y-1 text-xs">
					{#if r.prepMinutes || r.cookMinutes}
						<span>⏱️ {(r.prepMinutes ?? 0) + (r.cookMinutes ?? 0)} min</span>
					{/if}
					{#if r.calories}
						<span>🔥 {r.calories} kcal</span>
					{/if}
				</div>
				<div class="mt-1 flex flex-wrap gap-1">
					{#each r.utensils as u (u.id)}
						<span class="badge badge-sm badge-outline">{u.icon} {u.name}</span>
					{/each}
					{#each r.tags as t (t.id)}
						<span class="badge badge-sm badge-ghost">{t.name}</span>
					{/each}
				</div>
			</div>
		</a>
	{/each}
</div>

{#if data.recipes.length === 0}
	<p class="text-base-content/60 py-12 text-center">
		Aucune recette trouvée. <a href="/recettes/nouvelle" class="link">Ajoute la première !</a>
	</p>
{/if}
