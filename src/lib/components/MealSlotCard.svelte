<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';

	type Recipe = { id: string; title: string };
	type User = { id: string; name: string };
	type Meal = {
		recipeId: string | null;
		recipeTitle: string | null;
		isExternal: boolean;
		note: string | null;
		assignedTo: string | null;
		cookedAt: string | Date | null;
	} | null;

	type CookPreview = {
		recipeTitle: string | null;
		ingredients: string[];
		matches: { id: string; name: string; quantity: string | null; unit: string | null; location: string | null }[];
	};

	let {
		recipes,
		users,
		date,
		slot,
		label,
		meal
	}: {
		recipes: Recipe[];
		users: User[];
		date: string;
		slot: string;
		label: string;
		meal: Meal;
	} = $props();

	let query = $state('');
	let open = $state(false);
	let pickedId = $state('');
	let pickForm: HTMLFormElement;

	const isCooked = $derived(!!meal?.cookedAt);
	let showCook = $state(false);
	let cookLoading = $state(false);
	let preview = $state<CookPreview | null>(null);

	async function openCook() {
		cookLoading = true;
		try {
			const res = await fetch('/api/cook-preview', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ date, slot })
			});
			preview = await res.json();
		} catch {
			preview = { recipeTitle: meal?.recipeTitle ?? null, ingredients: [], matches: [] };
		}
		cookLoading = false;
		showCook = true;
	}

	const matches = $derived(
		(query.trim()
			? recipes.filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()))
			: recipes
		).slice(0, 8)
	);

	async function choose(id: string) {
		pickedId = id;
		open = false;
		query = '';
		await tick(); // s'assure que la valeur est dans le champ caché avant l'envoi
		pickForm.requestSubmit();
	}

	function initials(name: string) {
		return name.slice(0, 2).toUpperCase();
	}
</script>

<div class="bg-base-100 border-base-200 rounded-lg border p-3">
	<div class="mb-1.5 text-xs font-semibold opacity-70">{label}</div>

	{#if meal?.recipeId}
		<div class="flex items-center justify-between gap-2">
			<a href="/recettes/{meal.recipeId}" class="link link-hover text-sm font-medium">
				{meal.recipeTitle}
			</a>
			<div class="flex items-center gap-1">
				{#each users as u (u.id)}
					<form method="POST" action="?/setAssignedTo" use:enhance>
						<input type="hidden" name="date" value={date} />
						<input type="hidden" name="slot" value={slot} />
						<input type="hidden" name="recipeId" value={meal.recipeId} />
						<input type="hidden" name="assignedTo" value={u.id} />
						<input type="hidden" name="currentAssignedTo" value={meal.assignedTo ?? ''} />
						<button
							type="submit"
							class="btn btn-circle btn-xs {meal.assignedTo === u.id ? 'btn-primary' : 'btn-ghost'}"
							title={u.name}>{initials(u.name)}</button
						>
					</form>
				{/each}
				<form method="POST" action="?/clearSlot" use:enhance>
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					<button type="submit" class="btn btn-ghost btn-xs text-error" aria-label="Retirer">✕</button>
				</form>
			</div>
		</div>

		<div class="mt-2 flex items-center gap-2">
			{#if isCooked}
				<span class="badge badge-success badge-sm gap-1">🍳 Cuisiné</span>
				<form method="POST" action="?/unmarkCooked" use:enhance>
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					<button type="submit" class="btn btn-ghost btn-xs">annuler</button>
				</form>
			{:else}
				<button type="button" class="btn btn-ghost btn-xs" onclick={openCook} disabled={cookLoading}>
					{cookLoading ? '…' : '🍳 Marquer cuisiné'}
				</button>
			{/if}
		</div>
	{:else if meal?.isExternal}
		<div class="flex items-center justify-between gap-2">
			<span class="text-sm font-medium">🍴 Repas extérieur{meal.note ? ` · ${meal.note}` : ''}</span>
			<form method="POST" action="?/clearSlot" use:enhance>
				<input type="hidden" name="date" value={date} />
				<input type="hidden" name="slot" value={slot} />
				<button type="submit" class="btn btn-ghost btn-xs text-error" aria-label="Retirer">✕</button>
			</form>
		</div>
	{:else}
		<div class="relative">
			<input
				type="text"
				class="input input-sm w-full"
				placeholder="Rechercher une recette…"
				bind:value={query}
				onfocus={() => (open = true)}
				oninput={() => (open = true)}
			/>
			{#if open && matches.length}
				<ul
					class="bg-base-100 border-base-300 absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border shadow-lg"
				>
					{#each matches as r (r.id)}
						<li>
							<button
								type="button"
								class="hover:bg-base-200 block w-full px-3 py-1.5 text-left text-sm"
								onclick={() => choose(r.id)}>{r.title}</button
							>
						</li>
					{/each}
				</ul>
			{/if}
			<div class="mt-2">
				<form method="POST" action="?/setExternal" use:enhance>
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					<button type="submit" class="btn btn-ghost btn-xs">🍴 Repas extérieur</button>
				</form>
			</div>
		</div>
	{/if}

	<form method="POST" action="?/setRecipe" use:enhance bind:this={pickForm} class="hidden">
		<input type="hidden" name="date" value={date} />
		<input type="hidden" name="slot" value={slot} />
		<input type="hidden" name="recipeId" value={pickedId} />
	</form>

	{#if showCook && preview}
		<div class="modal modal-open">
			<div class="modal-box">
				<h3 class="text-lg font-bold">
					🍳 {preview.recipeTitle ?? meal?.recipeTitle ?? 'Recette'} — cuisiné
				</h3>
				<form
					method="POST"
					action="?/markCooked"
					use:enhance={() => {
						return async ({ update }) => {
							await update();
							showCook = false;
						};
					}}
				>
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					{#if preview.matches.length}
						<p class="my-3 text-sm">
							Ces articles de ta réserve ont servi ? <strong>Coche ceux à retirer du stock</strong>
							(décoche ce qu'il te reste).
						</p>
						<div class="flex flex-col gap-2">
							{#each preview.matches as m (m.id)}
								<label class="flex items-center gap-2 text-sm">
									<input
										type="checkbox"
										name="removeId"
										value={m.id}
										checked
										class="checkbox checkbox-sm"
									/>
									<span class="font-medium">{m.name}</span>
									{#if m.quantity || m.unit}
										<span class="opacity-60">{m.quantity ?? ''} {m.unit ?? ''}</span>
									{/if}
									{#if m.location}<span class="badge badge-ghost badge-sm">📍 {m.location}</span>{/if}
								</label>
							{/each}
						</div>
					{:else}
						<p class="my-3 text-sm opacity-70">
							Aucun article de la réserve ne correspond. On marque juste le repas comme cuisiné.
						</p>
					{/if}
					<div class="modal-action">
						<button type="button" class="btn btn-ghost btn-sm" onclick={() => (showCook = false)}>
							Annuler
						</button>
						<button type="submit" class="btn btn-primary btn-sm">Confirmer</button>
					</div>
				</form>
			</div>
			<button
				type="button"
				class="modal-backdrop"
				aria-label="Fermer"
				onclick={() => (showCook = false)}
			></button>
		</div>
	{/if}
</div>
