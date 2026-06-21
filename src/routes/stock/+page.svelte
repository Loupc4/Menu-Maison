<script lang="ts">
	import { enhance } from '$app/forms';
	import { addDays, todayISO } from '$lib/date';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const today = todayISO();
	const soon = addDays(today, 5);

	function expiryClass(expiresAt: string | null) {
		if (!expiresAt) return '';
		if (expiresAt < today) return 'text-error font-semibold';
		if (expiresAt <= soon) return 'text-warning font-semibold';
		return 'text-base-content/60';
	}

	type Item = PageData['items'][number];

	let groupBy = $state<'category' | 'location' | 'alpha'>('category');
	let filterCategory = $state('');
	let filterLocation = $state('');
	let showAddForm = $state(false);

	const categories = $derived(
		[...new Set(data.items.map((i) => i.category?.trim()).filter(Boolean))].sort() as string[]
	);
	const locations = $derived(
		[...new Set(data.items.map((i) => i.location?.trim()).filter(Boolean))].sort() as string[]
	);

	const filtered = $derived(
		data.items.filter(
			(i) =>
				(!filterCategory || (i.category?.trim() || '') === filterCategory) &&
				(!filterLocation || (i.location?.trim() || '') === filterLocation)
		)
	);

	const groups = $derived.by<[string, Item[]][]>(() => {
		if (groupBy === 'alpha') {
			return [['', [...filtered].sort((a, b) => a.name.localeCompare(b.name))]];
		}
		const fallback = groupBy === 'category' ? 'Sans catégorie' : 'Sans lieu';
		const acc: Record<string, Item[]> = {};
		for (const item of filtered) {
			const raw = groupBy === 'category' ? item.category : item.location;
			const key = raw?.trim() || fallback;
			(acc[key] ??= []).push(item);
		}
		for (const k in acc) acc[k].sort((a, b) => a.name.localeCompare(b.name));
		return Object.entries(acc).sort(([a], [b]) => a.localeCompare(b));
	});
</script>

<svelte:head><title>Stock · Menu Maison</title></svelte:head>

<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<div>
		<h1 class="text-2xl font-bold">🥫 Stock / Réserve</h1>
		<p class="text-base-content/60 text-sm">Ce qu'on a déjà à la maison</p>
	</div>
	<button class="btn btn-primary btn-sm" onclick={() => (showAddForm = !showAddForm)}>
		{showAddForm ? 'Fermer' : '+ Ajouter'}
	</button>
</div>

{#if showAddForm}
	<form
		method="POST"
		action="?/create"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				showAddForm = false;
			};
		}}
		class="card bg-base-100 border-base-200 mb-6 border p-4"
	>
		{#if form?.error}<div class="alert alert-error mb-2 text-sm">{form.error}</div>{/if}
		<div class="flex flex-wrap items-end gap-3">
			<label class="floating-label flex-1">
				<span>Article</span>
				<input type="text" name="name" placeholder="Ex: Riz" class="input w-full" required />
			</label>
			<label class="floating-label w-20">
				<span>Qté</span>
				<input type="text" name="quantity" class="input w-20" />
			</label>
			<label class="floating-label w-24">
				<span>Unité</span>
				<input type="text" name="unit" class="input w-24" />
			</label>
			<label class="floating-label w-40">
				<span>Catégorie</span>
				<input
					type="text"
					name="category"
					placeholder="Ex: Légumes"
					class="input w-40"
					list="stock-categories"
				/>
			</label>
			<label class="floating-label w-40">
				<span>Lieu</span>
				<input
					type="text"
					name="location"
					placeholder="Ex: Frigo"
					class="input w-40"
					list="stock-locations"
				/>
			</label>
			<label class="floating-label w-40">
				<span>Expire le (optionnel)</span>
				<input type="date" name="expiresAt" class="input w-40" />
			</label>
			<button class="btn btn-primary" type="submit">Ajouter</button>
		</div>
	</form>
{/if}

<datalist id="stock-categories">
	<option value="Fruits"></option><option value="Légumes"></option><option value="Viandes"></option>
	<option value="Poissons"></option><option value="Produits laitiers"></option>
	<option value="Épicerie"></option><option value="Surgelés"></option><option value="Boissons"></option>
	{#each categories as c (c)}<option value={c}></option>{/each}
</datalist>
<datalist id="stock-locations">
	<option value="Frigo"></option><option value="Congélateur"></option><option value="Placard"></option>
	<option value="Cellier"></option><option value="Cave"></option><option value="Corbeille"></option>
	{#each locations as l (l)}<option value={l}></option>{/each}
</datalist>

{#if data.items.length > 0}
	<div class="bg-base-100 border-base-200 mb-5 flex flex-wrap items-center gap-3 rounded-lg border p-3">
		<div class="join">
			<button
				class="btn btn-sm join-item {groupBy === 'category' ? 'btn-primary' : 'btn-ghost'}"
				onclick={() => (groupBy = 'category')}>Catégorie</button
			>
			<button
				class="btn btn-sm join-item {groupBy === 'location' ? 'btn-primary' : 'btn-ghost'}"
				onclick={() => (groupBy = 'location')}>Lieu</button
			>
			<button
				class="btn btn-sm join-item {groupBy === 'alpha' ? 'btn-primary' : 'btn-ghost'}"
				onclick={() => (groupBy = 'alpha')}>A → Z</button
			>
		</div>
		<select bind:value={filterCategory} class="select select-sm w-auto">
			<option value="">Toutes catégories</option>
			{#each categories as c (c)}<option value={c}>{c}</option>{/each}
		</select>
		<select bind:value={filterLocation} class="select select-sm w-auto">
			<option value="">Tous lieux</option>
			{#each locations as l (l)}<option value={l}>{l}</option>{/each}
		</select>
	</div>
{/if}

<div class="flex flex-col gap-6">
	{#each groups as [groupName, items] (groupName)}
		<div>
			{#if groupName}
				<h2 class="text-primary mb-2 text-sm font-bold tracking-wide uppercase">{groupName}</h2>
			{/if}
			<ul class="flex flex-col gap-1">
				{#each items as item (item.id)}
					<li
						class="bg-base-100 border-base-200 flex flex-wrap items-center gap-3 rounded-lg border p-2"
					>
						<span class="flex-1 font-medium">{item.name}</span>

						{#if groupBy !== 'location' && item.location}
							<span class="badge badge-ghost badge-sm">📍 {item.location}</span>
						{/if}
						{#if groupBy === 'location' && item.category}
							<span class="badge badge-ghost badge-sm">{item.category}</span>
						{/if}

						<form method="POST" action="?/update" use:enhance class="flex items-center gap-1">
							<input type="hidden" name="id" value={item.id} />
							<input
								type="text"
								name="quantity"
								value={item.quantity ?? ''}
								class="input input-xs w-14"
								onchange={(e) => e.currentTarget.form?.requestSubmit()}
							/>
							<input
								type="text"
								name="unit"
								value={item.unit ?? ''}
								class="input input-xs w-16"
								onchange={(e) => e.currentTarget.form?.requestSubmit()}
							/>
						</form>

						{#if item.expiresAt}
							<span class="text-xs {expiryClass(item.expiresAt)}">📅 {item.expiresAt}</span>
						{/if}

						<form method="POST" action="?/delete" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<button type="submit" class="btn btn-ghost btn-xs text-error" aria-label="Supprimer"
								>✕</button
							>
						</form>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

{#if data.items.length === 0}
	<p class="text-base-content/60 py-12 text-center">Stock vide pour l'instant.</p>
{/if}
