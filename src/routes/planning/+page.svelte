<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDateFr, todayISO } from '$lib/date';
	import MealSlotCard from '$lib/components/MealSlotCard.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const today = todayISO();

	const randomized = $derived(
		form && 'randomized' in form ? (form.randomized as number) : undefined
	);
</script>

<svelte:head><title>Planning · Menu Maison</title></svelte:head>

<div class="mb-4 flex items-center justify-between gap-2">
	<a href="/planning?start={data.prevWeek}" class="btn btn-ghost btn-sm">← Préc.</a>
	<h1 class="text-center text-lg font-bold sm:text-2xl">
		Semaine du {formatDateFr(data.weekStart, { withWeekday: false })}
	</h1>
	<a href="/planning?start={data.nextWeek}" class="btn btn-ghost btn-sm">Suiv. →</a>
</div>

<div class="mb-6 flex flex-wrap items-center justify-center gap-3">
	<form method="POST" action="?/randomize" use:enhance>
		<input type="hidden" name="weekStart" value={data.weekStart} />
		<button type="submit" class="btn btn-secondary btn-sm gap-1">🎲 Remplir les cases vides</button>
	</form>
	{#if randomized !== undefined}
		<span class="badge badge-success badge-outline">
			{randomized} repas ajouté{randomized > 1 ? 's' : ''} 🎉
		</span>
	{/if}
</div>

<div class="flex flex-col gap-4">
	{#each data.days as day (day.date)}
		<div
			class="card bg-base-100 border-base-200 border shadow-sm"
			class:border-primary={day.date === today}
			class:border-2={day.date === today}
		>
			<div class="card-body p-4">
				<div class="mb-1 flex flex-wrap items-center justify-between gap-2">
					<h2 class="font-semibold capitalize">{formatDateFr(day.date)}</h2>
					<div class="flex gap-2">
						<form method="POST" action="?/toggleFlag" use:enhance>
							<input type="hidden" name="date" value={day.date} />
							<input type="hidden" name="field" value="isCookingDay" />
							<button
								type="submit"
								class="badge cursor-pointer {day.dayFlags.isCookingDay
									? 'badge-warning'
									: 'badge-ghost'}">🧑‍🍳 Cuisine</button
							>
						</form>
						<form method="POST" action="?/toggleFlag" use:enhance>
							<input type="hidden" name="date" value={day.date} />
							<input type="hidden" name="field" value="isShoppingDay" />
							<button
								type="submit"
								class="badge cursor-pointer {day.dayFlags.isShoppingDay
									? 'badge-info'
									: 'badge-ghost'}">🛒 Courses</button
							>
						</form>
					</div>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<MealSlotCard
						recipes={data.recipes}
						users={data.users}
						date={day.date}
						slot="midi"
						label="☀️ Midi"
						meal={day.midi}
					/>
					<MealSlotCard
						recipes={data.recipes}
						users={data.users}
						date={day.date}
						slot="soir"
						label="🌙 Soir"
						meal={day.soir}
					/>
				</div>
			</div>
		</div>
	{/each}
</div>
