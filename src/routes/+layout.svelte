<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';

	let { children, data } = $props();

	const navItems = [
		{ href: '/', label: 'Accueil', icon: '🏠' },
		{ href: '/recettes', label: 'Recettes', icon: '📖' },
		{ href: '/ustensiles', label: 'Ustensiles', icon: '🍳' },
		{ href: '/planning', label: 'Planning', icon: '🗓️' },
		{ href: '/courses', label: 'Courses', icon: '🛒' },
		{ href: '/stock', label: 'Stock', icon: '🥫' }
	];

	function isActive(href: string) {
		return href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
	}
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

{#if data.user}
	<div class="bg-base-100 min-h-screen">
		<div class="navbar bg-base-100/90 border-base-300 sticky top-0 z-30 border-b px-4 shadow-sm backdrop-blur">
			<div class="navbar-start">
				<div class="dropdown lg:hidden">
					<div tabindex="0" role="button" class="btn btn-ghost btn-circle">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							class="h-6 w-6"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
							><path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M4 6h16M4 12h16M4 18h16"
							/></svg
						>
					</div>
					<ul
						tabindex="0"
						class="menu dropdown-content bg-base-100 rounded-box z-30 mt-3 w-56 p-2 shadow"
					>
						{#each navItems as item (item.href)}
							<li>
								<a href={item.href} class:menu-active={isActive(item.href)}>
									<span>{item.icon}</span>{item.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
				<a href="/" class="btn btn-ghost gap-2 text-lg font-extrabold tracking-tight">
					<span class="bg-primary text-primary-content grid h-9 w-9 place-items-center rounded-full text-lg shadow-sm">🍽️</span>
					<span>Menu <span class="text-primary">Maison</span></span>
				</a>
			</div>
			<div class="navbar-center hidden lg:flex">
				<ul class="menu menu-horizontal gap-1 px-1 font-medium">
					{#each navItems as item (item.href)}
						<li>
							<a href={item.href} class:menu-active={isActive(item.href)}>
								<span>{item.icon}</span>{item.label}
							</a>
						</li>
					{/each}
				</ul>
			</div>
			<div class="navbar-end gap-2">
				<span class="text-base-content/70 hidden text-sm sm:inline">{data.user.name}</span>
				<form method="POST" action="/logout">
					<button class="btn btn-ghost btn-sm" type="submit">Déconnexion</button>
				</form>
			</div>
		</div>

		<main class="mx-auto max-w-5xl px-4 py-6">
			{@render children()}
		</main>
	</div>
{:else}
	{@render children()}
{/if}
