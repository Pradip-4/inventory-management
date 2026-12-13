import { Router } from 'express';
import Supplier from '../models/Supplier.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
router.use(protect, allow('ADMIN', 'CENTRAL_MANAGER'));

router.get('/', async (req, res) => {
  res.json(await Supplier.find().sort('name'));
});

router.post('/', async (req, res) => {
  const { name, phone, email, gstin, address } = req.body ?? {};
  res.status(201).json(await Supplier.create({ name, phone, email, gstin, address }));
});

export default router;