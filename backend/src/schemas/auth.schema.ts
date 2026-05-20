import { z } from 'zod';

// ── Zod (runtime validation) ──────────────────────────────────────────────────
export const registerZodSchema = z.object({
	email: z.string({ required_error: 'Email is required' }).email({ message: 'Invalid email format' }),
	password: z.string({ required_error: 'Password is required' }).min(6, { message: 'Password must be at least 6 characters' }),
});

export const loginZodSchema = z.object({
	email: z.string({ required_error: 'Email is required' }).email({ message: 'Invalid email format' }),
	password: z.string({ required_error: 'Password is required' }),
});

// ── Fastify (serialization only — Zod handles validation) ────────────────────
export const registerFastifySchema = {
	response: {
		201: { type: 'object', properties: { message: { type: 'string' } } },
		400: { type: 'object', properties: { error: { type: 'string' } } },
		500: { type: 'object', properties: { error: { type: 'string' } } },
	},
};

export const loginFastifySchema = {
	response: {
		200: { type: 'object', properties: { message: { type: 'string' } } },
		400: { type: 'object', properties: { error: { type: 'string' } } },
		401: { type: 'object', properties: { error: { type: 'string' } } },
		500: { type: 'object', properties: { error: { type: 'string' } } },
	},
};
