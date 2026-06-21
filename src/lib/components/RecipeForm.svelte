<script lang="ts">
	import { enhance } from '$app/forms';

	type Utensil = { id: string; name: string; icon: string; owned: boolean };
	type Ingredient = { name: string; quantity?: string | null; unit?: string | null };

	let {
		utensils,
		allTagNames,
		initial,
		error
	}: {
		utensils: Utensil[];
		allTagNames: string[];
		initial?: {
			title: string;
			description: string | null;
			instructions: string | null;
			sourceUrl: string | null;
			imageUrl: string | null;
			prepMinutes: number | null;
			cookMinutes: number | null;
			servings: number | null;
			calories: number | null;
			ingredients: Ingredient[];
			utensils: { id: string }[];
			tags: { name: string }[];
		} | null;
		error?: string;
	} = $props();

	let ingredients = $state<Ingredient[]>(
		initial?.ingredients?.length ? [...initial.ingredients] : [{ name: '', quantity: '', unit: '' }]
	);
	let selectedUtensilIds = $state<Set<string>>(new Set(initial?.utensils?.map((u) => u.id) ?? []));
	let tagsText = $state(initial?.tags?.map((t) => t.name).join(', ') ?? '');

	function addIngredientRow() {
		ingredients = [...ingredients, { name: '', quantity: '', unit: '' }];
	}

	function removeIngredientRow(index: number) {
		ingredients = ingredients.filter((_, i) => i !== index);
	}

	function toggleUtensil(id: string) {
		const next = new Set(selectedUtensilIds);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		selectedUtensilIds = next;
	}
</script>

<form method="POST" use:enhance class="flex flex-col gap-4">
	{#if error}
		<div class="alert alert-error text-sm">{error}</div>
	{/if}

	<label class="floating-label">
		<span>Titre</span>
		<input
			type="text"
			name="title"
			class="input w-full"
			value={initial?.title ?? ''}
			required
			placeholder="Ex: Poulet au curry"
		/>
	</label>

	<label class="floating-label">
		<span>Description (optionnel)</span>
		<textarea name="description" class="textarea w-full" rows="2">{initial?.description ?? ''}</textarea>
	</label>

	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		<label class="floating-label">
			<span>Préparation (min)</span>
			<input
				type="number"
				name="prepMinutes"
				class="input w-full"
				min="0"
				value={initial?.prepMinutes ?? ''}
			/>
		</label>
		<label class="floating-label">
			<span>Cuisson (min)</span>
			<input
				type="number"
				name="cookMinutes"
				class="input w-full"
				min="0"
				value={initial?.cookMinutes ?? ''}
			/>
		</label>
		<label class="floating-label">
			<span>Convives</span>
			<input
				type="number"
				name="servings"
				class="input w-full"
				min="1"
				value={initial?.servings ?? ''}
			/>
		</label>
		<label class="floating-label">
			<span>Kcal / pers.</span>
			<input
				type="number"
				name="calories"
				class="input w-full"
				min="0"
				value={initial?.calories ?? ''}
			/>
		</label>
	</div>

	<label class="floating-label">
		<span>Lien de la recette (optionnel)</span>
		<input
			type="url"
			name="sourceUrl"
			class="input w-full"
			placeholder="https://..."
			value={initial?.sourceUrl ?? ''}
		/>
	</label>

	<label class="floating-label">
		<span>Image (URL, optionnel)</span>
		<input
			type="url"
			name="imageUrl"
			class="input w-full"
			placeholder="https://..."
			value={initial?.imageUrl ?? ''}
		/>
	</label>

	<div>
		<div class="mb-2 flex items-center justify-between">
			<span class="font-semibold">Ingrédients</span>
			<button type="button" class="btn btn-ghost btn-xs" onclick={addIngredientRow}
				>+ Ajouter une ligne</button
			>
		</div>
		<div class="flex flex-col gap-2">
			{#each ingredients as ingredient, i (i)}
				<div class="flex gap-2">
					<input
						type="text"
						name="ingredientName"
						placeholder="Ingrédient"
						class="input input-sm flex-1"
						bind:value={ingredient.name}
					/>
					<input
						type="text"
						name="ingredientQuantity"
						placeholder="Qté"
						class="input input-sm w-20"
						bind:value={ingredient.quantity}
					/>
					<input
						type="text"
						name="ingredientUnit"
						placeholder="Unité"
						class="input input-sm w-24"
						bind:value={ingredient.unit}
					/>
					<button
						type="button"
						class="btn btn-ghost btn-sm text-error"
						aria-label="Retirer"
						onclick={() => removeIngredientRow(i)}>✕</button
					>
				</div>
			{/each}
		</div>
	</div>

	<div>
		<span class="mb-2 block font-semibold">Ustensiles utilisés</span>
		<div class="flex flex-wrap gap-2">
			{#each utensils as item (item.id)}
				<button
					type="button"
					class="badge cursor-pointer {selectedUtensilIds.has(item.id)
						? 'badge-primary'
						: 'badge-outline'}"
					onclick={() => toggleUtensil(item.id)}
				>
					{item.icon} {item.name}
				</button>
				{#if selectedUtensilIds.has(item.id)}
					<input type="hidden" name="utensilIds" value={item.id} />
				{/if}
			{/each}
		</div>
	</div>

	<label class="floating-label">
		<span>Tags (séparés par des virgules)</span>
		<input
			type="text"
			name="tags"
			class="input w-full"
			placeholder="rapide, végé, enfants"
			bind:value={tagsText}
			list="tag-suggestions"
		/>
		<datalist id="tag-suggestions">
			{#each allTagNames as name (name)}
				<option value={name}></option>
			{/each}
		</datalist>
	</label>

	<label class="floating-label">
		<span>Instructions</span>
		<textarea name="instructions" class="textarea w-full" rows="6"
			>{initial?.instructions ?? ''}</textarea
		>
	</label>

	<button class="btn btn-primary mt-2" type="submit">Enregistrer la recette</button>
</form>
