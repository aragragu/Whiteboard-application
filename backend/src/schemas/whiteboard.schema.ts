import { z } from 'zod';

// 1. ZOD SCHEMAS (Keep these exactly as they are)
export const saveWhiteboardZodSchema = z.object({
	state: z.string({ required_error: "Whiteboard state layout string data is required" })
});

// 2. FASTIFY SCHEMAS (FIX: Remove the 'body' validation rules)
export const getWhiteboardFastifySchema = {
	response: {
		200: {
			type: 'object',
			required: ['state'],
			properties: {
				state: { type: 'string' }
			}
		},
		500: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		}
	}
};

export const saveWhiteboardFastifySchema = {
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
		500: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		}
	}
};

export const uploadImageFastifySchema = {
	response: {
		201: {
			type: 'object',
			required: ['url'],
			properties: {
				url: { type: 'string' }
			}
		},
		400: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		},
		500: {
			type: 'object',
			properties: {
				error: { type: 'string' }
			}
		}
	}
};
