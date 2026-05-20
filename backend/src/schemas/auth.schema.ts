import { z } from 'zod';

// 1. ZOD SCHEMAS (Keep these exactly as they are)
export const registerZodSchema = z.object({
	email: z.string({ required_error: "Email is required" })
		.email({ message: "Invalid email syntax format" }),
	password: z.string({ required_error: "Password is required" })
		.min(6, { message: "Password must be at least 6 characters long" })
});

export const loginZodSchema = z.object({
	email: z.string({ required_error: "Email is required" }).email({ message: "Invalid email syntax format" }),
	password: z.string({ required_error: "Password is required" })
});

// 2. FASTIFY SCHEMAS (FIX: Remove the 'body' validation rules)
export const registerFastifySchema = {
	// Body block removed so Ajv doesn't intercept before Zod runs
	response: {
		201: {
			type: 'object',
			properties: {
				message: { type: 'string' }
			}
		},
		400: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		}
	}
};

export const loginFastifySchema = {
	// Body block removed so Ajv doesn't intercept before Zod runs
	response: {
		200: {
			type: 'object',
			properties: {
				message: { type: 'string' }
			}
		},
		400: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		},
		401: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		}
	}
};
