import { and, eq, gte, inArray, isNotNull, lte } from 'drizzle-orm';
import { db } from './db';
import { mealPlan, pantryItem, recipeIngredient, shoppingItem } from './db/schema';

export async function generateFromPlanning(dateFrom: string, dateTo: string) {
	const meals = await db
		.select({ id: mealPlan.id, recipeId: mealPlan.recipeId })
		.from(mealPlan)
		.where(
			and(gte(mealPlan.date, dateFrom), lte(mealPlan.date, dateTo), isNotNull(mealPlan.recipeId))
		);

	const recipeIds = [...new Set(meals.map((m) => m.recipeId!))];
	if (recipeIds.length === 0) return { added: 0, skippedInStock: 0 };

	const ingredients = await db
		.select()
		.from(recipeIngredient)
		.where(inArray(recipeIngredient.recipeId, recipeIds));

	const [pantry, pending] = await Promise.all([
		db.select({ name: pantryItem.name }).from(pantryItem),
		db.select({ name: shoppingItem.name }).from(shoppingItem).where(eq(shoppingItem.checked, false))
	]);

	const have = new Set(pantry.map((p) => p.name.trim().toLowerCase()));
	const alreadyPending = new Set(pending.map((p) => p.name.trim().toLowerCase()));

	// On ignore ce qui est déjà dans la liste OU déjà dans la réserve (stock).
	const skippedInStockNames = new Set<string>();
	const toInsert = ingredients.filter((ing) => {
		const key = ing.name.trim().toLowerCase();
		if (alreadyPending.has(key)) return false;
		if (have.has(key)) {
			skippedInStockNames.add(key); // déjà en stock : inutile de l'acheter
			return false;
		}
		alreadyPending.add(key); // évite les doublons entre ingrédients de la même génération
		return true;
	});

	if (toInsert.length === 0) {
		return { added: 0, skippedInStock: skippedInStockNames.size };
	}

	const mealByRecipe = new Map(meals.map((m) => [m.recipeId, m.id]));

	await db.insert(shoppingItem).values(
		toInsert.map((ing) => ({
			name: ing.name,
			quantity: ing.quantity,
			unit: ing.unit,
			source: 'auto' as const,
			mealPlanId: mealByRecipe.get(ing.recipeId) ?? null
		}))
	);

	return { added: toInsert.length, skippedInStock: skippedInStockNames.size };
}
