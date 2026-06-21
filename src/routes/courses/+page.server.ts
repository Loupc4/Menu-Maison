import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { shoppingItem } from '$lib/server/db/schema';
import { generateFromPlanning } from '$lib/server/shopping';
import { addDays, startOfWeekMonday, todayISO } from '$lib/date';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const items = await db.select().from(shoppingItem).orderBy(shoppingItem.category, shoppingItem.name);
	return { items };
};

export const actions: Actions = {
	addManual: async ({ request }) => {
		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Le nom est requis.' });

		await db.insert(shoppingItem).values({
			name,
			quantity: String(formData.get('quantity') ?? '').trim() || null,
			unit: String(formData.get('unit') ?? '').trim() || null,
			category: String(formData.get('category') ?? '').trim() || null,
			source: 'manual'
		});
	},

	toggle: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id'));
		const checked = formData.get('checked') === 'true';
		await db.update(shoppingItem).set({ checked: !checked }).where(eq(shoppingItem.id, id));
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		await db.delete(shoppingItem).where(eq(shoppingItem.id, String(formData.get('id'))));
	},

	clearChecked: async () => {
		await db.delete(shoppingItem).where(eq(shoppingItem.checked, true));
	},

	generate: async () => {
		const weekStart = startOfWeekMonday(todayISO());
		const result = await generateFromPlanning(weekStart, addDays(weekStart, 13));
		return { generated: result.added, skippedInStock: result.skippedInStock };
	}
};
