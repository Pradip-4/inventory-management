import { Router } from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect);
const managers = allow('ADMIN', 'CENTRAL_MANAGER');

router.get('/', async (req, res) => {
  res.json(await Product.find({ active: true }).populate('category', 'name').sort('name'));
});

router.post('/', managers, async (req, res) => {
  const { sku, name, category, unit } = req.body ?? {};
  if (!category || !(await Category.exists({ _id: category }))) {
    return res.status(400).json({ message: 'Choose a category' });
  }
  res.status(201).json(await Product.create({ sku, name, category, unit }));
});

router.put('/:id', managers, async (req, res) => {
  const { name, category, unit } = req.body ?? {};
  const changes = {};
  if (name !== undefined) changes.name = String(name);
  if (unit !== undefined) changes.unit = String(unit);
  if (category !== undefined) {
    if (!category || !(await Category.exists({ _id: category }))) {
      return res.status(400).json({ message: 'Choose a category' });
    }
    changes.category = category;
  }
  const product = await Product.findByIdAndUpdate(req.params.id, changes, {
    returnDocument: 'after', runValidators: true,
  });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

// "Delete" only hides the product, so old stock history stays correct
router.delete('/:id', managers, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json({ message: 'Product removed' });
});

export default router;