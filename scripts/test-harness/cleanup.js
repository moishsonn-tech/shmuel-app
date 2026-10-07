// Standalone escape hatch: deletes every row tagged as test data, no matter how it got there.
// Safe to run anytime. Run manually: node cleanup.js
import { supabaseAdmin } from './lib/supabaseAdmin.js';
import { deleteAllTestCars } from './lib/testData.js';

const admin = supabaseAdmin();
const n = await deleteAllTestCars(admin);
console.log(`Deleted ${n} tagged test car row(s).`);
