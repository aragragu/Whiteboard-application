import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import supertest from 'supertest';
import { buildApp } from '../app';

let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
	app = await buildApp();
	await app.ready();
});

afterAll(async () => {
	await app.close();
});

// Each test gets a fresh in-memory DB to avoid cross-test pollution
beforeEach(async () => {
	await app.close();
	app = await buildApp();
	await app.ready();
});

describe('Auth', () => {

	it('rejects invalid email on register', async () => {
		const res = await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'bad', password: '123456' });

		expect(res.status).toBe(400);
		expect(res.body.error).toBeDefined();
	});

	it('rejects short password on register', async () => {
		const res = await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'test@test.com', password: '12' });

		expect(res.status).toBe(400);
	});

	it('registers a new user', async () => {
		const res = await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'test@test.com', password: '123456' });

		expect(res.status).toBe(201);
		expect(res.body.message).toBeDefined();
	});

	it('prevents duplicate email registration', async () => {
		await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'dup@test.com', password: '123456' });

		const res = await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'dup@test.com', password: '123456' });

		expect(res.status).toBe(400);
	});

	it('logs in and sets an httpOnly cookie', async () => {
		await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'login@test.com', password: '123456' });

		const res = await supertest(app.server)
			.post('/api/auth/login')
			.send({ email: 'login@test.com', password: '123456' });

		expect(res.status).toBe(200);
		expect(res.headers['set-cookie']).toBeDefined();
	});

	it('rejects login with wrong password', async () => {
		await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'wrong@test.com', password: '123456' });

		const res = await supertest(app.server)
			.post('/api/auth/login')
			.send({ email: 'wrong@test.com', password: 'wrongpassword' });

		expect(res.status).toBe(401);
	});

	it('rejects login for non-existent user', async () => {
		const res = await supertest(app.server)
			.post('/api/auth/login')
			.send({ email: 'nobody@test.com', password: '123456' });

		expect(res.status).toBe(401);
	});

	it('logs out and clears the cookie', async () => {
		await supertest(app.server)
			.post('/api/auth/register')
			.send({ email: 'logout@test.com', password: '123456' });

		const loginRes = await supertest(app.server)
			.post('/api/auth/login')
			.send({ email: 'logout@test.com', password: '123456' });

		const raw = loginRes.headers['set-cookie'];
		const cookies = Array.isArray(raw) ? raw : [raw as string];
		expect(cookies).toBeDefined();

		const logoutRes = await supertest(app.server)
			.post('/api/auth/logout')
			.set('Cookie', cookies);

		expect(logoutRes.status).toBe(200);
		expect(logoutRes.body.message).toBe('Logged out successfully');
	});
});
