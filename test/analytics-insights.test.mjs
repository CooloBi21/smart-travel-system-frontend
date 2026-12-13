import test from 'node:test';
import assert from 'node:assert/strict';
import { barWidth, displayCount, validInsights } from '../src/pages/analytics-insights.js';

test('invalid or absent values are not shown as zero', () => {
  for (const value of [null, undefined, '', 'bad', NaN, Infinity, -1]) assert.equal(displayCount(value), '—');
  assert.equal(displayCount(0), '0');
  assert.equal(displayCount('1200'), '1.200');
});

test('bars are bounded and empty groups do not divide by zero', () => {
  assert.equal(barWidth(2, 4), '50%');
  assert.equal(barWidth(0, 0), '0%');
  assert.equal(barWidth(6, 4), '100%');
  assert.equal(barWidth(NaN, 4), '0%');
});

test('insights require all arrays and explicit review denominator', () => {
  const data = { bookingTrend: [], topTours: [], topDestinations: [], sentiment: { distribution: [], percentageBase: 'TOTAL_REVIEWS' } };
  assert.equal(Boolean(validInsights(data)), true);
  assert.equal(Boolean(validInsights({ ...data, sentiment: { distribution: [] } })), false);
  assert.equal(Boolean(validInsights(null)), false);
});
