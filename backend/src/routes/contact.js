import { Router } from 'express';
import { body } from 'express-validator';
import { getPool } from '../db.js';
import { validate } from '../middleware/validate.js';

export const contactRouter = Router();

contactRouter.post(
  '/contact',
  body('name').trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('subject').optional({ nullable: true }).trim().isLength({ min: 2, max: 160 }),
  body('message').trim().isLength({ min: 10, max: 10000 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const { name, email, subject = null, message } = req.body;
      await pool.query(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [name, email, subject, message]
      );
      res.status(201).json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

