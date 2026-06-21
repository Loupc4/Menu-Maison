import { and, eq, inArray } from 'drizzle-orm';
import { db } from './db';
import {
	dayPlan,
	mealPlan,
	pantryItem,
	recipe,
	recipeIngredient,
	user,
	type MealSlot
} from './db/schema';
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
				isExternal: mealPlan.isExternal,
				cookedAt: mealPlan.cookedAt,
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
	data: {
		recipeId: string | null;
		note: string | null;
		assignedTo: string | null;
		isExternal?: boolean;
	}
) {
	const values = {
		recipeId: data.recipeId,
		note: data.note,
		assignedTo: data.assignedTo,
		isExternal: data.isExternal ?? false
	};

	const [existing] = await db
		.select({ id: mealPlan.id })
		.from(mealPlan)
		.where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));

	if (existing) {
		await db.update(mealPlan).set(values).where(eq(mealPlan.id, existing.id));
	} else {
		await db.insert(mealPlan).values({ date, slot, ...values });
	}
}

export async function setExternalSlot(date: string, slot: MealSlot, note: string | null) {
	await setMealSlot(date, slot, { recipeId: null, note, assignedTo: null, isExternal: true });
}

export async function clearMealSlot(date: string, slot: MealSlot) {
	await db.delete(mealPlan).where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));
}

// Remplit les créneaux VIDES de la semaine avec des recettes au hasard,
// sans répéter le même plat deux créneaux de suite.
export async function randomizeWeek(weekStart: string) {
	const dates = weekDates(weekStart);
	const slots: MealSlot[] = ['midi', 'soir'];

	const recipes = await db.select({ id: recipe.id }).from(recipe);
	if (recipes.length === 0) return 0;

	const existing = await db
		.select({
			date: mealPlan.date,
			slot: mealPlan.slot,
			recipeId: mealPlan.recipeId,
			isExternal: mealPlan.isExternal
		})
		.from(mealPlan)
		.where(inArray(mealPlan.date, dates));

	const pickRandom = (avoid: string | null) => {
		let id = recipes[Math.floor(Math.random() * recipes.length)].id;
		for (let guard = 0; recipes.length > 1 && id === avoid && guard < 12; guard++) {
			id = recipes[Math.floor(Math.random() * recipes.length)].id;
		}
		return id;
	};

	let previous: string | null = null;
	let filled = 0;

	for (const date of dates) {
		for (const slot of slots) {
			const current = existing.find((m) => m.date === date && m.slot === slot);
			if (current && (current.recipeId || current.isExternal)) {
				previous = current.recipeId ?? null; // garde le contexte pour éviter un doublon adjacent
				continue;
			}
			const recipeId = pickRandom(previous);
			await setMealSlot(date, slot, { recipeId, note: null, assignedTo: null, isExternal: false });
			previous = recipeId;
			filled++;
		}
	}

	return filled;
}

// Pour la confirmation « cuisiné » : ingrédients de la recette du créneau + articles
// du stock qui semblent correspondre (par nom), à proposer au retrait.
export async function getCookMatches(date: string, slot: MealSlot) {
	const [meal] = await db
		.select({ recipeId: mealPlan.recipeId, recipeTitle: recipe.title })
		.from(mealPlan)
		.leftJoin(recipe, eq(mealPlan.recipeId, recipe.id))
		.where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));

	if (!meal?.recipeId) {
		return { recipeTitle: null, ingredients: [] as string[], matches: [] };
	}

	const [ings, pantry] = await Promise.all([
		db
			.select({ name: recipeIngredient.name })
			.from(recipeIngredient)
			.where(eq(recipeIngredient.recipeId, meal.recipeId)),
		db.select().from(pantryItem)
	]);

	const lines = ings.map((i) => i.name);
	const lowerLines = lines.map((l) => l.toLowerCase());

	const matches = pantry
		.filter((p) => {
			const n = p.name.trim().toLowerCase();
			return n.length > 1 && lowerLines.some((l) => l.includes(n));
		})
		.map((p) => ({
			id: p.id,
			name: p.name,
			quantity: p.quantity,
			unit: p.unit,
			location: p.location
		}));

	return { recipeTitle: meal.recipeTitle, ingredients: lines, matches };
}

export async function markCooked(date: string, slot: MealSlot, removePantryIds: string[]) {
	if (removePantryIds.length) {
		await db.delete(pantryItem).where(inArray(pantryItem.id, removePantryIds));
	}
	await db
		.update(mealPlan)
		.set({ cookedAt: new Date() })
		.where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));
}

export async function unmarkCooked(date: string, slot: MealSlot) {
	await db
		.update(mealPlan)
		.set({ cookedAt: null })
		.where(and(eq(mealPlan.date, date), eq(mealPlan.slot, slot)));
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
