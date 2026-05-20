import { z } from 'zod';

const isTest = process.env.VITEST === 'true' || process.env.NODE_ENV === 'test';

const envSchema = z.object({
	JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
	COOKIE_SECRET: z.string().min(1, 'COOKIE_SECRET is required'),
	PORT: z.coerce.number().int().positive().default(3001),
	HOST: z.string().default('0.0.0.0'),
	FRONTEND_URL: z.string().default('http://localhost:3000'),
	UPLOAD_DIR: z.string().default('./uploads'),
	DB_PATH: z.string().default('./data/whiteboard.db'),
	BODY_LIMIT: z.coerce.number().int().positive().default(25 * 1024 * 1024),
	NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

// Inject safe defaults for tests so no .env file is required
if (isTest) {
	process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-do-not-use-in-prod';
	process.env.COOKIE_SECRET = process.env.COOKIE_SECRET || 'test-cookie-secret-do-not-use-in-prod';
	process.env.NODE_ENV = process.env.NODE_ENV || 'test';
}

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error('FATAL: Invalid environment configuration:');
	for (const err of parsed.error.errors) {
		console.error(`  ${err.path.join('.')}: ${err.message}`);
	}
	throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
