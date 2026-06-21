<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let showAddForm = $state(false);
</script>

<svelte:head><title>Ustensiles · Menu Maison</title></svelte:head>

<div class="mb-6 flex items-center justify-between">
	<div>
		<h1 class="text-2xl font-bold">Mes ustensiles</h1>
		<p class="text-base-content/60 text-sm">
			Ce qu'on a à la maison — utile pour filtrer les recettes (Air Fryer, TM7, etc.)
		</p>
	</div>
	<button class="btn btn-primary" onclick={() => (showAddForm = !showAddForm)}>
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
		<div class="flex flex-wrap items-end gap-3">
			<label class="floating-label w-20">
				<span>Icône</span>
				<input type="text" name="icon" placeholder="🍴" class="input w-20" maxlength="4" />
			</label>
			<label class="floating-label flex-1">
				<span>Nom</span>
				<input
					type="text"
					name="name"
					placeholder="Ex: Spiralizer"
					class="input w-full"
					required
				/>
			</label>
			<button class="btn btn-primary" type="submit">Ajouter</button>
		</div>
	</form>
{/if}

<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
	{#each data.utensils as item (item.id)}
		<div class="card bg-base-100 border-base-200 relative border shadow-sm">
			<div class="card-body items-center p-4 text-center">
				<span class="text-3xl">{item.icon}</span>
				<h2 class="font-semibold">{item.name}</h2>

				<form method="POST" action="?/toggleOwned" use:enhance class="mt-1">
					<input type="hidden" name="id" value={item.id} />
					<input type="hidden" name="owned" value={String(item.owned)} />
					<button
						type="submit"
						class="badge cursor-pointer {item.owned ? 'badge-success' : 'badge-ghost'}"
					>
						{item.owned ? 'À la maison' : 'Pas chez nous'}
					</button>
				</form>

				<form method="POST" action="?/delete" use:enhance class="absolute top-1 right-1">
					<input type="hidden" name="id" value={item.id} />
					<button
						type="submit"
						class="btn btn-ghost btn-xs text-error"
						aria-label="Supprimer"
						onclick={(e) => {
							if (!confirm(`Supprimer "${item.name}" ?`)) e.preventDefault();
						}}>✕</button
					>
				</form>
			</div>
		</div>
	{/each}
</div>

{#if data.utensils.length === 0}
	<p class="text-base-content/60 py-12 text-center">Aucun ustensile pour l'instant.</p>
{/if}
