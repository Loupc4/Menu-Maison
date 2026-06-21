import { eq, inArray, like, or } from 'drizzle-orm';
import { db } from './db';
import {
	recipe,
	recipeIngredient,
	recipeTag,
	recipeUtensil,
	tag,
	utensil
} from './db/schema';

export type IngredientInput = { name: string; quantity?: string; unit?: string };

export type RecipeInput = {
	title: string;
	description?: string;
	instructions?: string;
	sourceUrl?: string;
	imageUrl?: string;
	prepMinutes?: number | null;
	cookMinutes?: number | null;
	servings?: number | null;
	calories?: number | null;
	ingredients: IngredientInput[];
	utensilIds: string[];
	tagNames: string[];
};

async function findOrCreateTags(tagNames: string[]) {
	const names = [...new Set(tagNames.map((n) => n.trim()).filter(Boolean))];
	if (names.length === 0) return [];

	const existing = await db.select().from(tag).where(inArray(tag.name, names));
	const existingNames = new Set(existing.map((t) => t.name));
	const toCreate = names.filter((n) => !existingNames.has(n));

	const created = toCreate.length
		? await db
				.insert(tag)
				.values(toCreate.map((name) => ({ name })))
				.returning()
		: [];

	return [...existing, ...created];
}

async function replaceRecipeRelations(
	recipeId: string,
	{ ingredients, utensilIds, tagNames }: Pick<RecipeInput, 'ingredients' | 'utensilIds' | 'tagNames'>
) {
	await db.delete(recipeIngredient).where(eq(recipeIngredient.recipeId, recipeId));
	await db.delete(recipeUtensil).where(eq(recipeUtensil.recipeId, recipeId));
	await db.delete(recipeTag).where(eq(recipeTag.recipeId, recipeId));

	const cleanIngredients = ingredients.filter((i) => i.name.trim());
	if (cleanIngredients.length) {
		await db.insert(recipeIngredient).values(
			cleanIngredients.map((ing, position) => ({
				recipeId,
				name: ing.name.trim(),
				quantity: ing.quantity?.trim() || null,
				unit: ing.unit?.trim() || null,
				position
			}))
		);
	}

	if (utensilIds.length) {
		await db
			.insert(recipeUtensil)
			.values(utensilIds.map((utensilId) => ({ recipeId, utensilId })));
	}

	const tags = await findOrCreateTags(tagNames);
	if (tags.length) {
		await db.insert(recipeTag).values(tags.map((t) => ({ recipeId, tagId: t.id })));
	}
}

export async function createRecipe(input: RecipeInput, createdBy: string) {
	const [created] = await db
		.insert(recipe)
		.values({
			title: input.title,
			description: input.description || null,
			instructions: input.instructions || null,
			sourceUrl: input.sourceUrl || null,
			imageUrl: input.imageUrl || null,
			prepMinutes: input.prepMinutes ?? null,
			cookMinutes: input.cookMinutes ?? null,
			servings: input.servings ?? null,
			calories: input.calories ?? null,
			createdBy
		})
		.returning();

	await replaceRecipeRelations(created.id, input);
	return created;
}

export async function updateRecipe(id: string, input: RecipeInput) {
	await db
		.update(recipe)
		.set({
			title: input.title,
			description: input.description || null,
			instructions: input.instructions || null,
			sourceUrl: input.sourceUrl || null,
			imageUrl: input.imageUrl || null,
			prepMinutes: input.prepMinutes ?? null,
			cookMinutes: input.cookMinutes ?? null,
			servings: input.servings ?? null,
			calories: input.calories ?? null,
			updatedAt: new Date()
		})
		.where(eq(recipe.id, id));

	await replaceRecipeRelations(id, input);
}

export async function deleteRecipe(id: string) {
	await db.delete(recipe).where(eq(recipe.id, id));
}

