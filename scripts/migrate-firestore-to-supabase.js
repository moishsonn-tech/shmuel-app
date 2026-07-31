// One-off migration: copy every car doc from the old Firestore `cars` collection into the new
// Supabase `cars` table. Run this ONCE by hand from a machine with Node installed — it is not
// part of the deployed app (frontend/) and never runs automatically.
//
// Setup:
//   1. npm install firebase-admin @supabase/supabase-js  (in this scripts/ folder or the repo root)
//   2. Download a Firebase service account key: console.firebase.google.com → Project settings →
//      Service accounts → Generate new private key. Save it as scripts/serviceAccountKey.json
//      (already covered by .gitignore's node_modules/.env — add this filename too before committing
//      anything, or just delete the file once the migration is done).
//   3. Get the Supabase service_role key (Project Settings → API — NOT the anon key, this script
//      needs to bypass Row Level Security to write). Never ship this key to the browser.
//   4. Run: SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=xxxx node migrate-firestore-to-supabase.js

const admin = require('firebase-admin');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars first.');
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(require('./serviceAccountKey.json')) });
const firestore = admin.firestore();
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Firestore camelCase -> Postgres snake_case (same mapping as CAR_FIELD_MAP in frontend/index.html)
const FIELD_MAP = {
  make: 'make', model: 'model', year: 'year', mileage: 'mileage', vin: 'vin',
  vinLast4: 'vin_last4', purchasePrice: 'purchase_price', purchaseDate: 'purchase_date',
  sellerName: 'seller_name', sellerContact: 'seller_contact', lotLocation: 'lot_location',
  notes: 'notes', photos: 'photos', status: 'status', shortlisted: 'shortlisted',
  salePrice: 'sale_price', saleDate: 'sale_date', saleType: 'sale_type',
  buyerName: 'buyer_name', buyerContact: 'buyer_contact'
};

function toTimestamp(v) {
  // Firestore Timestamp -> ISO string; leaves anything else (or missing) alone.
  return v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v || undefined;
}

async function main() {
  const snap = await firestore.collection('cars').get();
  console.log(`Found ${snap.size} cars in Firestore.`);

  const rows = snap.docs.map(doc => {
    const d = doc.data();
    // Firestore doc IDs are ~20-char alphanumeric strings, not valid UUIDs, so they can't be
    // reused as the Postgres `id` (uuid) primary key — let Postgres generate a fresh one. Nothing
    // in the app links to a car by a stable external URL, so this is safe.
    const row = {};
    for (const [camel, snake] of Object.entries(FIELD_MAP)) {
      if (d[camel] !== undefined) row[snake] = d[camel];
    }
    row.created_at = toTimestamp(d.createdAt);
    row.updated_at = toTimestamp(d.updatedAt);
    return row;
  });

  const { error } = await supabase.from('cars').insert(rows);
  if (error) { console.error('Insert failed:', error); process.exit(1); }
  console.log(`Migrated ${rows.length} cars into Supabase.`);
}

main();
