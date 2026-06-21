<script lang="ts">
	import { formatDateFr } from '$lib/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const slotLabel: Record<string, string> = { midi: '☀️ Midi', soir: '🌙 Soir' };
</script>

<svelte:head><title>Menu Maison</title></svelte:head>

<h1 class="mb-1 text-2xl font-bold capitalize">{formatDateFr(data.today)}</h1>
<p class="text-base-content/60 mb-6 text-sm">Bienvenue sur Menu Maison 🍽️</p>

<div class="mb-6 flex flex-wrap gap-2">
	{#if data.todayFlags.isCookingDay}
		<span class="badge badge-warning">🧑‍🍳 Jour de cuisine</span>
	{/if}
	{#if data.todayFlags.isShoppingDay}
		<span class="badge badge-info">🛒 Jour de courses</span>
	{/if}
</div>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
	<div class="card bg-base-100 border-base-200 border shadow-sm">
		<div class="card-body">
			<h2 class="card-title text-base">Repas du jour</h2>
			{#if data.todayMeals.length === 0}
				<p class="text-base-content/60 text-sm">Rien de prévu aujourd'hui.</p>
			{:else}
				<ul class="flex flex-col gap-2">
					{#each data.todayMeals as meal (meal.slot)}
						<li class="flex items-center gap-2 text-sm">
							<span class="font-medium">{slotLabel[meal.slot]}</span>
							{#if meal.recipeId}
								<a href="/recettes/{meal.recipeId}" class="link link-primary">{meal.recipeTitle}</a>
							{:else}
								<span class="text-base-content/50">—</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
			<a href="/planning" class="link link-hover mt-2 text-sm">Voir le planning →</a>
		</div>
	</div>

	<div class="card bg-base-100 border-base-200 border shadow-sm">
		<div class="card-body">
			<h2 class="card-title text-base">Courses</h2>
			<p class="text-sm">
				<span class="text-2xl font-bold">{data.pendingShoppingCount}</span> article(s) à acheter
			</p>
			<a href="/courses" class="link link-hover mt-2 text-sm">Voir la liste de courses →</a>
		</div>
	</div>

	<div class="card bg-base-100 border-base-200 border shadow-sm sm:col-span-2">
		<div class="card-body">
			<h2 class="card-title text-base">À surveiller dans le stock</h2>
			{#if data.expiringSoon.length === 0}
				<p class="text-base-content/60 text-sm">Rien n'expire dans les 5 prochains jours.</p>
			{:else}
				<ul class="flex flex-wrap gap-2">
					{#each data.expiringSoon as item (item.id)}
						<li class="badge badge-warning badge-outline">{item.name} · {item.expiresAt}</li>
					{/each}
				</ul>
			{/if}
			<a href="/stock" class="link link-hover mt-2 text-sm">Voir le stock →</a>
		</div>
	</div>
</div>

<div class="mt-6 flex flex-wrap gap-2">
	<a href="/recettes/nouvelle" class="btn btn-outline btn-sm">+ Nouvelle recette</a>
	<a href="/planning" class="btn btn-outline btn-sm">🗓️ Planifier la semaine</a>
</div>
