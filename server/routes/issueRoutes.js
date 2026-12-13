import { Router } from 'express';
import mongoose from 'mongoose';
import Issue from '../models/Issue.js';
import Stock from '../models/Stock.js';
import Movement from '../models/Movement.js';
import User from '../models/User.js';
import { protect, allow } from '../middleware/auth.js';
import { checkLowStock } from '../services/alerts.js';

const router = Router();
router.use(protect);
const keepers = allow('ADMIN', 'CENTRAL_MANAGER', 'STORE_KEEPER');
const isCentral = (user) => ['ADMIN', 'CENTRAL_MANAGER'].includes(user.role);
const httpError = (status, message) => Object.assign(new Error(message), { status });
const checkStore = (user, store) => {
  if (!isCentral(user) && String(user.store) !== String(store)) {
    throw httpError(403, 'Not your store');
  }
};
const checkQty = (qty) => {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw httpError(400, 'Quantity must be a positive whole number');
  }
};

// Issue items to an employee
router.post('/', keepers, async (req, res) => {
  const { store, product, employeeId, qty } = req.body ?? {};
  checkQty(qty);
  checkStore(req.user, store);
  const employee = await User.findOne({ employeeId: String(employeeId), active: true });
  if (!employee) throw httpError(404, 'Employee not found');

  let issue;
  await mongoose.connection.transaction(async (session) => {
    const out = await Stock.updateOne(
      { store, product, qty: { $gte: qty } }, { $inc: { qty: -qty } }, { session });
    if (!out.modifiedCount) throw httpError(400, 'Insufficient stock');
    [issue] = await Issue.create(
      [{ store, product, employee: employee.id, qty, issuedBy: req.user.id }], { session });
    await Movement.create(
      [{ type: 'ISSUE', store, product, qty, by: req.user.id }], { session });
  });
    checkLowStock(store, product, qty);
  res.status(201).json(issue);
  res.status(201).json(issue);
});

// Return items
router.post('/:id/return', keepers, async (req, res) => {
  const { qty } = req.body ?? {};
  checkQty(qty);
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw httpError(404, 'Issue record not found');
  checkStore(req.user, issue.store);

  await mongoose.connection.transaction(async (session) => {
    // only succeeds if the total returned stays within the issued quantity
    const updated = await Issue.findOneAndUpdate(
      { _id: issue.id, returnedQty: { $lte: issue.qty - qty } },
      { $inc: { returnedQty: qty } },
      { returnDocument: 'after', session }
    );
    if (!updated) throw httpError(400, 'Cannot return more than was issued');
    const { store, product } = issue;
    await Stock.updateOne({ store, product }, { $inc: { qty } }, { session });
    await Movement.create(
      [{ type: 'RETURN', store, product, qty, by: req.user.id }], { session });
  });
  res.json({ message: 'Return recorded' });
});

// Employees see their own items, keepers see their store, central sees all
router.get('/', async (req, res) => {
  let filter = { employee: req.user.id };
  if (isCentral(req.user)) filter = {};
  else if (req.user.role === 'STORE_KEEPER') filter = { store: req.user.store ?? null };
  res.json(await Issue.find(filter).sort('-createdAt')
    .populate('store', 'name').populate('product', 'name')
    .populate('employee', 'name employeeId'));
});

export default router;