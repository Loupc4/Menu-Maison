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

	let groups = $derived(
		Object.entries(
			data.items.reduce((acc: Record<string, typeof data.items>, item) => {
				const key = item.category?.trim() || 'Sans catégorie';
				(acc[key] ??= []).push(item);
				return acc;
			}, {})
		).sort(([a], [b]) => a.localeCompare(b))
	);

	let showAddForm = $state(false);
</script>

<svelte:head><title>Stock · Menu Maison</title></svelte:head>

<div class="mb-6 flex flex-wrap items-center justify-between gap-3">
	<div>
		<h1 class="text-2xl font-bold">Stock / Réserve</h1>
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
		class="card bg-base-200 mb-6 p-4"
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
				<input type="text" name="category" placeholder="Ex: Épicerie" class="input w-40" />
			</label>
			<label class="floating-label w-40">
				<span>Expire le (optionnel)</span>
				<input type="date" name="expiresAt" class="input w-40" />
			</label>
			<button class="btn btn-primary" type="submit">Ajouter</button>
		</div>
	</form>
{/if}

<div class="flex flex-col gap-6">
	{#each groups as [category, items] (category)}
		<div>
			<h2 class="text-base-content/70 mb-2 text-sm font-semibold tracking-wide uppercase">
				{category}
			</h2>
			<ul class="flex flex-col gap-1">
				{#each items as item (item.id)}
					<li class="bg-base-100 border-base-200 flex flex-wrap items-center gap-3 rounded-lg border p-2">
						<span class="flex-1 font-medium">{item.name}</span>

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
