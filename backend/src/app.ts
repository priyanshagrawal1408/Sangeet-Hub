import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { authenticate, AuthRequest, csrf, organizerOnly } from './middleware';
import { categories, loginAttempts, movies, myList, seedDevUsers, sessions, users, watchHistory } from './store';
import { Movie } from './types';
import { deleteBlobMedia, persistCatalog, refreshCatalog } from './catalogStorage';

export const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)), credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
seedDevUsers();
app.use(async (_req, _res, next) => {
  try {
    _res.locals.catalogEtag = await refreshCatalog();
    next();
  } catch (error) {
    next(error);
  }
});

const uploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'cinenova-uploads')
  : path.resolve(process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: Number(process.env.MAX_UPLOAD_BYTES || 1024 * 1024 * 1024) },
});

function accessToken(userId: string) {
  return jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET || 'dev-access-secret', { expiresIn: (process.env.ACCESS_TOKEN_TTL || '15m') as jwt.SignOptions['expiresIn'] });
}
function refreshToken() { return crypto.randomBytes(48).toString('hex'); }
function publicUser(user: typeof users[number]) {
  return { id: user.id, username: user.username, role: user.role, name: user.name, isActive: user.isActive };
}
function setCsrf(res: Response) {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie('csrf', token, { httpOnly: false, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' });
  return token;
}
function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function param(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
function deleteLocalMedia(urls: Array<string | undefined>) {
  for (const mediaUrl of urls) {
    if (!mediaUrl) continue;
    let pathname: string;
    try {
      pathname = new URL(mediaUrl, 'http://localhost').pathname;
    } catch {
      continue;
    }
    const storagePrefix = '/api/storage/';
    if (!pathname.startsWith(storagePrefix)) continue;
    const file = path.join(uploadDir, path.basename(pathname.slice(storagePrefix.length)));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/csrf', (_req, res) => res.json({ csrfToken: setCsrf(res) }));

app.post('/api/auth/login', async (req, res) => {
  await seedDevUsers();
  const { username, rememberDevice, deviceId } = req.body as { username?: string; rememberDevice?: boolean; deviceId?: string };
  const normalized = (username || '').trim().toLocaleLowerCase('en-US');
  const key = `${req.ip}:${normalized}`;
  const attempt = loginAttempts.get(key);
  if (attempt?.until && attempt.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  const user = users.find((item) => item.username.toLocaleLowerCase('en-US') === normalized);
  if (!user?.isActive) {
    const next = { count: (attempt?.count || 0) + 1, until: 0 };
    if (next.count >= 5) next.until = Date.now() + 15 * 60 * 1000;
    loginAttempts.set(key, next);
    return res.status(401).json({ error: 'Username is not recognized.' });
  }
  loginAttempts.delete(key);
  const rawRefresh = refreshToken();
  const ttl = rememberDevice ? 30 : 1;
  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, {
    userId: user!.id,
    deviceId: deviceId || 'unknown',
    expiresAt: Date.now() + ttl * 24 * 60 * 60 * 1000,
  });
  res.cookie('refresh_token', `${sessionId}.${rawRefresh}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: ttl * 24 * 60 * 60 * 1000,
  });
  res.json({ accessToken: accessToken(user!.id), csrfToken: setCsrf(res), user: publicUser(user!) });
});

app.post('/api/auth/refresh', (req, res) => {
  const cookie = req.cookies?.refresh_token as string | undefined;
  if (!cookie) return res.status(401).json({ error: 'No session' });
  const [sessionId, raw] = cookie.split('.');
  const session = sessions.get(sessionId);
  if (!session || session.revokedAt || session.expiresAt < Date.now() || !raw) {
    if (session) session.revokedAt = Date.now();
    res.clearCookie('refresh_token', { path: '/api/auth' });
    return res.status(401).json({ error: 'Session expired' });
  }
  const user = users.find((item) => item.id === session.userId && item.isActive);
  if (!user) return res.status(401).json({ error: 'Session expired' });
  session.revokedAt = Date.now();
  const nextId = crypto.randomUUID();
  const nextRaw = refreshToken();
  sessions.set(nextId, { userId: user.id, deviceId: session.deviceId, expiresAt: session.expiresAt });
  res.cookie('refresh_token', `${nextId}.${nextRaw}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    path: '/api/auth', maxAge: Math.max(0, session.expiresAt - Date.now()),
  });
  res.json({ accessToken: accessToken(user.id), csrfToken: setCsrf(res), user: publicUser(user) });
});

app.post('/api/auth/logout', csrf, (req: AuthRequest, res) => {
  const cookie = req.cookies?.refresh_token as string | undefined;
  if (cookie) {
    const [sessionId] = cookie.split('.');
    const session = sessions.get(sessionId);
    if (session) session.revokedAt = Date.now();
  }
  res.clearCookie('refresh_token', { path: '/api/auth' });
  res.json({ ok: true });
});

app.get('/api/me', authenticate, (req: AuthRequest, res) => res.json({ user: publicUser(req.user!) }));

app.get('/api/movies', (req, res) => {
  const { query, genre, year, language, page = '1', limit = '24' } = req.query as Record<string, string>;
  let result = movies.filter((movie) => movie.published);
  if (query) {
    const q = query.toLowerCase();
    result = result.filter((movie) =>
      movie.title.toLowerCase().includes(q) || movie.primaryGenre.toLowerCase().includes(q) ||
      movie.language.toLowerCase().includes(q) || movie.cast.some((name) => name.toLowerCase().includes(q)) ||
      movie.description.toLowerCase().includes(q));
  }
  if (genre) result = result.filter((movie) => movie.primaryGenre.toLowerCase() === genre.toLowerCase());
  if (year) result = result.filter((movie) => String(movie.releaseYear) === year);
  if (language) result = result.filter((movie) => movie.language.toLowerCase() === language.toLowerCase());
  const pageNumber = Math.max(1, Number(page));
  const pageSize = Math.min(50, Math.max(1, Number(limit)));
  const items = result.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
  res.json({ items, page: pageNumber, total: result.length, hasMore: pageNumber * pageSize < result.length });
});

app.get('/api/movies/:id', (req, res) => {
  const id = param(req.params.id);
  const movie = movies.find((item) => item.id === id || item.slug === id);
  if (!movie || !movie.published) return res.status(404).json({ error: 'Movie not found' });
  res.json(movie);
});

app.get('/api/categories', (_req, res) => res.json(categories));
app.get('/api/featured', (_req, res) => res.json(movies.filter((movie) => movie.published && movie.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder)));

app.get('/api/my-list', authenticate, (req: AuthRequest, res) => {
  const ids = myList.get(req.user!.id) || new Set<string>();
  res.json(movies.filter((movie) => ids.has(movie.id)));
});
app.post('/api/my-list/:movieId', authenticate, csrf, (req: AuthRequest, res) => {
  const set = myList.get(req.user!.id) || new Set<string>();
  set.add(param(req.params.movieId));
  myList.set(req.user!.id, set);
  res.json({ ok: true });
});
app.delete('/api/my-list/:movieId', authenticate, csrf, (req: AuthRequest, res) => {
  const set = myList.get(req.user!.id) || new Set<string>();
  set.delete(param(req.params.movieId));
  res.json({ ok: true });
});

app.get('/api/watch-history', authenticate, (req: AuthRequest, res) => {
  const history = watchHistory.get(req.user!.id) || {};
  res.json(Object.entries(history).map(([movieId, value]) => ({ ...value, movie: movies.find((movie) => movie.id === movieId) })).filter((item) => item.movie));
});
app.put('/api/watch-history/:movieId', authenticate, csrf, (req: AuthRequest, res) => {
  const position = Number(req.body.position || 0);
  const duration = Number(req.body.duration || 0);
  const history = watchHistory.get(req.user!.id) || {};
  history[param(req.params.movieId)] = { position, duration };
  watchHistory.set(req.user!.id, history);
  res.json({ ok: true });
});

app.get('/api/organizer/stats', authenticate, organizerOnly, (_req, res) => res.json({
  movies: movies.length, categories: categories.length, guests: users.filter((user) => user.role === 'GUEST').length,
  published: movies.filter((movie) => movie.published).length,
}));
app.get('/api/organizer/movies', authenticate, organizerOnly, (_req, res) => res.json(movies));
app.post('/api/organizer/movies', authenticate, organizerOnly, csrf, async (req, res) => {
  const body = req.body as Partial<Movie>;
  const movie: Movie = {
    id: `movie-${crypto.randomUUID()}`, title: body.title || 'Untitled', slug: slugify(body.title || 'untitled'),
    description: body.description || '', releaseYear: Number(body.releaseYear || new Date().getFullYear()),
    duration: Number(body.duration || 0), primaryGenre: body.primaryGenre || 'Drama',
    categories: body.categories || [], language: body.language || 'English', contentRating: body.contentRating || 'NR',
    cast: body.cast || [], posterUrl: body.posterUrl || '', thumbnailUrl: body.thumbnailUrl || '',
    bannerUrl: body.bannerUrl || '', trailerUrl: body.trailerUrl || '', fullMovieUrl: body.fullMovieUrl || '',
    subtitleUrl: body.subtitleUrl, isFeatured: Boolean(body.isFeatured), featuredOrder: Number(body.featuredOrder || 0),
    published: Boolean(body.published), createdAt: new Date().toISOString(),
  };
  res.locals.catalogEtag = await persistCatalog([movie, ...movies], categories, res.locals.catalogEtag);
  movies.unshift(movie);
  res.status(201).json(movie);
});
app.put('/api/organizer/movies/:id', authenticate, organizerOnly, csrf, async (req, res) => {
  const index = movies.findIndex((movie) => movie.id === param(req.params.id));
  if (index < 0) return res.status(404).json({ error: 'Movie not found' });
  const updated = { ...movies[index], ...req.body, slug: slugify(req.body.title || movies[index].title) };
  const nextMovies = [...movies];
  nextMovies[index] = updated;
  res.locals.catalogEtag = await persistCatalog(nextMovies, categories, res.locals.catalogEtag);
  movies[index] = updated;
  res.json(movies[index]);
});
app.delete('/api/organizer/movies/:id', authenticate, organizerOnly, csrf, async (req, res) => {
  const index = movies.findIndex((movie) => movie.id === param(req.params.id));
  if (index < 0) return res.status(404).json({ error: 'Movie not found' });
  const movie = movies[index];
  const mediaUrls = [movie.posterUrl, movie.thumbnailUrl, movie.bannerUrl, movie.trailerUrl, movie.fullMovieUrl, movie.subtitleUrl];
  const nextMovies = movies.filter((item) => item.id !== movie.id);
  res.locals.catalogEtag = await persistCatalog(nextMovies, categories, res.locals.catalogEtag);
  movies.splice(index, 1);
  await deleteBlobMedia(mediaUrls);
  deleteLocalMedia(mediaUrls);
  res.json({ ok: true });
});
app.post('/api/organizer/featured/:id', authenticate, organizerOnly, csrf, async (req, res) => {
  const movie = movies.find((item) => item.id === param(req.params.id));
  if (!movie) return res.status(404).json({ error: 'Movie not found' });
  const updated = { ...movie, isFeatured: Boolean(req.body.featured) };
  res.locals.catalogEtag = await persistCatalog(movies.map((item) => item.id === movie.id ? updated : item), categories, res.locals.catalogEtag);
  Object.assign(movie, updated);
  res.json(updated);
});

app.get('/api/organizer/categories', authenticate, organizerOnly, (_req, res) => res.json(categories));
app.post('/api/organizer/categories', authenticate, organizerOnly, csrf, async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Name is required' });
  if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) return res.status(409).json({ error: 'Category exists' });
  const category = { id: `cat-${crypto.randomUUID()}`, name, slug: slugify(name) };
  res.locals.catalogEtag = await persistCatalog(movies, [...categories, category], res.locals.catalogEtag);
  categories.push(category);
  res.status(201).json(category);
});
app.delete('/api/organizer/categories/:id', authenticate, organizerOnly, csrf, async (req, res) => {
  const id = param(req.params.id);
  const inUse = movies.some((movie) => movie.categories.some((name) => {
    const category = categories.find((item) => item.id === id);
    return category && name === category.name;
  }));
  if (inUse) return res.status(409).json({ error: 'Category is in use' });
  const index = categories.findIndex((category) => category.id === id);
  if (index < 0) return res.status(404).json({ error: 'Category not found' });
  res.locals.catalogEtag = await persistCatalog(movies, categories.filter((category) => category.id !== id), res.locals.catalogEtag);
  categories.splice(index, 1);
  res.json({ ok: true });
});

app.get('/api/organizer/guests', authenticate, organizerOnly, (_req, res) => res.json(users.filter((user) => user.role === 'GUEST').map(publicUser)));
app.post('/api/organizer/guests', authenticate, organizerOnly, csrf, async (req, res) => {
  const username = String(req.body.username || '').trim();
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) return res.status(400).json({ error: 'Username must be 3–32 letters, numbers, dots, underscores or hyphens' });
  if (users.some((user) => user.username.toLocaleLowerCase('en-US') === username.toLocaleLowerCase('en-US'))) {
    return res.status(409).json({ error: 'Username already exists' });
  }
  const user = { id: `guest-${crypto.randomUUID()}`, username, role: 'GUEST' as const, name: req.body.name || 'Guest', isActive: true, createdAt: new Date().toISOString() };
  users.push(user);
  res.status(201).json(publicUser(user));
});
app.put('/api/organizer/guests/:id', authenticate, organizerOnly, csrf, async (req, res) => {
  const user = users.find((item) => item.id === param(req.params.id));
  if (!user) return res.status(404).json({ error: 'Guest not found' });
  if (typeof req.body.isActive === 'boolean') {
    user.isActive = req.body.isActive;
    if (!user.isActive) for (const [id, session] of sessions) if (session.userId === user.id) session.revokedAt = Date.now();
  }
  res.json(publicUser(user));
});

const uploadContentTypes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.vtt': 'text/vtt',
};

