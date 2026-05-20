import { FastifyRequest, FastifyReply } from 'fastify';

// Cast runtime extensions so TypeScript recognizes request context additions
declare module 'fastify' {
	interface FastifyRequest {
		user: {
			id: number;
			email: string;
		};
	}
}

export async function checkAuthentication(request: FastifyRequest, reply: FastifyReply) {
	try {
		// 1. Manually capture the token variable string out of your secure cookies
		const cookieToken = request.cookies.token;

		if (!cookieToken) {
			return reply.status(401).send({ error: 'Authentication token is missing. Please log in.' });
		}

		// 2. FIX: Hand the string payload directly to the verifier instance
		const decodedPayload = await request.jwtVerify<{ id: number; email: string }>();

		// 3. Attach the verification payload data context to the current thread request tracking
		request.user = decodedPayload;

	} catch (error) {
		return reply.status(401).send({ error: 'Invalid or expired authentication session.' });
	}
}
