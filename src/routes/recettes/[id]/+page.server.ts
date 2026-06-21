import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { shoppingItem } from '$lib/server/db/schema';
import { deleteRecipe, getRecipe } from '$lib/server/recipes';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const recipe = await getRecipe(params.id);
	if (!recipe) throw error(404, 'Recette introuvable');
	return { recipe };
};

export const actions: Actions = {
	addToShoppingList: async ({ params }) => {
		const recipe = await getRecipe(params.id);
		if (!recipe || recipe.ingredients.length === 0) return;

		await db.insert(shoppingItem).values(
			recipe.ingredients.map((ing) => ({
				name: ing.name,
				quantity: ing.quantity,
				unit: ing.unit,
				source: 'manual' as const
			}))
		);
	},

	delete: async ({ params }) => {
		await deleteRecipe(params.id);
		throw redirect(303, '/recettes');
	}
};
