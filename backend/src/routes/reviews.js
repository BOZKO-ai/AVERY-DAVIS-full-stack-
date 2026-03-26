import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { getPool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

export const reviewsRouter = Router();

reviewsRouter.get(
  '/products/:id/reviews',
  param('id').isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('offset').optional().isInt({ min: 0, max: 100000 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const productId = Number(req.params.id);
      const limit = Number(req.query.limit || 10);
      const offset = Number(req.query.offset || 0);

      const [rows] = await pool.query(
        `
        SELECT
          r.id,
          r.comment,
          r.stars,
          r.created_at,
          u.name AS user_name
        FROM reviews r
        JOIN users u ON u.id = r.user_id
        WHERE r.product_id = ?
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
        `,
        [productId, limit, offset]
      );

      res.json({
        items: rows.map((r) => ({
          id: r.id,
          user_name: r.user_name,
          comment: r.comment,
          stars: Number(r.stars),
          created_at: r.created_at
        }))
      });
    } catch (e) {
      next(e);
    }
  }
);

reviewsRouter.post(
  '/products/:id/reviews',
  requireAuth,
  param('id').isInt({ min: 1 }),
  body('stars').isInt({ min: 1, max: 5 }),
  body('comment').trim().isLength({ min: 5, max: 2000 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const productId = Number(req.params.id);
      const userId = Number(req.user.sub);
      const { stars, comment } = req.body;

      const [p] = await pool.query('SELECT id FROM products WHERE id = ? AND is_active = 1', [
        productId
      ]);
      if (p.length === 0) throw new HttpError(404, 'Product not found');

      await pool.query(
        'INSERT INTO reviews (user_id, product_id, comment, stars) VALUES (?, ?, ?, ?)',
        [userId, productId, comment, Number(stars)]
      );

      res.status(201).json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

