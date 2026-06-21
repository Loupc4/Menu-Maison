import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { pantryItem } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const items = await db.select().from(pantryItem).orderBy(pantryItem.category, pantryItem.name);
	return { items };
};

export const actions: Actions = {
	create: async ({ request }) => {
		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Le nom est requis.' });

		await db.insert(pantryItem).values({
			name,
			quantity: String(formData.get('quantity') ?? '').trim() || null,
			unit: String(formData.get('unit') ?? '').trim() || null,
			category: String(formData.get('category') ?? '').trim() || null,
			location: String(formData.get('location') ?? '').trim() || null,
			expiresAt: String(formData.get('expiresAt') ?? '').trim() || null
		});
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id'));

		await db
			.update(pantryItem)
			.set({
				quantity: String(formData.get('quantity') ?? '').trim() || null,
				unit: String(formData.get('unit') ?? '').trim() || null,
				updatedAt: new Date()
			})
			.where(eq(pantryItem.id, id));
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		await db.delete(pantryItem).where(eq(pantryItem.id, String(formData.get('id'))));
	}
};
