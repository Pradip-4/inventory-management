import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Store from '../models/store.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/login', async (req, res) => {
  const { employeeId, password } = req.body ?? {};
  const user = await User.findOne({ employeeId: String(employeeId), active: true });

  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return res.status(401).json({ message: 'Wrong employee ID or password' });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, name: user.name, role: user.role, store: user.store, id: user.id });
});

router.post('/register', protect, allow('ADMIN'), async (req, res) => {
  const { employeeId, name, email, password, role, store } = req.body ?? {};

  if (!password || password.length < 8) {
    return res.status(400).json({ message: 'Password needs at least 8 characters' });
  }
  if (email && !EMAIL.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  const needsStore = !['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  if (needsStore && (!store || !(await Store.exists({ _id: store })))) {
    return res.status(400).json({ message: 'Choose a school for this role' });
  }
  if (await User.exists({ employeeId: String(employeeId) })) {
    return res.status(409).json({ message: 'Employee ID already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    employeeId, name, email, role,
    store: needsStore ? store : undefined,
    passwordHash,
  });
  res.status(201).json({ message: 'Employee created' });
});

router.get('/users', protect, allow('ADMIN'), async (req, res) => {
  res.json(await User.find().select('-passwordHash').populate('store', 'name').sort('employeeId'));
});

router.patch('/users/:employeeId/password', protect, allow('ADMIN'), async (req, res) => {
  const { password } = req.body ?? {};
  if (!password || password.length < 8) {
    return res.status(400).json({ message: 'Password needs at least 8 characters' });
  }
  const user = await User.findOneAndUpdate(
    { employeeId: String(req.params.employeeId) },
    { passwordHash: await bcrypt.hash(password, 12) }
  );
  if (!user) return res.status(404).json({ message: 'Employee not found' });
  res.json({ message: 'Password updated' });
});

router.patch('/users/:employeeId/store', protect, allow('ADMIN'), async (req, res) => {
  if (!req.body?.store || !(await Store.exists({ _id: req.body.store }))) {
    return res.status(400).json({ message: 'Store not found' });
  }
  const user = await User.findOneAndUpdate(
    { employeeId: String(req.params.employeeId) },
    { store: req.body.store }
  );
  if (!user) return res.status(404).json({ message: 'Employee not found' });
  res.json({ message: 'Store assigned' });
});

router.patch('/users/:employeeId/active', protect, allow('ADMIN'), async (req, res) => {
  if (req.params.employeeId === req.user.employeeId) {
    return res.status(400).json({ message: 'You cannot deactivate yourself' });
  }
  const user = await User.findOneAndUpdate(
    { employeeId: String(req.params.employeeId) },
    { active: req.body?.active === true }
  );
  if (!user) return res.status(404).json({ message: 'Employee not found' });
  res.json({ message: 'Employee updated' });
});

router.patch('/users/:employeeId/email', protect, allow('ADMIN'), async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  const user = await User.findOneAndUpdate(
    { employeeId: String(req.params.employeeId) },
    { email }
  );
  if (!user) return res.status(404).json({ message: 'Employee not found' });
  res.json({ message: 'Email saved' });
});

router.post('/change-password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ message: 'New password needs at least 8 characters' });
  }
  if (!(await bcrypt.compare(String(currentPassword), req.user.passwordHash))) {
    return res.status(400).json({ message: 'Current password is wrong' });
  }
  req.user.passwordHash = await bcrypt.hash(newPassword, 12);
  await req.user.save();
  res.json({ message: 'Password changed' });
});
export default router;