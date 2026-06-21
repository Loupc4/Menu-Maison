import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { createSession, setSessionCookie, verifyPassword } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	return { redirectTo: url.searchParams.get('redirectTo') ?? '/' };
};

export const actions: Actions = {
	default: async (event) => {
		const formData = await event.request.formData();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') ?? '');
		const redirectTo = String(formData.get('redirectTo') ?? '/');

		if (!email || !password) {
			return fail(400, { error: 'Email et mot de passe requis.', email });
		}

		const [existing] = await db.select().from(user).where(eq(user.email, email));

		if (!existing || !verifyPassword(password, existing.passwordHash)) {
			return fail(400, { error: 'Email ou mot de passe incorrect.', email });
		}

		const { id, expiresAt } = await createSession(existing.id);
		setSessionCookie(event, id, expiresAt);

		throw redirect(303, redirectTo.startsWith('/') ? redirectTo : '/');
	}
};
