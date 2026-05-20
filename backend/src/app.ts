import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';

import { authRoutes } from './routes/auth.route';
import { whiteboardRoutes } from './routes/whiteboard.route';

export async function buildApp() {
	const app = Fastify();

	await app.register(jwt, {
		secret: process.env.JWT_SECRET || 'test-secret',
		cookie: {
			cookieName: 'token',
			signed: false,
		},
	});

	await app.register(cookie);
	await app.register(multipart);

	await app.register(authRoutes, { prefix: '/auth' });
	await app.register(whiteboardRoutes, { prefix: '/api' });

	return app;
}
