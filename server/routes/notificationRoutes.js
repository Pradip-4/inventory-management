import { Router } from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

// The latest 20, plus how many are unread
router.get('/', async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user.id }).sort('-createdAt').limit(20),
    Notification.countDocuments({ user: req.user.id, read: false }),
  ]);
  res.json({ items, unread });
});

// This one must stay above '/:id/read'
router.patch('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
  res.json({ message: 'All marked as read' });
});

router.patch('/:id/read', async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user.id }, { read: true });
  res.json({ message: 'Marked as read' });
});

export default router;