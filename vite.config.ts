import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// App auto-hébergée sur réseau local privé, servie en HTTP (sans nom de
			// domaine). On désactive le contrôle d'origine CSRF de SvelteKit pour que
			// n'importe quelle adresse locale fonctionne (IP, nom .local du NAS...)
			// sans avoir à configurer ORIGIN. C'est sûr ici : le cookie de session est
			// en SameSite=Lax, donc jamais envoyé sur un POST cross-site.
			// Si tu exposes un jour le site sur Internet via HTTPS, remets ce contrôle
			// (csrf.trustedOrigins) et passe COOKIE_SECURE=true.
			csrf: { checkOrigin: false },
			typescript: {
				config: (config) => ({
					...config,
					include: [...config.include, '../drizzle.config.ts']
				})
			}
		})
	]
});
