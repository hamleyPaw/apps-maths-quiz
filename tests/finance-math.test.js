// The shared finance formulas must reproduce every answer in the original
// Chapter 15 and Loan Interest Periods quizzes (worked out with the textbook method).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  compound, convertRate, payment, presentValue, toPence, roundUpToPenny, finalPayment,
} from '../js/quizzes/finance/finance-math.js';

const money = (x) => x.toFixed(2);
const pct = (x, dp) => (x * 100).toFixed(dp);

test('Chapter 15 original answers', () => {
  assert.equal(money(compound(2500, 0.032, 6)), '3020.08');
  assert.equal(money(compound(8000, 0.024, 4) - 8000), '796.09');
  assert.equal(money(compound(14000, -0.12, 3)), '9540.61');
  assert.equal(money(compound(3000, 0.004, 36)), '3463.66');
  assert.equal(money(compound(10000, 0.011, 20)), '12445.81');
  assert.equal(money(compound(6000, 0.009, 24)), '7439.42');
  assert.equal(pct(convertRate(0.004, 12), 2), '4.91');
  assert.equal(pct(convertRate(0.05, 1 / 12), 3), '0.407');
  assert.equal(pct(convertRate(0.021, 2), 2), '4.24');
  const F = 1.025 * 1.031 * 1.036;
  assert.equal(money(4000 * F), '4379.28');
  assert.equal(pct(F - 1, 2), '9.48');
  assert.equal(pct(F ** (1 / 3) - 1, 2), '3.07');
  assert.equal(money(5000 * 1.015 ** 2 * 1.005 ** 12), '5468.84');
  assert.equal(money(compound(1000, 0.045, 9)), '1486.10');
});

test('Loan Interest Periods original answers', () => {
  assert.equal(pct(convertRate(0.012, 1 / 3), 3), '0.398');
  assert.equal(pct(convertRate(0.0039, 12), 2), '4.78');
  const i3 = convertRate(0.039, 1 / 12);
  assert.equal(money(payment(9500, i3, 36)), '279.77');
  assert.equal(money(toPence(payment(9500, i3, 36)) * 36 - 9500), '571.72');
  const m4 = payment(15000, convertRate(0.052, 1 / 12), 48);
  const q4 = payment(15000, convertRate(0.052, 1 / 4), 16);
  assert.equal(money(m4), '345.98');
  assert.equal(money(q4), '1042.35');
  assert.equal(money(toPence(q4) * 16 - toPence(m4) * 48), '70.56');
  assert.equal(money(payment(2600, convertRate(0.065, 1 / 52), 104)), '26.62');
  assert.equal(money(payment(9000, 0.025, 8)), '1255.21');
  assert.equal(pct(convertRate(0.025, 2), 2), '5.06');
  const i7 = convertRate(0.036, 1 / 12);
  const L = roundUpToPenny(payment(7500, i7, 30));
  assert.equal(money(L), '261.61');
  assert.equal(money(finalPayment(7500, i7, 30, L)), '261.31');
  assert.equal(money(presentValue(320, convertRate(0.048, 1 / 12), 36)), '10725.56');
  assert.equal(pct(convertRate(0.00375, 12), 2), '4.59');
  assert.equal(pct(convertRate(0.045, 1 / 12), 4), '0.3675');
  assert.equal(money(payment(6000, 0.03, 5)), '1310.13');
});

test('roundUpToPenny does not bump an exact penny', () => {
  assert.equal(roundUpToPenny(12.34), 12.34);
  assert.equal(roundUpToPenny(12.3401), 12.35);
});
