import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { utensil } from '$lib/server/db/schema';
import { deleteRecipe, getRecipe, listAllTags, parseRecipeForm, updateRecipe } from '$lib/server/recipes';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [recipe, utensils, tags] = await Promise.all([
		getRecipe(params.id),
		db.select().from(utensil).orderBy(utensil.name),
		listAllTags()
	]);
	if (!recipe) throw error(404, 'Recette introuvable');
	return { recipe, utensils, allTagNames: tags.map((t) => t.name) };
};

export const actions: Actions = {
	default: async ({ request, params }) => {
		const input = parseRecipeForm(await request.formData());

		if (!input.title) {
			return fail(400, { error: 'Le titre est requis.' });
		}

		await updateRecipe(params.id, input);
		throw redirect(303, `/recettes/${params.id}`);
	},

	delete: async ({ params }) => {
		await deleteRecipe(params.id);
		throw redirect(303, '/recettes');
	}
};
