import { redirect } from '@sveltejs/kit';
import { deleteSessionCookie, getSessionCookie, invalidateSession } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const sessionId = getSessionCookie(event);
	if (sessionId) {
		await invalidateSession(sessionId);
		deleteSessionCookie(event);
	}
	throw redirect(303, '/login');
};
