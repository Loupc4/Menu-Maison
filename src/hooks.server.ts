import type { Handle } from '@sveltejs/kit';
import { redirect } from '@sveltejs/kit';
import {
	getSessionCookie,
	validateSession,
	setSessionCookie,
	deleteSessionCookie
} from '$lib/server/auth';

const PUBLIC_PATHS = ['/login', '/register'];

export const handle: Handle = async ({ event, resolve }) => {
	const sessionId = getSessionCookie(event);

	if (!sessionId) {
		event.locals.user = null;
	} else {
		const { session, user } = await validateSession(sessionId);
		if (session && user) {
			setSessionCookie(event, session.id, session.expiresAt);
			event.locals.user = user;
		} else {
			deleteSessionCookie(event);
			event.locals.user = null;
		}
	}

	const isPublic = PUBLIC_PATHS.includes(event.url.pathname);

	if (!event.locals.user && !isPublic) {
		throw redirect(303, `/login?redirectTo=${encodeURIComponent(event.url.pathname)}`);
	}

	if (event.locals.user && isPublic) {
		throw redirect(303, '/');
	}

	return resolve(event);
};
