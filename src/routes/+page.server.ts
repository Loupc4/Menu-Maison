import { and, eq, isNotNull, lte } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { dayPlan, mealPlan, pantryItem, recipe, shoppingItem } from '$lib/server/db/schema';
import { addDays, todayISO } from '$lib/date';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const today = todayISO();
	const soon = addDays(today, 5);

	const [todayMeals, todayFlags, pendingCount, expiringSoon] = await Promise.all([
		db
			.select({
				slot: mealPlan.slot,
				recipeId: mealPlan.recipeId,
				recipeTitle: recipe.title
			})
			.from(mealPlan)
			.leftJoin(recipe, eq(mealPlan.recipeId, recipe.id))
			.where(eq(mealPlan.date, today)),
		db.select().from(dayPlan).where(eq(dayPlan.date, today)),
		db.select({ id: shoppingItem.id }).from(shoppingItem).where(eq(shoppingItem.checked, false)),
		db
			.select()
			.from(pantryItem)
			.where(and(isNotNull(pantryItem.expiresAt), lte(pantryItem.expiresAt, soon)))
	]);

	return {
		today,
		todayMeals,
		todayFlags: todayFlags[0] ?? { isCookingDay: false, isShoppingDay: false },
		pendingShoppingCount: pendingCount.length,
		expiringSoon
	};
};
