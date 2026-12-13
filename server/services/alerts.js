import Stock from '../models/Stock.js';
import Store from '../models/store.js';
import Product from '../models/Product.js';
import { notify } from './mailer.js';

// Call after stock goes down. Emails only when it crosses the minimum.
export async function checkLowStock(store, product, removedQty) {
  try {
    const row = await Stock.findOne({ store, product });
    if (!row || row.qty > row.minQty || row.qty + removedQty <= row.minQty) return;

    const [s, p] = await Promise.all([Store.findById(store), Product.findById(product)]);
    await notify(
      { $or: [{ role: 'CENTRAL_MANAGER' }, { store, role: { $in: ['STORE_KEEPER', 'APPROVER'] } }] },
      `Low stock: ${p.name} at ${s.name}`,
      `${p.name} (${p.sku}) at ${s.name} is down to ${row.qty} ${p.unit}. The minimum level is ${row.minQty}.`
    );
  } catch (err) {
    console.error('Low stock check failed:', err.message);
  }
}

export async function notifyTransferRequest(transfer, requester) {
  try {
    const [from, to, p] = await Promise.all([
      Store.findById(transfer.from), Store.findById(transfer.to), Product.findById(transfer.product),
    ]);
    await notify(
      {
        _id: { $ne: requester.id },
        $or: [{ role: { $in: ['ADMIN', 'CENTRAL_MANAGER'] } }, { role: 'APPROVER', store: transfer.from }],
      },
      `Transfer request: ${transfer.qty} x ${p.name}`,
      `${requester.name} asked to move ${transfer.qty} ${p.unit} of ${p.name} from ${from.name} to ${to.name}. Please log in to approve or reject.`
    );
  } catch (err) {
    console.error('Transfer alert failed:', err.message);
  }
}

export async function notifyTransferDecision(transfer, status) {
  try {
    const [to, p] = await Promise.all([Store.findById(transfer.to), Product.findById(transfer.product)]);
    await notify(
      { _id: transfer.requestedBy },
      `Transfer ${status.toLowerCase()}: ${p.name}`,
      `Your request for ${transfer.qty} ${p.unit} of ${p.name} for ${to.name} was ${status.toLowerCase()}.`
    );
  } catch (err) {
    console.error('Transfer alert failed:', err.message);
  }
}