app.post('/api/uploads', authenticate, organizerOnly, (req, res, next) => {
  if (process.env.VERCEL) {
    void handleUpload({
      request: req,
      body: req.body as HandleUploadBody,
      onBeforeGenerateToken: async (pathname) => {
        const extension = path.extname(pathname).toLowerCase();
        const contentType = uploadContentTypes[extension];
        if (!pathname.startsWith('uploads/') || pathname.includes('..') || !contentType) {
          throw new Error('Unsupported file type');
        }
        return {
          allowedContentTypes: [contentType],
          maximumSizeInBytes: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 ** 3),
          addRandomSuffix: true,
        };
      },
    }).then((result) => res.json(result)).catch(next);
    return;
  }
  csrf(req, res, () => {
    upload.array('files', 10)(req, res, (error) => {
      if (error) return next(error);
      next();
    });
  });
}, (req, res) => {
  if (process.env.VERCEL) return res.status(400).json({ error: 'Expected a direct-upload request' });
  const files = ((req as any).files as Express.Multer.File[]) || [];
  const allowedExtensions = /\.(mp4|webm|mov|m3u8|jpg|jpeg|png|webp|vtt)$/i;
  const valid: Express.Multer.File[] = [];
  for (const file of files) {
    if (!allowedExtensions.test(file.originalname)) {
      fs.unlinkSync(file.path);
      continue;
    }
    const sample = fs.readFileSync(file.path).subarray(0, 16);
    const name = file.originalname.toLowerCase();
    const isImage = [0xff,0xd8,0xff].every((value, index) => sample[index] === value) ||
      sample.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
      sample.subarray(0, 4).toString('ascii') === 'RIFF';
    const isVideo = /\.(mp4|mov)$/i.test(name) ? sample.subarray(4, 8).toString('ascii') === 'ftyp' :
      /\.(webm)$/i.test(name) ? sample.subarray(0, 4).toString('hex') === '1a45dfa3' :
      /\.(m3u8|vtt)$/i.test(name) ? /^(#EXTM3U|WEBVTT)/.test(fs.readFileSync(file.path, 'utf8').slice(0, 100)) : false;
    if (!isImage && !isVideo) {
      fs.unlinkSync(file.path);
      continue;
    }
    valid.push(file);
  }
  if (valid.length !== files.length) return res.status(400).json({ error: 'Unsupported or invalid file content' });
  const baseUrl = process.env.PUBLIC_STORAGE_BASE_URL || `http://localhost:${process.env.PORT || 4000}/api/storage`;
  res.json(valid.map((file) => ({ key: file.filename, url: `${baseUrl.replace(/\/$/, '')}/${file.filename}`, originalName: file.originalname })));
});
app.get('/api/storage/:key', (req, res) => {
  const key = path.basename(param(req.params.key));
  const file = path.join(uploadDir, key);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'File not found' });
  const stat = fs.statSync(file);
  const range = req.headers.range;
  res.setHeader('Accept-Ranges', 'bytes');
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      const start = Number(match[1] || 0);
      const end = match[2] ? Number(match[2]) : stat.size - 1;
      res.status(206).setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`).setHeader('Content-Length', end - start + 1);
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
  }
  res.setHeader('Content-Length', stat.size);
  fs.createReadStream(file).pipe(res);
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API request failed', error);
  const message = error instanceof Error ? error.message : 'Unexpected server error';
  res.status(500).json({ error: message });
});
