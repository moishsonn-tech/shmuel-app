// ── SSOT: every check the harness can run, in run order. ────────────────────────────────────
// This is the ONE place that lists available actions — README.md's table is generated from
// reading this list by eye, so when you add a check, update BOTH this file and the table in
// README.md in the same commit. Order matters: smoke first (fastest, zero writes, everything
// else assumes it passes), then arcs roughly by how much they build on each other.
import { smoke } from './checks/smoke.js';
import { addEditCar } from './checks/add-edit-car.js';

export const registry = [
  {
    name: 'smoke',
    description: 'Log in and confirm the real app renders. Zero data writes.',
    run: smoke,
  },
  {
    name: 'add-edit-car',
    description: 'Add → verify in Inventory/Dashboard → edit → mark sold → verify in Financials. Cleans up after itself.',
    run: addEditCar,
  },
];
