import { FastifyRequest, FastifyReply } from 'fastify';
import { getDb } from '../config/db';

declare module '@fastify/jwt' {
	interface FastifyJWT {
		payload: { id: number; email: string };
		user: { id: number; email: string };
	}
}

export async function checkAuthentication(request: FastifyRequest, reply: FastifyReply) {
	try {
		// jwtVerify reads the token from the cookie automatically (configured in server.ts)
		// and throws if it's missing, expired, or invalid.
		const payload = await request.jwtVerify<{ id: number; email: string }>();

		// Guard against stale cookies: token may decode, but the user row may have been wiped.
		const db = getDb();
		const user = db
			.prepare('SELECT id, email FROM users WHERE id = ?')
			.get(payload.id) as { id: number; email: string } | undefined;

		if (!user) {
			reply.clearCookie('token', { path: '/' });
			return reply.status(401).send({ error: 'Session user no longer exists. Please log in again.' });
		}

		request.user = user;
	} catch {
		return reply.status(401).send({ error: 'Invalid or expired authentication session.' });
	}
}
