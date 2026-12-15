import { Router } from 'express';
import AuditLog from '../models/AuditLog.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect, allow('ADMIN'));

const AREAS = ['LOGIN', 'EMPLOYEES', 'CATALOG', 'PURCHASING', 'TRANSFERS'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const filter = {};
  if (AREAS.includes(req.query.area)) filter.area = req.query.area;

  const search = String(req.query.search ?? '').trim();
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ action: pattern }, { actorName: pattern }];
  }

  const from = String(req.query.from ?? '');
  const to = String(req.query.to ?? '');
  if (DATE.test(from) || DATE.test(to)) {
    filter.createdAt = {};
    // +05:30 means the dates are read as Indian time
    if (DATE.test(from)) filter.createdAt.$gte = new Date(`${from}T00:00:00+05:30`);
    if (DATE.test(to)) filter.createdAt.$lte = new Date(`${to}T23:59:59.999+05:30`);
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export default router;