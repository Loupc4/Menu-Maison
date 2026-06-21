import { db } from '$lib/server/db';
import { utensil } from '$lib/server/db/schema';
import { listAllTags, listRecipes } from '$lib/server/recipes';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const search = url.searchParams.get('q') ?? '';
	const utensilId = url.searchParams.get('utensil') ?? '';
	const tagId = url.searchParams.get('tag') ?? '';

	const [recipes, utensils, tags] = await Promise.all([
		listRecipes({ search, utensilId, tagId }),
		db.select().from(utensil).orderBy(utensil.name),
		listAllTags()
	]);

	return { recipes, utensils, tags, filters: { search, utensilId, tagId } };
};
