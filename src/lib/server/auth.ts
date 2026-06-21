import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { session, user } from './db/schema';
import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';

// Sur un réseau local en HTTP, le cookie NE DOIT PAS avoir le flag Secure
// (sinon le navigateur le refuse et la session ne tient pas). Par défaut donc
// non-Secure. Passe COOKIE_SECURE=true uniquement si tu sers le site en HTTPS.
const COOKIE_SECURE = env.COOKIE_SECURE === 'true';

const SESSION_COOKIE = 'session';
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30; // 30 jours
const RENEW_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 15; // renouvelle si < 15 jours restants

export function hashPassword(password: string): string {
	const salt = randomBytes(16).toString('hex');
	const hash = scryptSync(password, salt, 64).toString('hex');
	return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
	const [salt, hash] = stored.split(':');
	if (!salt || !hash) return false;
	const hashBuffer = Buffer.from(hash, 'hex');
	const candidate = scryptSync(password, salt, 64);
	if (candidate.length !== hashBuffer.length) return false;
	return timingSafeEqual(candidate, hashBuffer);
}

function generateSessionId(): string {
	return randomBytes(32).toString('hex');
}

export async function createSession(userId: string) {
	const id = generateSessionId();
	const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
	await db.insert(session).values({ id, userId, expiresAt });
	return { id, expiresAt };
}

export async function validateSession(sessionId: string) {
	const [result] = await db
		.select({
			session,
			user: { id: user.id, email: user.email, name: user.name }
		})
		.from(session)
		.innerJoin(user, eq(session.userId, user.id))
		.where(eq(session.id, sessionId));

	if (!result) return { session: null, user: null };

	if (Date.now() >= result.session.expiresAt.getTime()) {
		await db.delete(session).where(eq(session.id, sessionId));
		return { session: null, user: null };
	}

	if (Date.now() >= result.session.expiresAt.getTime() - RENEW_THRESHOLD_MS) {
		const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
		await db.update(session).set({ expiresAt }).where(eq(session.id, sessionId));
		result.session.expiresAt = expiresAt;
	}

	return { session: result.session, user: result.user };
}

export async function invalidateSession(sessionId: string) {
	await db.delete(session).where(eq(session.id, sessionId));
}

export function setSessionCookie(event: RequestEvent, sessionId: string, expiresAt: Date) {
	event.cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		expires: expiresAt,
		httpOnly: true,
		sameSite: 'lax',
		secure: COOKIE_SECURE
	});
}

export function deleteSessionCookie(event: RequestEvent) {
	event.cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function getSessionCookie(event: RequestEvent) {
	return event.cookies.get(SESSION_COOKIE);
}
