import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import {
  parseNumber, checkPart, workingIsShown, scoreAttempt, roundTo, initialTicks, lostByCause,
} from '../js/engine/marking.js';

test('same seed gives the same numbers', () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('step() stays in range and on the grid', () => {
  const rng = createRng(7);
  for (let i = 0; i < 500; i++) {
    const v = rng.step(2.5, 9.9, 0.1);
    assert.ok(v >= 2.5 && v <= 9.9, `out of range: ${v}`);
    assert.equal(Number(v.toFixed(1)), v);
  }
});

test('parseNumber reads money, percentages, commas and a typographic minus', () => {
  assert.equal(parseNumber('£1,234.56'), 1234.56);
  assert.equal(parseNumber(' 0.2466% '), 0.2466);
  assert.equal(parseNumber('−3'), -3);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber('1.2.3'), null);
});

test('checkPart: correct, close, wrong, blank, invalid', () => {
  const part = { answer: 0.246627, dp: 4 };
  assert.equal(checkPart(part, '0.2466').status, 'correct');
  assert.equal(checkPart(part, '0.24663').status, 'correct');
  assert.equal(checkPart(part, '0.2467').status, 'close');
  assert.equal(checkPart(part, '0.25').status, 'wrong');
  assert.equal(checkPart(part, '').status, 'blank');
  assert.equal(checkPart(part, 'x').status, 'invalid');
});

test('checkPart honours a custom tolerance', () => {
  const part = { answer: 12.3456, dp: 2, tol: 0.01 };
  assert.equal(checkPart(part, '12.35').status, 'correct');
  assert.equal(checkPart(part, '12.34').status, 'correct');
  assert.equal(checkPart(part, '12.36').status, 'close');
});

test('checkPart marks choice answers', () => {
  const part = { kind: 'choice', options: ['Yes', 'No'], answer: 'No' };
  assert.equal(checkPart(part, 'No').status, 'correct');
  assert.equal(checkPart(part, 'Yes').status, 'wrong');
  assert.equal(checkPart(part, '').status, 'blank');
});

test('working must be typed and contain a number', () => {
  assert.equal(workingIsShown(''), false);
  assert.equal(workingIsShown('just guessed'), false);
  assert.equal(workingIsShown('1.03^(1/12)'), true);
});

test('only auto items are ticked on a correct answer', () => {
  const part = { scheme: [{ text: 'method' }, { text: 'answer', auto: true }] };
  assert.deepEqual(initialTicks(part, { status: 'correct' }), [false, true]);
  assert.deepEqual(initialTicks(part, { status: 'close' }), [false, false]);
});

test('scoreAttempt counts ticks and leaves skipped and unanswered questions out', () => {
  const scheme = (n) => Array.from({ length: n }, () => ({ cause: 'answer' }));
  const qs = [
    { parts: [{ scheme: scheme(2) }] },
    { parts: [{ scheme: scheme(1) }, { scheme: scheme(2) }] },
    { parts: [{ scheme: scheme(3) }] },
    { parts: [{ scheme: scheme(1) }] },
  ];
  const answers = [
    { checked: true, ticks: [[true, true]] },
    { checked: true, ticks: [[true], [false, true]] },
    { skipped: true },
    undefined,
  ];
  assert.deepEqual(scoreAttempt(qs, answers), { score: 4, outOf: 5, skipped: 1, unanswered: 1 });
});

test('lostByCause groups unticked items', () => {
  const qs = [{ parts: [{ scheme: [{ cause: 'rate' }, { cause: 'answer' }, { cause: 'rate' }] }] }];
  const answers = [{ checked: true, ticks: [[false, true, false]] }];
  assert.deepEqual(lostByCause(qs, answers), { rate: 2 });
});

test('roundTo handles halves', () => {
  assert.equal(roundTo(1.005, 2), 1.01);
  assert.equal(roundTo(2.345, 2), 2.35);
});
