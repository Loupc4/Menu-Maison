import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { createSession, hashPassword, setSessionCookie } from '$lib/server/auth';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async (event) => {
		const formData = await event.request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!name || !email || !password) {
			return fail(400, { error: 'Tous les champs sont requis.', name, email });
		}

		if (password.length < 8) {
			return fail(400, {
				error: 'Le mot de passe doit faire au moins 8 caractères.',
				name,
				email
			});
		}

		const [existing] = await db.select().from(user).where(eq(user.email, email));
		if (existing) {
			return fail(400, { error: 'Un compte existe déjà avec cet email.', name, email });
		}

		const [created] = await db
			.insert(user)
			.values({ name, email, passwordHash: hashPassword(password) })
			.returning();

		const { id, expiresAt } = await createSession(created.id);
		setSessionCookie(event, id, expiresAt);

		throw redirect(303, '/');
	}
};
