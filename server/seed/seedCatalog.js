import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';

// [sku, name, unit]
const catalog = {
  Stationery: [
    ['STN001', 'A4 Paper Ream', 'ream'],
    ['STN002', 'Ball Pen (Blue)', 'box'],
    ['STN003', 'Stapler', 'pcs'],
    ['STN004', 'Notebook', 'pcs'],
    ['STN005', 'File Folder', 'pcs'],
    ['STN006', 'Marker Pen', 'box'],
  ],
  'Computers & IT': [
    ['ITC001', 'Keyboard', 'pcs'],
    ['ITC002', 'Mouse', 'pcs'],
    ['ITC003', 'Printer Toner Cartridge', 'pcs'],
    ['ITC004', 'HDMI Cable', 'pcs'],
  ],
  'Laboratory Supplies': [
    ['LAB001', 'Safety Gloves', 'box'],
    ['LAB002', 'Beaker 250 ml', 'pcs'],
    ['LAB003', 'Lab Coat', 'pcs'],
  ],
  Furniture: [
    ['FUR001', 'Office Chair', 'pcs'],
    ['FUR002', 'Whiteboard', 'pcs'],
  ],
  Electrical: [
    ['ELC001', 'LED Tube Light', 'pcs'],
    ['ELC002', 'Extension Board', 'pcs'],
  ],
  'Cleaning & Housekeeping': [
    ['CLN001', 'Floor Cleaner', 'bottle'],
    ['CLN002', 'Dustbin', 'pcs'],
  ],
};

const suppliers = [
  { name: 'Sample Stationers', phone: '9000000001' },
  { name: 'Sample IT Traders', phone: '9000000002' },
  { name: 'Sample Lab Supplies', phone: '9000000003' },
  { name: 'Sample Furniture Works', phone: '9000000004' },
  { name: 'Sample Electricals', phone: '9000000005' },
];

await connectDB();

for (const [categoryName, items] of Object.entries(catalog)) {
  const category = await Category.findOneAndUpdate(
    { name: categoryName },
    { name: categoryName },
    { upsert: true, returnDocument: 'after' }
  );
  for (const [sku, name, unit] of items) {
    // $setOnInsert adds a product only if it doesn't exist, so your own data is never overwritten
    await Product.updateOne(
      { sku },
      { $setOnInsert: { name, category: category._id, unit } },
      { upsert: true }
    );
  }
}

for (const supplier of suppliers) {
  await Supplier.updateOne({ name: supplier.name }, { $setOnInsert: supplier }, { upsert: true });
}

console.log('Catalog and suppliers saved');
await mongoose.disconnect();