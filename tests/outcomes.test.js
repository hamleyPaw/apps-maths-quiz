import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOutcomes, parseProbability, outcomesModelInputs } from '../js/engine/outcomes.js';
import { checkPart, initialTicks, parseNumber } from '../js/engine/marking.js';
import { buildQuestionSet } from '../js/engine/question-set.js';
import treeDiagrams from '../js/quizzes/statistics/tree-diagrams.js';

const tests = buildOutcomes({
  stages: [
    [{ code: 'P', name: 'pass', p: 0.7 }, { code: 'F', name: 'fail', p: 0.3 }],
    [{ code: 'P', name: 'pass', p: 0.35 }, { code: 'F', name: 'fail', p: 0.65 }],
  ],
});

test('outcome table reproduces the book worked example', () => {
  assert.deepEqual(tests.rows.map((r) => r.code), ['PP', 'PF', 'FP', 'FF']);
  assert.deepEqual(tests.rows.map((r) => r.value), [0.245, 0.455, 0.105, 0.195]);
  assert.equal(tests.scheme.length, 8);
});

test('parseProbability reads decimals, fractions and percentages', () => {
  assert.equal(parseProbability('0.245'), 0.245);
  assert.equal(parseProbability('9/25'), 0.36);
  assert.equal(parseProbability('24.5%'), 0.245);
  assert.equal(parseProbability(''), null);
  assert.equal(parseProbability('1/0'), null);
  assert.equal(parseProbability('abc'), null);
});

test('parseNumber accepts a simple fraction', () => {
  assert.equal(parseNumber('9/25'), 0.36);
  assert.equal(parseNumber('3/0'), null);
});

test('probability parts read a percentage as a decimal', () => {
  const part = { kind: 'number', answer: 0.805, dp: 3, probability: true, scheme: [] };
  assert.equal(checkPart(part, '80.5%').status, 'correct');
  assert.equal(checkPart(part, '0.805').status, 'correct');
  assert.equal(checkPart(part, '161/200').status, 'correct');
});

test('outcome table: every row needs a calculation and a number', () => {
  const inputs = outcomesModelInputs(tests);
  inputs.r1 = { work: '0.455', res: '0.455' }; // a number, not a calculation
  const r = checkPart(tests, inputs);
  assert.equal(r.status, 'invalid');
  assert.deepEqual(r.errors, { r1: { work: true, res: false } });
});

test('outcome table marks each row and reports the total', () => {
  const inputs = outcomesModelInputs(tests);
  inputs.r1 = { work: '0.7*0.35', res: '0.245' }; // wrong row: multiplied the wrong branch
  const r = checkPart(tests, inputs);
  assert.equal(r.status, 'partial');
  assert.equal(r.cells.r1.wstat, 'bad');
  assert.equal(r.cells.r1.rstat, 'bad');
  assert.equal(r.total, 0.79);
  const ticks = initialTicks(tests, r);
  assert.equal(ticks.filter(Boolean).length, 6);
});

test('outcome table accepts × and fractions, and 4 dp rounding', () => {
  const three = buildOutcomes({
    marksPerRow: 1,
    stages: Array(3).fill([{ code: 'S', name: 's', p: 0.65 }, { code: 'M', name: 'm', p: 0.35 }]),
  });
  assert.equal(three.rows.length, 8);
  assert.equal(three.scheme.length, 8);
  const inputs = outcomesModelInputs(three);
  inputs.r0 = { work: '0.65×0.65×0.65', res: '0.2746' };
  inputs.r7 = { work: '(7/20)^3', res: '0.0429' };
  const r = checkPart(three, inputs);
  assert.equal(r.status, 'correct');
  assert.equal(initialTicks(three, r).filter(Boolean).length, 8);
});

test('tree diagrams quiz: 6 questions, 66 marks, tree pictures drawn', () => {
  const set = buildQuestionSet(treeDiagrams, 7);
  assert.equal(set.length, 6);
  assert.equal(set.reduce((s, q) => s + q.marks, 0), 66);
  for (const i of [0, 1, 2]) assert.match(set[i].context, /<svg class="tree-diagram"/);
});
