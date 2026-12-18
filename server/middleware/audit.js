import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

const clean = (value, max = 120) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const decode = (text) => { try { return decodeURIComponent(text); } catch { return text; } };

// [method, path, area, sentence]. Only the fields named here are ever read from the request.
const RULES = [
  ['POST', /^\/auth\/register$/, 'EMPLOYEES',
    (b) => `Created employee ${clean(b.employeeId, 40)} (${clean(b.role, 20)})`],
  ['PATCH', /^\/auth\/users\/([^/]+)\/password$/, 'EMPLOYEES',
    (b, m) => `Reset the password of ${clean(decode(m[1]), 40)}`],
  ['PATCH', /^\/auth\/users\/([^/]+)\/store$/, 'EMPLOYEES',
    (b, m) => `Changed the store of ${clean(decode(m[1]), 40)}`],
  ['PATCH', /^\/auth\/users\/([^/]+)\/email$/, 'EMPLOYEES',
    (b, m) => `Changed the email of ${clean(decode(m[1]), 40)}`],
  ['PATCH', /^\/auth\/users\/([^/]+)\/active$/, 'EMPLOYEES',
    (b, m) => `${b.active === true ? 'Activated' : 'Deactivated'} employee ${clean(decode(m[1]), 40)}`],
  ['POST', /^\/auth\/change-password$/, 'EMPLOYEES', () => 'Changed their own password'],

  ['POST', /^\/products$/, 'CATALOG', (b) => `Added product ${clean(b.sku, 30)} (${clean(b.name, 60)})`],
  ['DELETE', /^\/products\/([^/]+)$/, 'CATALOG', async (b, m) => {
    const p = await Product.findById(m[1]).select('name sku');
    return p ? `Removed product ${p.sku} (${p.name})` : 'Removed a product';
  }],
  ['POST', /^\/categories$/, 'CATALOG', (b) => `Added category ${clean(b.name, 60)}`],
  ['POST', /^\/suppliers$/, 'CATALOG', (b) => `Added supplier ${clean(b.name, 60)}`],

  ['POST', /^\/purchases$/, 'PURCHASING', (b) => `Recorded purchase, invoice ${clean(b.invoiceNo, 40)}`],

  ['POST', /^\/transfers$/, 'TRANSFERS', () => 'Requested a transfer'],
  ['PATCH', /^\/transfers\/([^/]+)\/(approve|reject)$/, 'TRANSFERS', (b, m) => {
    const verb = m[2] === 'approve' ? 'Approved' : 'Rejected';
    const qty = m[2] === 'approve' && b.qty ? ` (quantity ${clean(b.qty, 10)})` : '';
    const reason = b.reason ? `. Reason: ${clean(b.reason, 150)}` : '';
    return `${verb} a transfer request${qty}${reason}`;
  }],
    ['PUT', /^\/products\/([^/]+)$/, 'CATALOG', (b) => `Edited product ${clean(b.name, 60)}`],
  ['PUT', /^\/categories\/([^/]+)$/, 'CATALOG', (b) => `Renamed a category to ${clean(b.name, 60)}`],
];

async function record(req, res) {
  if (req.method === 'GET') return;
  const path = req.originalUrl.split('?')[0].replace(/^\/api/, '');
  const base = { ip: req.ip };

  // Sign-ins are logged whether they succeed or fail
  if (req.method === 'POST' && path === '/auth/login') {
    if (![200, 401, 429].includes(res.statusCode)) return;
    const id = clean(req.body?.employeeId, 40);
    const user = id ? await User.findOne({ employeeId: id }).select('name employeeId') : null;
    // The typed ID is only stored if it belongs to a real employee, in case someone typed a password into the ID box
    const action =
      res.statusCode === 200 ? 'Logged in'
      : res.statusCode === 429 ? 'Login blocked after too many failed attempts'
      : user ? `Failed login attempt for ${user.employeeId}` : 'Failed login attempt for an unknown employee ID';
    await AuditLog.create({ ...base, actor: user?._id, actorName: user?.name ?? 'Unknown', area: 'LOGIN', action });
    return;
  }

  if (res.statusCode >= 400) return; // only actions that actually happened
  const rule = RULES.find(([method, pattern]) => method === req.method && pattern.test(path));
  if (!rule) return;

  const [, pattern, area, describe] = rule;
  const action = await describe(req.body ?? {}, path.match(pattern));
  await AuditLog.create({ ...base, actor: req.user?._id, actorName: req.user?.name ?? 'Unknown', area, action });
}

export function auditTrail(req, res, next) {
  // After the response is sent, so a logging problem can never break the app
  res.on('finish', () => {
    record(req, res).catch((err) => console.error('Audit failed:', err.message));
  });
  next();
}