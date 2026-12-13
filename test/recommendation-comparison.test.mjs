import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCompatibilityScore, getPreferenceDifferences } from '../src/pages/customer/recommendation-comparison.js';

const prefs = Object.freeze({ preferredDestinationId: 3, budgetMin: 1000000, budgetMax: 3000000, preferredDurationDays: 3 });
const tour = Object.freeze({ destinationId: 3, minPrice: 2000000, durationDays: 3 });

test('matching tour and inclusive budget boundaries have no mismatch', () => {
  for (const minPrice of [1000000, '2000000', 3000000]) {
    assert.deepEqual(getPreferenceDifferences({ ...tour, destinationId: '3', minPrice }, prefs), []);
  }
});

test('destination, price and duration mismatches are all visible without mutating inputs', () => {
  const candidate = Object.freeze({ ...tour, destinationId: 4, minPrice: 4000000, durationDays: 4 });
  assert.deepEqual(getPreferenceDifferences(candidate, prefs), [
    'Khác điểm đến ưu tiên', 'Vượt ngân sách tối đa', '4 ngày · mong muốn 3 ngày',
  ]);
  assert.equal(candidate.minPrice, 4000000);
  assert.equal(prefs.preferredDestinationId, 3);
});

test('missing preferences and cold start do not invent constraints', () => {
  for (const preferences of [null, undefined, {}, { budgetMin: 0, budgetMax: null }]) {
    assert.deepEqual(getPreferenceDifferences(tour, preferences), []);
  }
});

test('one-sided and zero budgets remain meaningful', () => {
  assert.deepEqual(getPreferenceDifferences(tour, { budgetMin: 3000000 }), ['Dưới ngân sách tối thiểu']);
  assert.deepEqual(getPreferenceDifferences(tour, { budgetMax: 0 }), ['Vượt ngân sách tối đa']);
  assert.deepEqual(getPreferenceDifferences(tour, { budgetMax: '' }), []);
});

test('missing or malformed data is not presented as a match or as zero', () => {
  for (const value of [null, undefined, '', ' ', 'invalid', NaN, Infinity, -1]) {
    assert.deepEqual(getPreferenceDifferences({ destinationId: value, minPrice: value, durationDays: value }, prefs), [
      'Chưa có điểm đến để đối chiếu', 'Chưa có giá để đối chiếu ngân sách', 'Chưa có thời lượng để đối chiếu',
    ]);
  }
});

test('compatibility score is finite and bounded, including zero', () => {
  assert.equal(formatCompatibilityScore(0), '0/100');
  assert.equal(formatCompatibilityScore('0.876'), '88/100');
  assert.equal(formatCompatibilityScore(1), '100/100');
  for (const value of [null, undefined, '', ' ', 'invalid', NaN, Infinity, -1, 1.1]) {
    assert.equal(formatCompatibilityScore(value), null);
  }
});
