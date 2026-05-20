import { FastifyRequest, FastifyReply } from 'fastify';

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
		request.user = payload;
	} catch {
		return reply.status(401).send({ error: 'Invalid or expired authentication session.' });
	}
}
