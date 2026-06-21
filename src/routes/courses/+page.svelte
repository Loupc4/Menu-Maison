<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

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

<svelte:head><title>Courses · Menu Maison</title></svelte:head>

<div class="mb-6 flex flex-wrap items-center justify-between gap-3">
	<h1 class="text-2xl font-bold">Liste de courses</h1>
	<div class="flex gap-2">
		<form method="POST" action="?/generate" use:enhance>
			<button type="submit" class="btn btn-outline btn-sm">📋 Générer depuis le planning</button>
		</form>
		<button class="btn btn-primary btn-sm" onclick={() => (showAddForm = !showAddForm)}>
			{showAddForm ? 'Fermer' : '+ Ajouter'}
		</button>
	</div>
</div>

{#if form?.generated !== undefined}
	<div class="alert alert-success mb-4 text-sm">
		{form.generated > 0
			? `${form.generated} article(s) ajouté(s) depuis le planning (14 prochains jours).`
			: 'Rien à ajouter — tout est déjà dans la liste ou au stock.'}
		{#if form.skippedInStock > 0}
			<span class="opacity-80">· {form.skippedInStock} ignoré(s) car déjà en stock 📦</span>
		{/if}
	</div>
{/if}

{#if showAddForm}
	<form
		method="POST"
		action="?/addManual"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				showAddForm = false;
			};
		}}
		class="card bg-base-200 mb-6 p-4"
	>
		<div class="flex flex-wrap items-end gap-3">
			<label class="floating-label flex-1">
				<span>Article</span>
				<input type="text" name="name" placeholder="Ex: Tomates" class="input w-full" required />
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
				<input type="text" name="category" placeholder="Ex: Fruits & légumes" class="input w-40" />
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
					<li class="bg-base-100 border-base-200 flex items-center gap-3 rounded-lg border p-2">
						<form method="POST" action="?/toggle" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<input type="hidden" name="checked" value={String(item.checked)} />
							<button type="submit" class="flex flex-1 items-center gap-3 text-left">
								<input type="checkbox" class="checkbox checkbox-sm" checked={item.checked} readonly />
								<span class:line-through={item.checked} class:opacity-50={item.checked}>
									{item.name}
									{#if item.quantity || item.unit}
										<span class="text-base-content/60"> · {item.quantity ?? ''} {item.unit ?? ''}</span>
									{/if}
								</span>
							</button>
						</form>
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
	<p class="text-base-content/60 py-12 text-center">Liste de courses vide pour l'instant.</p>
{:else}
	<form method="POST" action="?/clearChecked" use:enhance class="mt-6">
		<button type="submit" class="btn btn-ghost btn-sm">🧹 Vider les articles cochés</button>
	</form>
{/if}
