import test from 'node:test';
import assert from 'node:assert/strict';
import { getSentimentLabel, getCompanySentimentClass, getSentimentModelName, formatConfidence } from '../src/pages/review-sentiment.js';

const gemini = 'gemini:gemini-3.5-flash-lite:sts-sentiment-v1';
const rule = 'rule-based-v1';

test('three labels are independent from rating', () => {
  assert.equal(getSentimentLabel('POSITIVE'), 'Tích cực');
  assert.equal(getSentimentLabel('NEUTRAL'), 'Trung lập');
  assert.equal(getSentimentLabel('NEGATIVE'), 'Tiêu cực');
});
test('null and unknown labels remain unanalysed', () => {
  for (const value of [null, undefined, '', 'UNKNOWN', 'toString', '__proto__']) {
    assert.equal(getSentimentLabel(value), 'Chưa phân tích');
    assert.equal(getCompanySentimentClass(value), 'sentiment-unknown');
  }
});
test('company badge classes match exact labels', () => {
  for (const label of ['POSITIVE', 'NEUTRAL', 'NEGATIVE']) {
    assert.equal(getCompanySentimentClass(label), `sentiment-${label.toLowerCase()}`);
  }
});
test('missing Gemini confidence never becomes zero percent', () => {
  for (const value of [null, undefined, '', '  ']) assert.equal(formatConfidence(value, gemini), 'Không cung cấp');
});
test('invalid confidence is not presented as a score', () => {
  for (const value of [true, false, [], {}, NaN, Infinity, -0.1, 1.1, 'NaN']) assert.equal(formatConfidence(value, rule), 'Không cung cấp');
});
test('numeric and PostgreSQL decimal confidence display as heuristic', () => {
  assert.equal(formatConfidence('0.85000', rule), '85,0% (quy ước)');
  assert.equal(formatConfidence(0.6, rule), '60,0% (quy ước)');
  assert.equal(formatConfidence(0, rule), '0,0% (quy ước)');
  assert.equal(formatConfidence(1, 'other'), '100,0% (chưa hiệu chỉnh)');
});
test('model origin is explicit and unknown version preserved', () => {
  assert.equal(getSentimentModelName(gemini), 'Gemini (thử nghiệm)');
  assert.equal(getSentimentModelName(rule), 'Rule-based (quy tắc)');
  assert.equal(getSentimentModelName(null), 'Chưa xác định');
  assert.equal(getSentimentModelName('future-v2'), 'future-v2');
});
