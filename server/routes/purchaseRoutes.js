import { Router } from 'express';
import mongoose from 'mongoose';
import Purchase from '../models/Purchase.js';
import Supplier from '../models/Supplier.js';
import Store from '../models/store.js';
import Product from '../models/Product.js';
import Stock from '../models/Stock.js';
import Movement from '../models/Movement.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect, allow('ADMIN', 'CENTRAL_MANAGER'));
const bad = (res, message) => res.status(400).json({ message });

router.post('/', async (req, res) => {
  const { supplier, invoiceNo, store, items } = req.body ?? {};

  if (!Array.isArray(items) || items.length === 0) return bad(res, 'Add at least one item');
  const valid = items.every((i) =>
    Number.isInteger(i?.qty) && i.qty > 0 && typeof i.unitPrice === 'number' && i.unitPrice >= 0);
  if (!valid) return bad(res, 'Check item quantity and price');
  if (!(await Supplier.exists({ _id: supplier })) || !(await Store.exists({ _id: store }))) {
    return bad(res, 'Supplier or store not found');
  }
  for (const item of items) {
    if (!(await Product.exists({ _id: item.product }))) return bad(res, 'Product not found');
  }

  const totalAmount = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  let purchase;

  await mongoose.connection.transaction(async (session) => {
    [purchase] = await Purchase.create(
      [{ supplier, invoiceNo, store, items, totalAmount, receivedBy: req.user.id }], { session });

    for (const { product, qty } of items) {
      await Stock.updateOne({ store, product }, { $inc: { qty } }, { upsert: true, session });
      await Movement.create(
        [{ type: 'IN', store, product, qty, note: `Invoice ${invoiceNo}`, by: req.user.id }],
        { session });
    }
  });

  res.status(201).json(purchase);
});

router.get('/', async (req, res) => {
  res.json(await Purchase.find().sort('-createdAt')
    .populate('supplier store', 'name').populate('items.product', 'name sku'));
});

export default router;