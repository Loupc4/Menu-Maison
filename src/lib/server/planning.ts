import { and, eq, inArray } from 'drizzle-orm';
import { db } from './db';
import { dayPlan, mealPlan, recipe, user, type MealSlot } from './db/schema';
import { weekDates } from '$lib/date';

export async function getWeekPlan(weekStart: string) {
	const dates = weekDates(weekStart);

	const [meals, flags] = await Promise.all([
		db
			.select({
				id: mealPlan.id,
				date: mealPlan.date,
				slot: mealPlan.slot,
				note: mealPlan.note,
				recipeId: mealPlan.recipeId,
				recipeTitle: recipe.title,
				assignedTo: mealPlan.assignedTo,
				assignedToName: user.name
			})
			.from(mealPlan)
			.leftJoin(recipe, eq(mealPlan.recipeId, recipe.id))
			.leftJoin(user, eq(mealPlan.assignedTo, user.id))
			.where(inArray(mealPlan.date, dates)),
		db.select().from(dayPlan).where(inArray(dayPlan.date, dates))
	]);

	return dates.map((date) => ({
		date,
		dayFlags: flags.find((f) => f.date === date) ?? {
			date,
			isCookingDay: false,
			isShoppingDay: false
		},
		midi: meals.find((m) => m.date === date && m.slot === 'midi') ?? null,
		soir: meals.find((m) => m.date === date && m.slot === 'soir') ?? null
	}));
}

export async function setMealSlot(
	date: string,
	slot: MealSlot,
	data: { recipeId: string | null; note: string | null; assignedTo: string | null }
) {
	const [existing] = await db
		.select({ id: mealPlan.id })
		.from(mealPlan)
		.where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));

	if (existing) {
		await db.update(mealPlan).set(data).where(eq(mealPlan.id, existing.id));
	} else {
		await db.insert(mealPlan).values({ date, slot, ...data });
	}
}

export async function clearMealSlot(date: string, slot: MealSlot) {
	await db.delete(mealPlan).where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));
}

export async function toggleDayFlag(date: string, field: 'isCookingDay' | 'isShoppingDay') {
	const [existing] = await db.select().from(dayPlan).where(eq(dayPlan.date, date));

	if (existing) {
		await db
			.update(dayPlan)
			.set({ [field]: !existing[field] })
			.where(eq(dayPlan.date, date));
	} else {
		await db.insert(dayPlan).values({ date, [field]: true });
	}
}
