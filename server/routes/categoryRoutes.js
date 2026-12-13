import { Router } from 'express';
import Category from '../models/Category.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', async (req, res) => {
  res.json(await Category.find().sort('name'));
});

router.post('/', allow('ADMIN', 'CENTRAL_MANAGER'), async (req, res) => {
  const category = await Category.create({ name: req.body?.name });
  res.status(201).json(category);
});

export default router;