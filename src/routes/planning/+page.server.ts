import { db } from '$lib/server/db';
import { recipe, user, type MealSlot } from '$lib/server/db/schema';
import {
	clearMealSlot,
	getWeekPlan,
	markCooked,
	randomizeWeek,
	setExternalSlot,
	setMealSlot,
	toggleDayFlag,
	unmarkCooked
} from '$lib/server/planning';
import { addDays, startOfWeekMonday, todayISO } from '$lib/date';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const weekStart = startOfWeekMonday(url.searchParams.get('start') ?? todayISO());

	const [days, recipes, users] = await Promise.all([
		getWeekPlan(weekStart),
		db.select({ id: recipe.id, title: recipe.title }).from(recipe).orderBy(recipe.title),
		db.select({ id: user.id, name: user.name }).from(user)
	]);

	return {
		weekStart,
		prevWeek: addDays(weekStart, -7),
		nextWeek: addDays(weekStart, 7),
		days,
		recipes,
		users
	};
};

export const actions: Actions = {
	setRecipe: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		const recipeId = String(formData.get('recipeId') ?? '');

		if (!recipeId) {
			await clearMealSlot(date, slot);
			return;
		}

		await setMealSlot(date, slot, { recipeId, note: null, assignedTo: null });
	},

	setAssignedTo: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		const recipeId = String(formData.get('recipeId') ?? '') || null;
		const assignedToRaw = String(formData.get('assignedTo') ?? '');
		const currentAssignedTo = String(formData.get('currentAssignedTo') ?? '');

		const assignedTo = assignedToRaw === currentAssignedTo ? null : assignedToRaw || null;

		await setMealSlot(date, slot, { recipeId, note: null, assignedTo });
	},

	setExternal: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		const note = String(formData.get('note') ?? '').trim() || null;
		await setExternalSlot(date, slot, note);
	},

	clearSlot: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		await clearMealSlot(date, slot);
	},

	randomize: async ({ request }) => {
		const formData = await request.formData();
		const weekStart = startOfWeekMonday(String(formData.get('weekStart') ?? todayISO()));
		const count = await randomizeWeek(weekStart);
		return { randomized: count };
	},

	markCooked: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		const removeIds = formData.getAll('removeId').map(String);
		await markCooked(date, slot, removeIds);
	},

	unmarkCooked: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const slot = String(formData.get('slot')) as MealSlot;
		await unmarkCooked(date, slot);
	},

	toggleFlag: async ({ request }) => {
		const formData = await request.formData();
		const date = String(formData.get('date'));
		const field = String(formData.get('field')) as 'isCookingDay' | 'isShoppingDay';
		await toggleDayFlag(date, field);
	}
};