async function attachRelations<T extends { id: string }>(recipes: T[]) {
	if (recipes.length === 0) return [];
	const ids = recipes.map((r) => r.id);

	const utensilRows = await db
		.select({
			recipeId: recipeUtensil.recipeId,
			id: utensil.id,
			name: utensil.name,
			icon: utensil.icon
		})
		.from(recipeUtensil)
		.innerJoin(utensil, eq(recipeUtensil.utensilId, utensil.id))
		.where(inArray(recipeUtensil.recipeId, ids));

	const tagRows = await db
		.select({ recipeId: recipeTag.recipeId, id: tag.id, name: tag.name })
		.from(recipeTag)
		.innerJoin(tag, eq(recipeTag.tagId, tag.id))
		.where(inArray(recipeTag.recipeId, ids));

	return recipes.map((r) => ({
		...r,
		utensils: utensilRows.filter((u) => u.recipeId === r.id),
		tags: tagRows.filter((t) => t.recipeId === r.id)
	}));
}

export type RecipeSort = 'title' | 'time' | 'calories' | 'recent';

export async function listRecipes(filters: {
	search?: string;
	utensilId?: string;
	tagId?: string;
	sort?: RecipeSort;
}) {
	const conditions = [];
	if (filters.search) {
		conditions.push(
			or(like(recipe.title, `%${filters.search}%`), like(recipe.description, `%${filters.search}%`))
		);
	}

	const rows = await db
		.select()
		.from(recipe)
		.where(conditions.length ? conditions[0] : undefined)
		.orderBy(recipe.title);

	let withRelations = await attachRelations(rows);

	if (filters.utensilId) {
		withRelations = withRelations.filter((r) => r.utensils.some((u) => u.id === filters.utensilId));
	}
	if (filters.tagId) {
		withRelations = withRelations.filter((r) => r.tags.some((t) => t.id === filters.tagId));
	}

	const total = (r: (typeof withRelations)[number]) => (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);
	const nullsLast = (v: number | null | undefined) => (v == null || v === 0 ? Infinity : v);

	switch (filters.sort) {
		case 'time':
			withRelations.sort((a, b) => nullsLast(total(a)) - nullsLast(total(b)));
			break;
		case 'calories':
			withRelations.sort((a, b) => nullsLast(a.calories) - nullsLast(b.calories));
			break;
		case 'recent':
			withRelations.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
			break;
		// 'title' : déjà trié alphabétiquement par la requête
	}

	return withRelations;
}

export async function getRecipe(id: string) {
	const [found] = await db.select().from(recipe).where(eq(recipe.id, id));
	if (!found) return null;

	const ingredients = await db
		.select()
		.from(recipeIngredient)
		.where(eq(recipeIngredient.recipeId, id))
		.orderBy(recipeIngredient.position);

	const [withRelations] = await attachRelations([found]);

	return { ...withRelations, ingredients };
}

export async function listAllTags() {
	return db.select().from(tag).orderBy(tag.name);
}

export function parseRecipeForm(formData: FormData): RecipeInput {
	const names = formData.getAll('ingredientName').map(String);
	const quantities = formData.getAll('ingredientQuantity').map(String);
	const units = formData.getAll('ingredientUnit').map(String);

	const ingredients: IngredientInput[] = names
		.map((name, i) => ({ name, quantity: quantities[i], unit: units[i] }))
		.filter((ing) => ing.name.trim());

	const toInt = (value: FormDataEntryValue | null) => {
		const n = Number(value);
		return value && !Number.isNaN(n) ? n : null;
	};

	return {
		title: String(formData.get('title') ?? '').trim(),
		description: String(formData.get('description') ?? ''),
		instructions: String(formData.get('instructions') ?? ''),
		sourceUrl: String(formData.get('sourceUrl') ?? ''),
		imageUrl: String(formData.get('imageUrl') ?? ''),
		prepMinutes: toInt(formData.get('prepMinutes')),
		cookMinutes: toInt(formData.get('cookMinutes')),
		servings: toInt(formData.get('servings')),
		calories: toInt(formData.get('calories')),
		ingredients,
		utensilIds: formData.getAll('utensilIds').map(String),
		tagNames: String(formData.get('tags') ?? '')
			.split(',')
			.map((t) => t.trim())
			.filter(Boolean)
	};
}
