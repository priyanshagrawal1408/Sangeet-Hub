import request from 'supertest';
import { app } from './app';

describe('CineNova RBAC', () => {
  it('health endpoint responds', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it('guest token cannot access organizer endpoints', async () => {
    const login = await request(app).post('/api/auth/login').send({
      username: 'gUe10067tS',
      password: process.env.SEED_GUEST_PASSWORD,
      deviceId: 'jest-device',
    });
    expect(login.status).toBe(200);
    const token = login.body.accessToken;
    const protectedEndpoints = [
      ['/api/organizer/stats', 'get'],
      ['/api/organizer/movies', 'get'],
      ['/api/organizer/categories', 'get'],
      ['/api/organizer/guests', 'get'],
    ] as const;
    for (const [endpoint, method] of protectedEndpoints) {
      const response = await (request(app)[method] as any)(endpoint).set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(403);
    }
  });
});
