import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';


// Verify and track direct relational database connections
import { db } from './config/db';
dotenv.config();

// Route targets
import { authRoutes } from './routes/auth.route';
import { whiteboardRoutes } from './routes/whiteboard.route';

const fastify: FastifyInstance = Fastify({
	logger: true
});

// FIX: Elimination of fallback tokens during active deployment pipelines
if (!process.env.JWT_SECRET || !process.env.COOKIE_SECRET) {
	console.error("FATAL MISCONFIGURATION ERROR: JWT_SECRET or COOKIE_SECRET environment parameters are empty.");
	process.exit(1);
}

const staticUploadPath = path.resolve(process.env.UPLOAD_DIR ?? path.join(process.cwd(), 'uploads'));
if (!fs.existsSync(staticUploadPath)) {
	fs.mkdirSync(staticUploadPath, { recursive: true });
}

async function configureApplicationModules() {

	// 1. Core Web Client CORS link hooks
	await fastify.register(cors, {
		origin: process.env.FRONTEND_URL || 'http://localhost:3000',
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
	});

	// 2. Cookie processor setup
	await fastify.register(cookie, {
		secret: process.env.COOKIE_SECRET
	});

	// 3. JWT verification integration mapping directly to cookies
	await fastify.register(jwt, {
		secret: process.env.JWT_SECRET,
		cookie: {
			cookieName: 'token',
			signed: false
		}
	});

	// 4. Multi-part form stream configuration limits
	await fastify.register(multipart, {
		limits: {
			fileSize: 1024 * 1024 * 5
		}
	});

	// 5. Connect filesystem static media mount lookups
	await fastify.register(fastifyStatic, {
		root: staticUploadPath,
		prefix: '/uploads/'
	});



	// Mount clean linear API routes
	await fastify.register(authRoutes, { prefix: '/api/auth' });
	await fastify.register(whiteboardRoutes, { prefix: '/api' });
}

async function startEngineBootstrap() {
	try {
		console.log("Starting backend structural components...");
		await configureApplicationModules();

		const instancePort = Number(process.env.PORT) || 3001;
		const bindHostAddress = process.env.HOST || '0.0.0.0';

		await fastify.listen({ port: instancePort, host: bindHostAddress });
		console.log(`Whiteboard Backend operational at: http://${bindHostAddress}:${instancePort}`);

	} catch (error) {
		fastify.log.error(error);
		process.exit(1);
	}
}

startEngineBootstrap();
