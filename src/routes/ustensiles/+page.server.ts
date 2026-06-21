import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { utensil } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const utensils = await db.select().from(utensil).orderBy(utensil.name);
	return { utensils };
};

export const actions: Actions = {
	create: async ({ request }) => {
		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const icon = String(formData.get('icon') ?? '').trim() || '🍴';

		if (!name) return fail(400, { error: 'Le nom est requis.' });

		await db.insert(utensil).values({ name, icon }).onConflictDoNothing();
	},

	toggleOwned: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');
		const owned = formData.get('owned') === 'true';

		await db.update(utensil).set({ owned: !owned }).where(eq(utensil.id, id));
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');
		await db.delete(utensil).where(eq(utensil.id, id));
	}
};
