import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { users } from './store';

export interface AuthRequest extends Request {
  user?: typeof users[number];
  csrfToken?: string;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_ACCESS_SECRET || 'dev-access-secret') as { sub: string };
    const user = users.find((item) => item.id === payload.sub && item.isActive);
    if (!user) return res.status(401).json({ error: 'Authentication required' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Authentication required' });
  }
}

export function organizerOnly(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ORGANIZER') return res.status(403).json({ error: 'Forbidden' });
  next();
}

export function csrf(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if ((req as AuthRequest).user) return next();
  if (!req.cookies?.csrf || req.headers['x-csrf-token'] !== req.cookies.csrf) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}
