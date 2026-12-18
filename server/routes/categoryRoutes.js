import { Router } from 'express';
import Category from '../models/Category.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect);
const managers = allow('ADMIN', 'CENTRAL_MANAGER');

router.get('/', async (req, res) => {
  res.json(await Category.find().sort('name'));
});

router.post('/', managers, async (req, res) => {
  res.status(201).json(await Category.create({ name: req.body?.name }));
});

router.put('/:id', managers, async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ message: 'Enter a category name' });
  const category = await Category.findByIdAndUpdate(req.params.id, { name }, {
    returnDocument: 'after', runValidators: true,
  });
  if (!category) return res.status(404).json({ message: 'Category not found' });
  res.json(category);
});

export default router;