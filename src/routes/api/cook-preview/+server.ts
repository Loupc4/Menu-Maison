import { json } from '@sveltejs/kit';
import { getCookMatches } from '$lib/server/planning';
import type { MealSlot } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

// Renvoie les ingrédients de la recette d'un créneau + les articles du stock
// qui correspondent, pour la fenêtre de confirmation « cuisiné ».
export const POST: RequestHandler = async ({ request }) => {
	let date = '';
	let slot: MealSlot = 'midi';
	try {
		const body = await request.json();
		date = String(body.date ?? '');
		if (body.slot === 'midi' || body.slot === 'soir') slot = body.slot;
	} catch {
		// corps invalide
	}
	if (!date) return json({ recipeTitle: null, ingredients: [], matches: [] });

	return json(await getCookMatches(date, slot));
};
