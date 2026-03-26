import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { getPool } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/errors.js';

export const productsRouter = Router();

productsRouter.get(
  '/products',
  query('search').optional().isString().isLength({ max: 120 }),
  query('category').optional().isString().isLength({ max: 120 }),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  query('sort')
    .optional()
    .isIn(['relevance', 'newest', 'price_asc', 'price_desc', 'name_asc', 'name_desc']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0, max: 100000 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const {
        search,
        category,
        minPrice,
        maxPrice,
        sort = 'newest',
        limit = 24,
        offset = 0
      } = req.query;

      const where = ['p.is_active = 1'];
      const params = [];

      if (category) {
        where.push('p.category = ?');
        params.push(category);
      }
      if (minPrice !== undefined) {
        where.push('p.price >= ?');
        params.push(Number(minPrice));
      }
      if (maxPrice !== undefined) {
        where.push('p.price <= ?');
        params.push(Number(maxPrice));
      }

      let orderBy = 'p.created_at DESC';
      if (sort === 'price_asc') orderBy = 'p.price ASC';
      if (sort === 'price_desc') orderBy = 'p.price DESC';
      if (sort === 'name_asc') orderBy = 'p.name ASC';
      if (sort === 'name_desc') orderBy = 'p.name DESC';

      let searchSql = '';
      if (search) {
        searchSql = ' AND (p.name LIKE ? OR p.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      const whereSql = `WHERE ${where.join(' AND ')}${searchSql}`;

      const [countRows] = await pool.query(
        `SELECT COUNT(*) as total FROM products p ${whereSql}`,
        params
      );

      const [rows] = await pool.query(
        `
        SELECT
          p.id,
          p.name,
          p.description,
          p.price,
          p.image_url,
          p.category,
          p.created_at,
          COALESCE(AVG(r.stars), 0) AS avg_rating,
          COUNT(r.id) AS review_count
        FROM products p
        LEFT JOIN reviews r ON r.product_id = p.id
        ${whereSql}
        GROUP BY p.id
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?
        `,
        [...params, Number(limit), Number(offset)]
      );

      res.json({
        total: Number(countRows?.[0]?.total || 0),
        items: rows.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          price: Number(r.price),
          image_url: r.image_url,
          category: r.category,
          created_at: r.created_at,
          avg_rating: Number(r.avg_rating),
          review_count: Number(r.review_count)
        }))
      });
    } catch (e) {
      next(e);
    }
  }
);

productsRouter.get(
  '/products/:id',
  param('id').isInt({ min: 1 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const id = Number(req.params.id);

      const [rows] = await pool.query(
        `
        SELECT
          p.id,
          p.name,
          p.description,
          p.price,
          p.image_url,
          p.category,
          p.is_active,
          p.created_at,
          COALESCE(AVG(r.stars), 0) AS avg_rating,
          COUNT(r.id) AS review_count
        FROM products p
        LEFT JOIN reviews r ON r.product_id = p.id
        WHERE p.id = ?
        GROUP BY p.id
        `,
        [id]
      );

      if (rows.length === 0) throw new HttpError(404, 'Product not found');

      const p = rows[0];
      res.json({
        id: p.id,
        name: p.name,
        description: p.description,
        price: Number(p.price),
        image_url: p.image_url,
        category: p.category,
        is_active: Boolean(p.is_active),
        created_at: p.created_at,
        avg_rating: Number(p.avg_rating),
        review_count: Number(p.review_count)
      });
    } catch (e) {
      next(e);
    }
  }
);

productsRouter.post(
  '/products',
  requireAuth,
  requireAdmin,
  body('name').trim().isLength({ min: 2, max: 180 }),
  body('description').trim().isLength({ min: 10, max: 10000 }),
  body('price').isFloat({ min: 0 }),
  body('image_url').optional({ nullable: true }).isString().isLength({ max: 512 }),
  body('category').optional({ nullable: true }).isString().isLength({ max: 120 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const { name, description, price, image_url = null, category = null } = req.body;

      const [result] = await pool.query(
        'INSERT INTO products (name, description, price, image_url, category, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        [name, description, Number(price), image_url, category]
      );
      res.status(201).json({ id: result.insertId });
    } catch (e) {
      next(e);
    }
  }
);

productsRouter.put(
  '/products/:id',
  requireAuth,
  requireAdmin,
  param('id').isInt({ min: 1 }),
  body('name').optional().trim().isLength({ min: 2, max: 180 }),
  body('description').optional().trim().isLength({ min: 10, max: 10000 }),
  body('price').optional().isFloat({ min: 0 }),
  body('image_url').optional({ nullable: true }).isString().isLength({ max: 512 }),
  body('category').optional({ nullable: true }).isString().isLength({ max: 120 }),
  body('is_active').optional().isBoolean(),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const id = Number(req.params.id);

      const fields = [];
      const params = [];
      const allowed = ['name', 'description', 'price', 'image_url', 'category', 'is_active'];

      for (const key of allowed) {
        if (req.body[key] === undefined) continue;
        fields.push(`${key} = ?`);
        params.push(key === 'price' ? Number(req.body[key]) : req.body[key]);
      }

      if (fields.length === 0) throw new HttpError(400, 'No fields to update');

      const [result] = await pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, [
        ...params,
        id
      ]);

      if (result.affectedRows === 0) throw new HttpError(404, 'Product not found');
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

productsRouter.delete(
  '/products/:id',
  requireAuth,
  requireAdmin,
  param('id').isInt({ min: 1 }),
  validate,
  async (req, res, next) => {
    try {
      const pool = getPool();
      const id = Number(req.params.id);
      const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
      if (result.affectedRows === 0) throw new HttpError(404, 'Product not found');
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

