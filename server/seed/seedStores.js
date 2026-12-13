import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Store from '../models/store.js';

const schools = [
  'Engg & Tech', 'Commerce & Management', 'Agri Business Management',
  'Computer Application', 'Law', 'Interdisciplinary',
  'Design', 'Integrated', 'Management',
];

const stores = [
  { code: 'CENTRAL', name: 'Central Store', type: 'CENTRAL' },
  ...schools.map((school, i) => ({
    code: `SCH0${i + 1}`,
    name: `School of ${school}`,
    type: 'SCHOOL',
  })),
];

await connectDB();

for (const store of stores) {
  // upsert: update if the code exists, otherwise insert
  await Store.updateOne({ code: store.code }, store, { upsert: true });
}

console.log(`${stores.length} stores saved`);
await mongoose.disconnect();