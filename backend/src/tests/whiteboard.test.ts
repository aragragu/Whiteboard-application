import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import supertest from 'supertest';
import { buildApp } from '../app';

let app: Awaited<ReturnType<typeof buildApp>>;
let authCookies: string[];

async function registerAndLogin(email: string, password = '123456') {
	await supertest(app.server).post('/api/auth/register').send({ email, password });
	const res = await supertest(app.server).post('/api/auth/login').send({ email, password });
	const raw = res.headers['set-cookie'];
	return Array.isArray(raw) ? raw : [raw as string];
}

beforeAll(async () => {
	app = await buildApp();
	await app.ready();
	authCookies = await registerAndLogin('board@test.com');
});

afterAll(async () => {
	await app.close();
});

describe('Whiteboard', () => {

	it('blocks unauthenticated GET', async () => {
		const res = await supertest(app.server).get('/api/whiteboard');
		expect(res.status).toBe(401);
	});

	it('blocks unauthenticated POST save', async () => {
		const res = await supertest(app.server)
			.post('/api/whiteboard/save')
			.send({ state: '[]' });
		expect(res.status).toBe(401);
	});

	it('returns empty state for a new user', async () => {
		const res = await supertest(app.server)
			.get('/api/whiteboard')
			.set('Cookie', authCookies);

		expect(res.status).toBe(200);
		expect(res.body.state).toBe('[]');
	});

	it('saves whiteboard state', async () => {
		const res = await supertest(app.server)
			.post('/api/whiteboard/save')
			.set('Cookie', authCookies)
			.send({ state: JSON.stringify([{ id: '1', x: 10, y: 20 }]) });

		expect(res.status).toBe(200);
	});

	it('retrieves previously saved state', async () => {
		const state = JSON.stringify([{ id: 'abc', x: 5, y: 5 }]);

		await supertest(app.server)
			.post('/api/whiteboard/save')
			.set('Cookie', authCookies)
			.send({ state });

		const res = await supertest(app.server)
			.get('/api/whiteboard')
			.set('Cookie', authCookies);

		expect(res.status).toBe(200);
		expect(res.body.state).toBe(state);
	});

	it('rejects state that exceeds 5MB', async () => {
		const hugState = 'x'.repeat(5 * 1024 * 1024 + 1);

		const res = await supertest(app.server)
			.post('/api/whiteboard/save')
			.set('Cookie', authCookies)
			.send({ state: hugState });

		expect(res.status).toBe(400);
	});

	it('overwrites state on second save (upsert)', async () => {
		const cookies = await registerAndLogin('upsert@test.com');

		await supertest(app.server)
			.post('/api/whiteboard/save')
			.set('Cookie', cookies)
			.send({ state: '["first"]' });

		await supertest(app.server)
			.post('/api/whiteboard/save')
			.set('Cookie', cookies)
			.send({ state: '["second"]' });

		const res = await supertest(app.server)
			.get('/api/whiteboard')
			.set('Cookie', cookies);

		expect(res.body.state).toBe('["second"]');
	});
});
