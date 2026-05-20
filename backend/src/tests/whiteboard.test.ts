import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import supertest from 'supertest';
import { buildApp } from '../app';

let app: Awaited<ReturnType<typeof buildApp>>;
let cookie: string[];

beforeAll(async () => {
  app = await buildApp();
  await app.ready();

  await supertest(app.server)
    .post('/auth/register')
    .send({
      email: 'board@test.com',
      password: '123456'
    });

  const login = await supertest(app.server)
    .post('/auth/login')
    .send({
      email: 'board@test.com',
      password: '123456'
    });

  cookie = login.headers['set-cookie'];
});

afterAll(async () => {
  await app.close();
});

describe('Whiteboard', () => {

  it('blocks unauthenticated access', async () => {
    const res = await supertest(app.server)
      .get('/api/whiteboard');

    expect(res.status).toBe(401);
  });

  it('saves whiteboard state', async () => {
    const res = await supertest(app.server)
      .post('/api/whiteboard/save')
      .set('Cookie', cookie)
      .send({
        state: JSON.stringify([
          { id: '1', x: 10, y: 20 }
        ])
      });

    expect(res.status).toBe(200);
  });

  it('gets whiteboard state', async () => {
    const res = await supertest(app.server)
      .get('/api/whiteboard')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.state).toBeDefined();
  });

});
