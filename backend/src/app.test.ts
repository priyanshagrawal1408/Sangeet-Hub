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

  it('organizer username receives organizer access without a password', async () => {
    const login = await request(app).post('/api/auth/login').send({
      username: 'ORGANIZER_TEST',
      deviceId: 'organizer-test-device',
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('ORGANIZER');
    const stats = await request(app)
      .get('/api/organizer/stats')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(stats.status).toBe(200);
  });

  it('accepts organizer mutations authenticated with a bearer token without a CSRF cookie', async () => {
    const organizer = await request(app).post('/api/auth/login').send({ username: 'ORGANIZER_TEST' });
    const created = await request(app)
      .post('/api/organizer/movies')
      .set('Authorization', `Bearer ${organizer.body.accessToken}`)
      .send({ title: 'Bearer-authenticated upload' });

    expect(created.status).toBe(201);
  });

  it('rejects unknown usernames', async () => {
    const response = await request(app).post('/api/auth/login').send({ username: 'not-configured' });
    expect(response.status).toBe(401);
  });

  it('only lets organizer delete a video', async () => {
    const guest = await request(app).post('/api/auth/login').send({ username: 'Gue10067ts' });
    const forbidden = await request(app)
      .delete('/api/organizer/movies/movie-3')
      .set('Authorization', `Bearer ${guest.body.accessToken}`);
    expect(forbidden.status).toBe(403);

    const organizer = await request(app).post('/api/auth/login').send({ username: 'ORGANIZER_TEST' });
    const csrf = await request(app).get('/api/csrf');
    const cookie = csrf.headers['set-cookie'][0].split(';')[0];
    const deleted = await request(app)
      .delete('/api/organizer/movies/movie-3')
      .set('Authorization', `Bearer ${organizer.body.accessToken}`)
      .set('X-CSRF-Token', csrf.body.csrfToken)
      .set('Cookie', cookie);
    expect(deleted.status).toBe(200);
  });

  it('uploads media to a stable API URL and deletes it with its movie', async () => {
    const organizer = await request(app).post('/api/auth/login').send({ username: 'ORGANIZER_TEST' });
    const csrf = await request(app).get('/api/csrf');
    const cookie = csrf.headers['set-cookie'][0].split(';')[0];
    const headers = {
      Authorization: `Bearer ${organizer.body.accessToken}`,
      'X-CSRF-Token': csrf.body.csrfToken,
      Cookie: cookie,
    };
    const upload = await request(app)
      .post('/api/uploads')
      .set(headers)
      .attach('files', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'poster.png');
    expect(upload.status).toBe(200);
    expect(upload.body[0].url).toMatch(/^http:\/\/localhost:\d+\/api\/storage\//);

    const created = await request(app)
      .post('/api/organizer/movies')
      .set(headers)
      .send({ title: 'Upload regression', posterUrl: upload.body[0].url });
    expect(created.status).toBe(201);

    const deleted = await request(app)
      .delete(`/api/organizer/movies/${created.body.id}`)
      .set(headers);
    expect(deleted.status).toBe(200);
    const media = await request(app).get(new URL(upload.body[0].url).pathname);
    expect(media.status).toBe(404);
  });
});
