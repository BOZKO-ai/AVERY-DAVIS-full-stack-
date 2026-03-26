import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { getPool } from '../db.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

export const authRouter = Router();

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

authRouter.post(
  '/auth/register',
  body('name').trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 72 }),
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      const pool = getPool();

      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) throw new HttpError(409, 'Email already in use');

      const password_hash = await bcrypt.hash(password, 12);
      const [result] = await pool.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [name, email, password_hash, 'customer']
      );

      const user = { id: result.insertId, name, email, role: 'customer' };
      const token = signToken(user);

      res.status(201).json({ token, user });
    } catch (e) {
      next(e);
    }
  }
);

authRouter.post(
  '/auth/login',
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 1, max: 72 }),
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const pool = getPool();

      const [rows] = await pool.query(
        'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
        [email]
      );
      if (rows.length === 0) throw new HttpError(401, 'Invalid email or password');

      const u = rows[0];
      const ok = await bcrypt.compare(password, u.password_hash);
      if (!ok) throw new HttpError(401, 'Invalid email or password');

      const user = { id: u.id, name: u.name, email: u.email, role: u.role };
      const token = signToken(user);
      res.json({ token, user });
    } catch (e) {
      next(e);
    }
  }
);

