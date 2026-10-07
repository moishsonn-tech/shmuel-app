// The one convention every check must follow: any row a check creates carries
// make = config.TEST_MARKER, so it's unmistakable in the real UI and trivially cleanable.
// Never write a check that inserts into `cars` without this marker.
import { config } from './config.js';

export function testCarDefaults(overrides = {}) {
  return {
    make: config.TEST_MARKER,
    model: 'Harness Run',
    year: 2020,
    mileage: 12345,
    lotLocation: 'TEST — safe to delete',
    notes: `Created by the test harness at ${new Date().toISOString()}. Safe to delete.`,
    ...overrides,
  };
}

// Deletes every row tagged with the marker, regardless of which check created it or whether
// that check finished cleanly. The escape hatch — safe to run anytime, from any state.
export async function deleteAllTestCars(admin) {
  const { data, error } = await admin.from('cars').delete().eq('make', config.TEST_MARKER).select('id');
  if (error) throw error;
  return data.length;
}

export async function countTestCars(admin) {
  const { count, error } = await admin
    .from('cars')
    .select('id', { count: 'exact', head: true })
    .eq('make', config.TEST_MARKER);
  if (error) throw error;
  return count;
}
