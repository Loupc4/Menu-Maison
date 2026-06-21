<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDateFr, todayISO } from '$lib/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const today = todayISO();

	function initials(name: string) {
		return name.slice(0, 2).toUpperCase();
	}
</script>

<svelte:head><title>Planning · Menu Maison</title></svelte:head>

<div class="mb-6 flex items-center justify-between">
	<a href="/planning?start={data.prevWeek}" class="btn btn-ghost btn-sm">← Semaine préc.</a>
	<h1 class="text-lg font-bold sm:text-2xl">
		Semaine du {formatDateFr(data.weekStart, { withWeekday: false })}
	</h1>
	<a href="/planning?start={data.nextWeek}" class="btn btn-ghost btn-sm">Semaine suiv. →</a>
</div>

<div class="flex flex-col gap-4">
	{#each data.days as day (day.date)}
		<div class="card bg-base-100 border-base-200 border shadow-sm" class:border-primary={day.date === today}>
			<div class="card-body p-4">
				<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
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
					{#each [{ slot: 'midi', label: '☀️ Midi', meal: day.midi }, { slot: 'soir', label: '🌙 Soir', meal: day.soir }] as row (row.slot)}
						<div class="bg-base-200 rounded-lg p-3">
							<div class="mb-1 text-xs font-semibold opacity-70">{row.label}</div>

							<form method="POST" action="?/setRecipe" use:enhance class="flex gap-2">
								<input type="hidden" name="date" value={day.date} />
								<input type="hidden" name="slot" value={row.slot} />
								<select
									name="recipeId"
									class="select select-sm w-full"
									onchange={(e) => e.currentTarget.form?.requestSubmit()}
								>
									<option value="">— Aucune recette —</option>
									{#each data.recipes as r (r.id)}
										<option value={r.id} selected={r.id === row.meal?.recipeId}>{r.title}</option>
									{/each}
								</select>
							</form>

							{#if row.meal?.recipeId}
								<div class="mt-2 flex items-center justify-between">
									<a href="/recettes/{row.meal.recipeId}" class="link link-hover text-sm">
										{row.meal.recipeTitle}
									</a>
									<div class="flex gap-1">
										{#each data.users as u (u.id)}
											<form method="POST" action="?/setAssignedTo" use:enhance>
												<input type="hidden" name="date" value={day.date} />
												<input type="hidden" name="slot" value={row.slot} />
												<input type="hidden" name="recipeId" value={row.meal.recipeId} />
												<input type="hidden" name="assignedTo" value={u.id} />
												<input
													type="hidden"
													name="currentAssignedTo"
													value={row.meal.assignedTo ?? ''}
												/>
												<button
													type="submit"
													class="btn btn-circle btn-xs {row.meal.assignedTo === u.id
														? 'btn-primary'
														: 'btn-ghost'}"
													title={u.name}>{initials(u.name)}</button
												>
											</form>
										{/each}
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{/each}
</div>
