import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/errors.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;

  if (!token) return next(new HttpError(401, 'Missing authorization token'));

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    return next();
  } catch (e) {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Unauthorized'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Admin only'));
  return next();
}

