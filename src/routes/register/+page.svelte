<script lang="ts">
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head><title>Inscription · Menu Maison</title></svelte:head>

<div class="bg-base-200 flex min-h-screen items-center justify-center px-4">
	<div class="card bg-base-100 w-full max-w-sm shadow-xl">
		<div class="card-body">
			<h1 class="card-title justify-center text-2xl">🍽️ Menu Maison</h1>
			<p class="text-base-content/60 text-center text-sm">Crée ton compte</p>

			<form method="POST" class="mt-4 flex flex-col gap-3">
				{#if form?.error}
					<div class="alert alert-error text-sm">{form.error}</div>
				{/if}

				<label class="floating-label">
					<span>Prénom</span>
					<input
						type="text"
						name="name"
						placeholder="Prénom"
						class="input w-full"
						value={form?.name ?? ''}
						required
					/>
				</label>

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
						placeholder="8 caractères minimum"
						class="input w-full"
						minlength="8"
						required
					/>
				</label>

				<button class="btn btn-primary mt-2" type="submit">Créer mon compte</button>
			</form>

			<p class="text-base-content/60 mt-2 text-center text-sm">
				Déjà un compte ? <a href="/login" class="link link-primary">Connecte-toi</a>
			</p>
		</div>
	</div>
</div>
