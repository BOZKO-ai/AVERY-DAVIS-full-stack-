import { Router } from 'express';
import { pingDb } from '../db.js';

export const healthRouter = Router();

healthRouter.get('/health', async (req, res, next) => {
  try {
    await pingDb();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

