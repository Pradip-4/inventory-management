import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import connectDB from './config/db.js';
import storeRoutes from './routes/storeRoutes.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import stockRoutes from './routes/stockRoutes.js';
import transferRoutes from './routes/transferRoutes.js';
import issueRoutes from './routes/issueRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import purchaseRoutes from './routes/purchaseRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { auditTrail } from './middleware/audit.js';
import auditRoutes from './routes/auditRoutes.js';

// Refuse to start with missing or weak settings
const { MONGO_URI, CLIENT_URL, JWT_SECRET } = process.env;
if (!MONGO_URI || !CLIENT_URL || !JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Check .env: MONGO_URI, CLIENT_URL and a JWT_SECRET of 32+ characters are required');
  process.exit(1);
}

const app = express();

// Behind a hosting provider, the real visitor IP comes from the proxy
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: CLIENT_URL.split(',').map((url) => url.trim()) }));
app.use(express.json({ limit: '100kb' }));

const tooMany = (text) => ({ message: text });
app.use(express.json({ limit: '100kb' }));
app.use(auditTrail);

// General limit for the whole API
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000, limit: 1000,
  standardHeaders: 'draft-7', legacyHeaders: false,
  message: tooMany('Too many requests, please try again later'),
}));

// Strict limit on login: only FAILED attempts count
app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true,
  standardHeaders: 'draft-7', legacyHeaders: false,
  message: tooMany('Too many failed logins. Try again in 15 minutes'),
}));

app.get('/api/health', (req, res) => {
  res.json({ message: 'Inventory API is running' });
});

app.use('/api/stores', storeRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit', auditRoutes);

// Must stay after all routes
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

await connectDB();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));