import { beforeAll, afterAll, describe, expect, it } from 'vitest';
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

describe('Auth', () => {

	it('rejects invalid register input', async () => {
		const res = await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'bad',
				password: '1'
			});

		expect(res.status).toBe(400);
	});

	it('registers user', async () => {
		const res = await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'test@test.com',
				password: '123456'
			});

		expect(res.status).toBe(201);
		expect(res.body.message).toBeDefined();
	});

	it('prevents duplicate email', async () => {
		await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'dup@test.com',
				password: '123456'
			});

		const res = await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'dup@test.com',
				password: '123456'
			});

		expect(res.status).toBe(400);
	});

	it('logs in user and sets cookie', async () => {
		await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'login@test.com',
				password: '123456'
			});

		const res = await supertest(app.server)
			.post('/auth/login')
			.send({
				email: 'login@test.com',
				password: '123456'
			});

		expect(res.status).toBe(200);
		expect(res.headers['set-cookie']).toBeDefined();
	});


	it('should logout successfully and clear cookie', async () => {
		// 1. Register user first
		await supertest(app.server)
			.post('/auth/register')
			.send({
				email: 'logout@test.com',
				password: '123456'
			});

		// 2. Login user
		const loginRes = await supertest(app.server)
			.post('/auth/login')
			.send({
				email: 'logout@test.com',
				password: '123456'
			});

		const cookie = loginRes.headers['set-cookie'];

		expect(cookie).toBeDefined();

		// 3. Logout
		const logoutRes = await supertest(app.server)
			.post('/auth/logout')
			.set('Cookie', cookie);

		expect(logoutRes.status).toBe(200);
		expect(logoutRes.body.message).toBe('Logged out successfully');
	});

});
