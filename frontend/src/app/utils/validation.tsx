import { z } from 'zod';

export const loginSchema = z.object({
	email: z
		.string()
		.min(1, { message: 'Email address is required' })
		.email({ message: 'Invalid email syntax format' }),
	password: z
		.string()
		.min(1, { message: 'Password is required' }),
});

export const registerSchema = z.object({
	email: z
		.string()
		.min(1, { message: 'Email address is required' })
		.email({ message: 'Invalid email syntax format' }),
	password: z
		.string()
		.min(6, { message: 'Password must be at least 6 characters long' }),
	confirmPassword: z
		.string()
		.min(1, { message: 'Please confirm your password' }),
}).refine((data) => data.password === data.confirmPassword, {
	message: 'Passwords do not match',
	path: ['confirmPassword'],
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
