# Shmuel — Bye Bye Auto Inventory

Phone-friendly inventory, financials, and search tool for Bye Bye Auto (buy → lot → sell to
individuals / auction / junk).

## What's built
- **Dashboard** — cars currently in inventory, invested capital, avg days on lot, lifetime profit.
- **Inventory** — every car on the lot, sorted by days-sitting; add/edit; mark sold.
- **Financials** — revenue/profit/margin, avg days to sell, revenue-by-channel chart, sold history.
- **Search** — find any car by make/model across current + sold inventory.
- **Shortlist** — star cars from Inventory to watch them on their own page.

Data model: a single Firestore collection `cars`, one doc per car for its whole lifecycle
(`status: 'in_stock' | 'sold'`) — so nothing gets duplicated between an "inventory" list and a
"sold" list; they're just filtered views of the same record.

## One-time setup (do this before the app can load any data)
1. **Create a Firebase project** (free, ~10 min, no card): console.firebase.google.com → Add
   project → Build → Firestore Database → Create database (production mode, any region).
2. **Paste in the security rules:** Firestore → Rules tab → paste the contents of
   `firestore.rules` (the OPEN version is active by default — see the warning below) → Publish.
3. **Get the web config:** Project settings (gear icon) → General → "Your apps" → Add app → Web
   (`</>`) → register it → copy the `firebaseConfig` object it gives you.
4. **Paste the config into the app:** open `frontend/index.html`, find the `firebaseConfig` object
   near the top of the `<script type="module">` block, and replace the four `<FIREBASE_...>`
   placeholders with the real values. These are public values (not secrets) — Firebase's own docs
   confirm this; the real security boundary is the rules file from step 2.
5. **Host it:** push this repo to GitHub, then Settings → Pages → Deploy from branch → `main` /
   `frontend`. The app will be live at `https://<your-github-username>.github.io/shmuel-app/`.

## ⚠️ No login screen yet — read before putting in real data
There's currently no sign-in gate. Anyone who has the Pages URL can read and write every car
record, including seller/buyer contact info and prices — the Firestore rules are wide open on
purpose (see `firestore.rules`). That's fine while the link is private and unlisted. Before
sharing the URL more broadly, ask for the Google sign-in gate to be added — it's a short addition
(Google Identity Services + an email allowlist in the rules file), documented in
`INTEGRATIONS.md` §4 and pre-written as a comment block at the bottom of `firestore.rules`.

## Adding features later
Read `INTEGRATIONS.md` before wiring in anything new (photos/file storage, email alerts, SMS,
PDF reports, etc.) — it has the owner's proven picks and paid-for gotchas per category.
