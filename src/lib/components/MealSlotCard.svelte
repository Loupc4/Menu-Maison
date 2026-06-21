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
	} | null;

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
</div>
