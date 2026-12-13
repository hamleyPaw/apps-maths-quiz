import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, hasOperator, tryEvaluate } from '../js/engine/calc.js';
import { buildSchedule, markSchedule, modelInputs, scheduleTicks } from '../js/engine/schedule.js';

test('calculator reads typed working', () => {
  assert.equal(evaluate('2+3*4'), 14);
  assert.equal(evaluate('2^3^2'), 512);
  assert.equal(evaluate('-2^2'), -4);
  assert.ok(Math.abs(evaluate('5000*(1.04^(1/12)-1)') - 16.3687) < 0.001);
  assert.equal(evaluate('£1,000 × 2 ÷ 4 − 50'), 450);
  assert.equal(evaluate('250--12.3'), 262.3);
  assert.equal(tryEvaluate('2+'), null);
  assert.equal(tryEvaluate('alert(1)'), null);
  assert.equal(tryEvaluate('(2+3'), null);
  assert.equal(hasOperator('16.37'), false);
  assert.equal(hasOperator('-16.37'), false);
  assert.equal(hasOperator('220-16.37'), true);
});

const spec = { loan: 5000, annualPct: 4, perYear: 12, rows: 3, payment: 220, final: false, per: 'Month' };

test('schedule model follows the textbook method', () => {
  const s = buildSchedule(spec);
  assert.equal(s.model[0].int, 16.37); // 5000 × (1.04^(1/12) − 1) = 16.3687…
  assert.equal(s.model[0].cap, 203.63);
  assert.equal(s.model[0].out, 4796.37);
  assert.equal(s.scheme.length, 18);
});

test('a fully correct grid scores every mark', () => {
  const s = buildSchedule(spec);
  const r = markSchedule(s, modelInputs(s));
  assert.equal(r.status, 'correct');
  assert.ok(scheduleTicks(s, r).every(Boolean));
});

test('follow-through: a wrong interest still lets later cells score', () => {
  const s = buildSchedule(spec);
  const inputs = modelInputs(s);
  inputs['1-int'] = { work: '5000*0.05/12', res: '20.83' };            // wrong rate and method
  inputs['1-cap'] = { work: '220-20.83', res: '199.17' };              // right from own value
  inputs['1-out'] = { work: '5000-199.17', res: '4800.83' };           // right from own value
  // Row 2 follows from the student's 4800.83
  const i2 = Math.round(4800.83 * s.rate * 100) / 100;
  assert.notEqual(i2, s.model[1].int);
  inputs['2-int'] = { work: `4800.83*(1.04^(1/12)-1)`, res: i2.toFixed(2) };
  const r = markSchedule(s, inputs);
  assert.equal(r.cells['1-int'].rstat, 'bad');
  assert.equal(r.cells['1-cap'].rstat, 'ft');
  assert.equal(r.cells['1-out'].rstat, 'ft');
  assert.equal(r.cells['2-int'].rstat, 'ft');
  assert.equal(r.status, 'partial');
});

test('working must be a readable calculation and results must be numbers', () => {
  const s = buildSchedule(spec);
  const inputs = modelInputs(s);
  inputs['1-int'] = { work: '16.36', res: '16.36' };      // just a number, no calculation
  inputs['2-cap'] = { work: '220-16.3', res: 'abc' };
  const r = markSchedule(s, inputs);
  assert.equal(r.status, 'invalid');
  assert.deepEqual(r.errors['1-int'], { work: true, res: false });
  assert.deepEqual(r.errors['2-cap'], { work: false, res: true });
});

test('final repayment row clears the loan', () => {
  const s = buildSchedule({ loan: 1800, annualPct: 6, perYear: 12, rows: 3, payment: 640, final: true, per: 'Month' });
  const last = s.model[2];
  assert.equal(last.final, true);
  assert.ok(Math.abs(last.prev + last.int - last.rep) < 0.001);
  assert.deepEqual(s.cells.map((c) => c.id), ['1-int', '1-cap', '1-out', '2-int', '2-cap', '2-out', '3-int', '3-rep', '3-cap']);
});
