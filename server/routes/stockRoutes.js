import { Router } from 'express';
import mongoose from 'mongoose';
import Stock from '../models/Stock.js';
import Movement from '../models/Movement.js';
import Store from '../models/store.js';
import Product from '../models/Product.js';
import { protect, allow } from '../middleware/auth.js';
import { checkLowStock } from '../services/alerts.js';

const router = Router();
router.use(protect);
const keepers = allow('ADMIN', 'CENTRAL_MANAGER', 'STORE_KEEPER');
const isCentral = (user) => ['ADMIN', 'CENTRAL_MANAGER'].includes(user.role);

async function changeStock(req, res, type) {
  const { store, product, qty, note } = req.body ?? {};

    if (!enough) return res.status(400).json({ message: 'Insufficient stock' });
  if (type === 'OUT') checkLowStock(store, product, qty);   // <- new line
  res.status(201).json({ message: 'Stock updated' });

  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Quantity must be a positive whole number' });
  }
  if (!isCentral(req.user) && String(req.user.store) !== store) {
    return res.status(403).json({ message: 'You can only change your own store' });
  }
  if (!(await Store.exists({ _id: store })) || !(await Product.exists({ _id: product }))) {
    return res.status(400).json({ message: 'Store or product not found' });
  }

  let enough = true;
  await mongoose.connection.transaction(async (session) => {
    if (type === 'IN') {
      await Stock.updateOne({ store, product }, { $inc: { qty } }, { upsert: true, session });
    } else {
      // subtract only if enough stock exists, so it never goes negative
      const result = await Stock.updateOne(
        { store, product, qty: { $gte: qty } },
        { $inc: { qty: -qty } },
        { session }
      );
      enough = result.modifiedCount === 1;
      if (!enough) return;
    }
    await Movement.create([{ type, store, product, qty, note, by: req.user.id }], { session });
  });

  if (!enough) return res.status(400).json({ message: 'Insufficient stock' });
  res.status(201).json({ message: 'Stock updated' });
}

router.post('/in', keepers, (req, res) => changeStock(req, res, 'IN'));
router.post('/out', keepers, (req, res) => changeStock(req, res, 'OUT'));
// Makes user text safe to use inside a search pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const filter = isCentral(req.user) ? {} : { store: req.user.store ?? null };
  if (isCentral(req.user) && req.query.store) filter.store = String(req.query.store);
  if (req.query.low === 'true') filter.$expr = { $lte: ['$qty', '$minQty'] };

  // Stock only holds product IDs, so find the matching products first
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.product = { $in: await Product.find({ $or: [{ name: pattern }, { sku: pattern }] }).distinct('_id') };
  }

  const query = Stock.find(filter)
    .populate('store', 'name').populate('product', 'name sku unit')
    .sort({ updatedAt: -1, _id: 1 });

  if (!req.query.page) return res.json(await query); // no page number: full list

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const [items, total] = await Promise.all([
    query.skip((page - 1) * limit).limit(limit),
    Stock.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export default router;