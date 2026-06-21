import { json } from '@sveltejs/kit';
import { importRecipeFromUrl } from '$lib/server/recipe-import';
import type { RequestHandler } from './$types';

// Reçoit { url } et renvoie { imported } (recette pré-remplie) ou { error }.
// Appelé en fetch depuis la page « Nouvelle recette ». Protégé par le hook d'auth.
export const POST: RequestHandler = async ({ request }) => {
	let url = '';
	try {
		const body = await request.json();
		if (body && typeof body.url === 'string') url = body.url.trim();
	} catch {
		// corps invalide : url reste vide
	}

	if (!url) return json({ error: 'Colle un lien de recette.' }, { status: 400 });

	try {
		const imported = await importRecipeFromUrl(url);
		return json({ imported });
	} catch (e) {
		return json(
			{ error: e instanceof Error ? e.message : "Impossible d'importer cette recette." },
			{ status: 422 }
		);
	}
};
