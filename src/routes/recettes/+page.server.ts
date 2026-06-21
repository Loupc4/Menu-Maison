import { db } from '$lib/server/db';
import { utensil } from '$lib/server/db/schema';
import { listAllTags, listRecipes, type RecipeSort } from '$lib/server/recipes';
import type { PageServerLoad } from './$types';

const SORTS: RecipeSort[] = ['title', 'time', 'calories', 'recent'];

export const load: PageServerLoad = async ({ url }) => {
	const search = url.searchParams.get('q') ?? '';
	const utensilId = url.searchParams.get('utensil') ?? '';
	const tagId = url.searchParams.get('tag') ?? '';
	const sortParam = url.searchParams.get('sort') ?? 'title';
	const sort: RecipeSort = SORTS.includes(sortParam as RecipeSort)
		? (sortParam as RecipeSort)
		: 'title';

	const [recipes, utensils, tags] = await Promise.all([
		listRecipes({ search, utensilId, tagId, sort }),
		db.select().from(utensil).orderBy(utensil.name),
		listAllTags()
	]);

	return { recipes, utensils, tags, filters: { search, utensilId, tagId, sort } };
};
