import { Router } from 'express';
import Store from '../models/store.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', async (req, res) => {
  const stores = await Store.find().sort('code');
  res.json(stores);
});

export default router;