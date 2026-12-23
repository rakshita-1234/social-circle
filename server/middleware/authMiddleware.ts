import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { localDb, UserDoc } from '../db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'social-circle-super-secret-key-2026';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('⚠️ WARNING: JWT_SECRET environment variable is not set in production. Set a strong secret in your deployment settings.');
}

export interface AuthenticatedRequest extends Request {
  user?: UserDoc;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    const user = localDb.users.find(u => u.id === decoded.userId);
    
    if (!user) {
      res.status(401).json({ error: 'User associated with this token no longer exists.' });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired authentication token. Please log in again.' });
  }
}
