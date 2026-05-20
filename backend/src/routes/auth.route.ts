import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { db } from '../config/db';
import {
	registerFastifySchema,
	loginFastifySchema,
	registerZodSchema,
	loginZodSchema
} from '../schemas/auth.schema';

export async function authRoutes(fastify: FastifyInstance) {

	// =========================================================================
	// REGISTER ROUTE
	// =========================================================================
	fastify.post('/register', { schema: registerFastifySchema }, async (request: FastifyRequest, reply: FastifyReply) => {
		// Validate request data with our matching Zod schema rules
		const result = registerZodSchema.safeParse(request.body);

		if (!result.success) {
			const firstErrorMessage = result.error.errors[0].message;
			return reply.status(400).send({ error: firstErrorMessage });
		}

		try {
			const { email, password } = result.data;

			const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
			if (existingUser) {
				return reply.status(400).send({ error: 'This email is already registered' });
			}

			const hashedPassword = await bcrypt.hash(password, 10);

			const insertQuery = db.prepare('INSERT INTO users (email, password) VALUES (?, ?)');
			insertQuery.run(email.toLowerCase(), hashedPassword);

			return reply.status(201).send({ message: 'User registered successfully!' });

		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error during registration' });
		}
	});

	// =========================================================================
	// LOGIN ROUTE
	// =========================================================================
	fastify.post('/login', { schema: loginFastifySchema }, async (request: FastifyRequest, reply: FastifyReply) => {
		const result = loginZodSchema.safeParse(request.body);

		if (!result.success) {
			const firstErrorMessage = result.error.errors[0].message;
			return reply.status(400).send({ error: firstErrorMessage });
		}

		try {
			const { email, password } = result.data;

			const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as any;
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
				secure: process.env.NODE_ENV === 'production',
				sameSite: 'lax',
				maxAge: 60 * 60 * 24 // 24 hours
			});

			return reply.status(200).send({ message: 'Logged in successfully' });

		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error during login' });
		}
	});

	// =========================================================================
	// LOGOUT ROUTE
	// =========================================================================
	fastify.post('/logout', async (request: FastifyRequest, reply: FastifyReply) => {
		reply.clearCookie('token', { path: '/' });
		return reply.status(200).send({ message: 'Logged out successfully' });
	});
}
