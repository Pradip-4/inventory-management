import { Router } from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect);
const managers = allow('ADMIN', 'CENTRAL_MANAGER');

router.get('/', async (req, res) => {
  // populate swaps the category id for the category's name
  res.json(await Product.find({ active: true }).populate('category', 'name'));
});

router.post('/', managers, async (req, res) => {
  const { sku, name, category, unit } = req.body ?? {};
  if (!(await Category.exists({ _id: category }))) {
    return res.status(400).json({ message: 'Category not found' });
  }
  res.status(201).json(await Product.create({ sku, name, category, unit }));
});

// "Delete" only hides the product, so old stock history stays correct
router.delete('/:id', managers, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json({ message: 'Product removed' });
});

export default router;