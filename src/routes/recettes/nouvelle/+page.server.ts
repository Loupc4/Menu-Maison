import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { utensil } from '$lib/server/db/schema';
import { createRecipe, listAllTags, parseRecipeForm } from '$lib/server/recipes';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [utensils, tags] = await Promise.all([
		db.select().from(utensil).orderBy(utensil.name),
		listAllTags()
	]);
	return { utensils, allTagNames: tags.map((t) => t.name) };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const input = parseRecipeForm(await request.formData());

		if (!input.title) {
			return fail(400, { error: 'Le titre est requis.' });
		}

		const created = await createRecipe(input, locals.user!.id);
		throw redirect(303, `/recettes/${created.id}`);
	}
};
