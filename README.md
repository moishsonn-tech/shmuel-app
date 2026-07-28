# Bye Bye Auto — Inventory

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

## Setup status
Firebase project `bye-bye-auto` is already created and wired into `frontend/index.html` — the
`firebaseConfig` is filled in with real values (these are public, not secrets; the real security
boundary is `firestore.rules`, published and live). GitHub Pages is live at
https://moishsonn-tech.github.io/shmuel-app/. Nothing left to configure — Add Car should just work.

If this ever needs to move to a different Firebase project: console.firebase.google.com → Build →
Firestore Database → Create database → paste `firestore.rules` into the Rules tab → Publish →
Project settings → Your apps → Add app (Web) → copy the new `firebaseConfig` into
`frontend/index.html`.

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
