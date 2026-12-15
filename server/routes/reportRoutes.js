import { Router } from 'express';
import mongoose from 'mongoose';
import Stock from '../models/Stock.js';
import Movement from '../models/Movement.js';
import Transfer from '../models/Transfer.js';
import Product from '../models/Product.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect, allow('ADMIN', 'CENTRAL_MANAGER', 'STORE_KEEPER', 'APPROVER'));
const isCentral = (user) => ['ADMIN', 'CENTRAL_MANAGER'].includes(user.role);

// Dashboard numbers
router.get('/summary', async (req, res) => {
  const central = isCentral(req.user);
  const mine = req.user.store ?? null;
  const stockFilter = central ? {} : { store: mine };
  const transferFilter = central ? {} : { $or: [{ from: mine }, { to: mine }] };

  const [totalProducts, lowStockCount, pendingTransfers, storeWise] = await Promise.all([
    Product.countDocuments({ active: true }),
    Stock.countDocuments({ ...stockFilter, $expr: { $lte: ['$qty', '$minQty'] } }),
    Transfer.countDocuments({ ...transferFilter, status: 'PENDING' }),
        Stock.aggregate([
      { $match: stockFilter },
      {
        $group: {
          _id: '$store',
          totalQty: { $sum: '$qty' },
          items: { $sum: 1 },
          low: { $sum: { $cond: [{ $lte: ['$qty', '$minQty'] }, 1, 0] } },
        },
      },
      { $lookup: { from: 'stores', localField: '_id', foreignField: '_id', as: 'store' } },
      { $unwind: '$store' },
      { $project: { _id: 0, storeId: '$_id', store: '$store.name', totalQty: 1, items: 1, low: 1 } },
      { $sort: { store: 1 } },
    ]),
  ]);

  res.json({ totalProducts, lowStockCount, pendingTransfers, storeWise });
});

// History, e.g. ?type=ISSUE&from=2026-12-01&to=2026-12-31
router.get('/movements', async (req, res) => {
  const { type, from, to } = req.query;
  const filter = {};
  if (!isCentral(req.user)) {
    const mine = req.user.store ?? null;
    filter.$or = [{ store: mine }, { toStore: mine }];
  }
  if (type) filter.type = String(type);

  if (from || to) {
    filter.createdAt = {};
    // +05:30 means the dates are read as Indian time
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00+05:30`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999+05:30`);
  }

  res.json(await Movement.find(filter).sort('-createdAt').limit(200)
    .populate('store toStore', 'name').populate('product', 'name sku')
    .populate('by', 'name'));
});

export default router;