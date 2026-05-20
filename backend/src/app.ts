import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';

import { initializeDatabase } from './config/db';
import { authRoutes } from './routes/auth.route';
import { whiteboardRoutes } from './routes/whiteboard.route';
import dotenv from 'dotenv';

dotenv.config();

export async function buildApp() {
	// Use in-memory SQLite so tests never pollute (or conflict with) the real DB
	process.env.DB_PATH = ':memory:';
	initializeDatabase();

	const app = Fastify({
		logger: false, // silence logs during tests
		bodyLimit: Number(process.env.BODY_LIMIT ?? 25 * 1024 * 1024),
	});

	await app.register(jwt, {
		secret: process.env.JWT_SECRET || 'test-secret-do-not-use-in-prod',
		cookie: { cookieName: 'token', signed: false },
	});

	await app.register(cookie, { secret: 'test-cookie-secret' });
	await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024 } });

	// Prefixes match server.ts exactly
	await app.register(authRoutes, { prefix: '/api/auth' });
	await app.register(whiteboardRoutes, { prefix: '/api' });

	return app;
}
