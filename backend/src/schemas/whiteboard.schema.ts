import { z } from 'zod';

// ── Zod ───────────────────────────────────────────────────────────────────────
export const saveWhiteboardZodSchema = z.object({
	// 5MB cap prevents a client from writing an arbitrarily large string to the DB
	state: z.string({ required_error: 'Whiteboard state is required' })
		.max(5 * 1024 * 1024, { message: 'Whiteboard state too large (max 5MB)' }),
});

// ── Fastify ───────────────────────────────────────────────────────────────────
export const getWhiteboardFastifySchema = {
	response: {
		200: {
			type: 'object',
			required: ['state'],
			properties: { state: { type: 'string' } },
		},
		401: { type: 'object', properties: { error: { type: 'string' } } },
		500: { type: 'object', properties: { error: { type: 'string' } } },
	},
};

export const saveWhiteboardFastifySchema = {
	response: {
		200: { type: 'object', properties: { message: { type: 'string' } } },
		400: { type: 'object', properties: { error: { type: 'string' } } },
		401: { type: 'object', properties: { error: { type: 'string' } } },
		500: { type: 'object', properties: { error: { type: 'string' } } },
	},
};

export const uploadImageFastifySchema = {
	response: {
		201: {
			type: 'object',
			required: ['url'],
			properties: { url: { type: 'string' } },
		},
		400: { type: 'object', properties: { error: { type: 'string' } } },
		401: { type: 'object', properties: { error: { type: 'string' } } },
		500: { type: 'object', properties: { error: { type: 'string' } } },
	},
};
