import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { getDb } from '../config/db';
import {
	registerFastifySchema,
	loginFastifySchema,
	registerZodSchema,
	loginZodSchema,
} from '../schemas/auth.schema';
import { env } from '../config/env';

interface UserRow {
	id: number;
	email: string;
	password: string;
}

export async function authRoutes(fastify: FastifyInstance) {

	// ── Register ──────────────────────────────────────────────────────────────
	fastify.post('/register', { schema: registerFastifySchema }, async (req: FastifyRequest, reply: FastifyReply) => {
		const result = registerZodSchema.safeParse(req.body);
		if (!result.success) {
			return reply.status(400).send({ error: result.error.errors[0].message });
		}

		try {
			const { email, password } = result.data;
			const db = getDb();

			const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
			if (existing) {
				return reply.status(400).send({ error: 'This email is already registered' });
			}

			const hashedPassword = await bcrypt.hash(password, 10);
			db.prepare('INSERT INTO users (email, password) VALUES (?, ?)').run(email.toLowerCase(), hashedPassword);

			return reply.status(201).send({ message: 'User registered successfully!' });
		} catch (error) {
			req.log.error(error, 'Registration failed');
			return reply.status(500).send({ error: 'Internal server error during registration' });
		}
	});

	// ── Login ─────────────────────────────────────────────────────────────────
	fastify.post('/login', { schema: loginFastifySchema }, async (req: FastifyRequest, reply: FastifyReply) => {
		const result = loginZodSchema.safeParse(req.body);
		if (!result.success) {
			return reply.status(400).send({ error: result.error.errors[0].message });
		}

		try {
			const { email, password } = result.data;
			const db = getDb();

			const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as UserRow | undefined;
			if (!user) {
				return reply.status(401).send({ error: 'Invalid email or password' });
			}

			const passwordMatches = await bcrypt.compare(password, user.password);
			if (!passwordMatches) {
				return reply.status(401).send({ error: 'Invalid email or password' });
			}

			const token = fastify.jwt.sign({ id: user.id, email: user.email });

			reply.setCookie('token', token, {
				path: '/',
				httpOnly: true,
				secure: env.NODE_ENV === 'production',
				sameSite: 'lax',
				maxAge: 60 * 60 * 24,
			});

			return reply.status(200).send({ message: 'Logged in successfully' });
		} catch (error) {
			req.log.error(error, 'Login failed');
			return reply.status(500).send({ error: 'Internal server error during login' });
		}
	});


	fastify.get('/me', async (req: FastifyRequest, reply: FastifyReply) => {
		try {
			await req.jwtVerify();
			const user = req.user as { id: number; email: string };
			return reply.status(200).send({ user: { id: user.id, email: user.email } });
		} catch {
			return reply.status(401).send({ error: 'Not authenticated' });
		}
	});

	// ── Logout ────────────────────────────────────────────────────────────────
	fastify.post('/logout', async (_req: FastifyRequest, reply: FastifyReply) => {
		reply.clearCookie('token', { path: '/' });
		return reply.status(200).send({ message: 'Logged out successfully' });
	});
}
