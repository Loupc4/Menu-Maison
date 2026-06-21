<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Connexion · Menu Maison</title></svelte:head>

<div class="bg-base-200 flex min-h-screen items-center justify-center px-4">
	<div class="card bg-base-100 w-full max-w-sm shadow-xl">
		<div class="card-body">
			<h1 class="card-title justify-center text-2xl">🍽️ Menu Maison</h1>
			<p class="text-base-content/60 text-center text-sm">Connecte-toi pour gérer les repas</p>

			<form method="POST" class="mt-4 flex flex-col gap-3">
				<input type="hidden" name="redirectTo" value={data.redirectTo} />

				{#if form?.error}
					<div class="alert alert-error text-sm">{form.error}</div>
				{/if}

				<label class="floating-label">
					<span>Email</span>
					<input
						type="email"
						name="email"
						placeholder="email@exemple.fr"
						class="input w-full"
						value={form?.email ?? ''}
						required
					/>
				</label>

				<label class="floating-label">
					<span>Mot de passe</span>
					<input
						type="password"
						name="password"
						placeholder="Mot de passe"
						class="input w-full"
						required
					/>
				</label>

				<button class="btn btn-primary mt-2" type="submit">Se connecter</button>
			</form>

			<p class="text-base-content/60 mt-2 text-center text-sm">
				Pas encore de compte ? <a href="/register" class="link link-primary">Inscris-toi</a>
			</p>
		</div>
	</div>
</div>
