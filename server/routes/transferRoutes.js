import { Router } from 'express';
import mongoose from 'mongoose';
import Transfer from '../models/Transfer.js';
import Stock from '../models/Stock.js';
import Movement from '../models/Movement.js';
import Store from '../models/store.js';
import Product from '../models/Product.js';
import { protect, allow } from '../middleware/auth.js';
import { checkLowStock, notifyTransferRequest, notifyTransferDecision } from '../services/alerts.js';

const router = Router();
router.use(protect);
const isCentral = (user) => ['ADMIN', 'CENTRAL_MANAGER'].includes(user.role);
const httpError = (status, message) => Object.assign(new Error(message), { status });

// 1. Request stock
router.post('/', allow('ADMIN', 'CENTRAL_MANAGER', 'STORE_KEEPER'), async (req, res) => {
  const { from, to, product, qty } = req.body ?? {};
  if (from === to || !Number.isInteger(qty) || qty <= 0) throw httpError(400, 'Invalid transfer');
  if (!isCentral(req.user) && String(req.user.store) !== to) {
    throw httpError(403, 'Request stock only for your own store');
  }
  if (!(await Store.exists({ _id: from })) || !(await Store.exists({ _id: to })) ||
      !(await Product.exists({ _id: product }))) {
    throw httpError(400, 'Store or product not found');
  }
  const transfer = await Transfer.create({ from, to, product, qty, requestedBy: req.user.id });
  notifyTransferRequest(transfer, req.user);
  res.status(201).json(transfer);
});

// 2. List requests
router.get('/', async (req, res) => {
  const mine = req.user.store ?? null;
  const filter = isCentral(req.user) ? {} : { $or: [{ from: mine }, { to: mine }] };
  if (['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const [items, total] = await Promise.all([
    Transfer.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit)
      .populate('from to', 'name').populate('product', 'name'),
    Transfer.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// 3. Approve or reject
router.patch('/:id/:action', allow('ADMIN', 'CENTRAL_MANAGER', 'APPROVER'), async (req, res) => {
  const { id, action } = req.params;
  if (!['approve', 'reject'].includes(action)) throw httpError(404, 'Unknown action');

  const request = await Transfer.findById(id);
  if (!request) throw httpError(404, 'Request not found');
  if (!isCentral(req.user) && String(req.user.store) !== String(request.from)) {
    throw httpError(403, 'Not your store');
  }
  if (String(request.requestedBy) === req.user.id) {
    throw httpError(403, 'You cannot decide your own request');
  }
  const status = action === 'approve' ? 'APPROVED' : 'REJECTED';

  await mongoose.connection.transaction(async (session) => {
    // matching on PENDING stops a request being approved twice
    const t = await Transfer.findOneAndUpdate(
      { _id: id, status: 'PENDING' },
      { status, decidedBy: req.user.id },
      { new: true, session }
    );
    if (!t) throw httpError(409, 'Request already decided');
    if (status === 'REJECTED') return;

    const { from, to, product, qty } = t;
    const out = await Stock.updateOne(
      { store: from, product, qty: { $gte: qty } }, { $inc: { qty: -qty } }, { session });
    if (!out.modifiedCount) throw httpError(400, 'Insufficient stock'); // undoes the approval
    await Stock.updateOne({ store: to, product }, { $inc: { qty } }, { upsert: true, session });
    await Movement.create(
      [{ type: 'TRANSFER', store: from, toStore: to, product, qty, by: req.user.id }], { session });
  });
  notifyTransferDecision(request, status);
  if (status === 'APPROVED') checkLowStock(request.from, request.product, request.qty);
  res.json({ message: `Request ${status.toLowerCase()}` });
});

export default router;