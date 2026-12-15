import Stock from '../models/Stock.js';
import Store from '../models/store.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { tell } from './notifier.js';

// Call after stock goes down. Notifies only when it crosses the minimum.
export async function checkLowStock(store, product, removedQty) {
  try {
    const row = await Stock.findOne({ store, product });
    if (!row || row.qty > row.minQty || row.qty + removedQty <= row.minQty) return;

    const [s, p] = await Promise.all([Store.findById(store), Product.findById(product)]);
    await tell(
      { $or: [{ role: 'CENTRAL_MANAGER' }, { store, role: { $in: ['STORE_KEEPER', 'APPROVER'] } }] },
      {
        title: `Low stock: ${p.name} at ${s.name}`,
        body: `${p.name} (${p.sku}) at ${s.name} is down to ${row.qty} ${p.unit}. The minimum level is ${row.minQty}.`,
        link: `/stock?store=${store}&low=true`,
      }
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
    await tell(
      {
        _id: { $ne: requester.id },
        $or: [{ role: { $in: ['ADMIN', 'CENTRAL_MANAGER'] } }, { role: 'APPROVER', store: transfer.from }],
      },
      {
        title: `Transfer request: ${transfer.qty} x ${p.name}`,
        body: `${requester.name} asked to move ${transfer.qty} ${p.unit} of ${p.name} from ${from.name} to ${to.name}. Please log in to approve or reject.`,
        link: '/transfers',
      }
    );
  } catch (err) {
    console.error('Transfer alert failed:', err.message);
  }
}

// Tells the requester what was decided, and why when it is not a full approval
export async function notifyTransferDecision(transfer, status) {
  try {
    const [from, to, p, approver] = await Promise.all([
      Store.findById(transfer.from), Store.findById(transfer.to),
      Product.findById(transfer.product), User.findById(transfer.decidedBy),
    ]);
    const by = approver?.name ?? 'the approver';
    const asked = `${transfer.qty} ${p.unit} of ${p.name}`;
    let title;
    let body;

    if (status === 'REJECTED') {
      title = `Transfer rejected: ${p.name}`;
      body = `Your request for ${asked} (from ${from.name} to ${to.name}) was rejected by ${by}.\n\nReason: ${transfer.reason}`;
    } else if (transfer.approvedQty < transfer.qty) {
      title = `Transfer approved for a smaller quantity: ${p.name}`;
      body = `You asked for ${asked}. ${by} approved ${transfer.approvedQty} ${p.unit} from ${from.name} to ${to.name}.\n\nReason for the lower quantity: ${transfer.reason}`;
    } else {
      title = `Transfer approved: ${p.name}`;
      body = `Your request for ${asked} from ${from.name} to ${to.name} was approved by ${by}.`;
    }
    await tell({ _id: transfer.requestedBy }, { title, body, link: '/transfers' });
  } catch (err) {
    console.error('Transfer alert failed:', err.message);
  }
}