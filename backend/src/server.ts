import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

import { initializeDatabase } from './config/db';
import { env } from './config/env';
import { authRoutes } from './routes/auth.route';
import { whiteboardRoutes } from './routes/whiteboard.route';

const fastify: FastifyInstance = Fastify({
	logger: true,
	bodyLimit: env.BODY_LIMIT,
});

const staticUploadPath = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(staticUploadPath)) {
	fs.mkdirSync(staticUploadPath, { recursive: true });
}

async function registerPlugins() {
	await fastify.register(cors, {
		origin: env.FRONTEND_URL,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
	});

	await fastify.register(cookie, {
		secret: env.COOKIE_SECRET,
	});

	await fastify.register(jwt, {
		secret: env.JWT_SECRET,
		cookie: {
			cookieName: 'token',
			signed: false,
		},
	});

	await fastify.register(multipart, {
		limits: { fileSize: 5 * 1024 * 1024 },
	});

	await fastify.register(fastifyStatic, {
		root: staticUploadPath,
		prefix: '/uploads/',
	});

	fastify.get('/health', async (_req, reply) => {
		return reply.status(200).send({ status: 'ok' });
	});

	await fastify.register(authRoutes, { prefix: '/api/auth' });
	await fastify.register(whiteboardRoutes, { prefix: '/api' });
}

async function startServer() {
	try {
		initializeDatabase();
		await registerPlugins();

		await fastify.listen({ port: env.PORT, host: env.HOST });
		console.log(`Backend running at: http://${env.HOST}:${env.PORT}`);
	} catch (error) {
		fastify.log.error(error);
		process.exit(1);
	}
}

startServer();
