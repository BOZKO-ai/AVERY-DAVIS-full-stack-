import { Router } from 'express';
import { body } from 'express-validator';
import { getPool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

export const ordersRouter = Router();

ordersRouter.get('/orders/me', requireAuth, async (req, res, next) => {
  try {
    const pool = getPool();
    const userId = Number(req.user.sub);

    const [orders] = await pool.query(
      'SELECT id, subtotal, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );

    res.json({
      items: orders.map((o) => ({
        id: o.id,
        subtotal: Number(o.subtotal),
        status: o.status,
        created_at: o.created_at
      }))
    });
  } catch (e) {
    next(e);
  }
});

ordersRouter.post(
  '/orders',
  requireAuth,
  body('items').isArray({ min: 1, max: 100 }),
  body('items.*.product_id').isInt({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1, max: 999 }),
  validate,
  async (req, res, next) => {
    const pool = getPool();
    const userId = Number(req.user.sub);
    const items = req.body.items;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Fetch all product prices in a single query
      const productIds = [...new Set(items.map((it) => Number(it.product_id)))];
      const [products] = await conn.query(
        `SELECT id, price, is_active FROM products WHERE id IN (${productIds.map(() => '?').join(',')})`,
        productIds
      );
      const byId = new Map(products.map((p) => [Number(p.id), p]));

      let subtotal = 0;
      const normalized = items.map((it) => {
        const pid = Number(it.product_id);
        const qty = Number(it.quantity);
        const p = byId.get(pid);
        if (!p || !p.is_active) throw new HttpError(400, `Invalid product_id: ${pid}`);
        const unit = Number(p.price);
        subtotal += unit * qty;
        return { product_id: pid, quantity: qty, unit_price: unit };
      });

      const [orderResult] = await conn.query(
        'INSERT INTO orders (user_id, subtotal, status) VALUES (?, ?, ?)',
        [userId, subtotal, 'placed']
      );
      const orderId = orderResult.insertId;

      for (const it of normalized) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [orderId, it.product_id, it.quantity, it.unit_price]
        );
      }

      await conn.commit();
      res.status(201).json({ id: orderId, subtotal });
    } catch (e) {
      try {
        await conn.rollback();
      } catch {}
      next(e);
    } finally {
      conn.release();
    }
  }
);

