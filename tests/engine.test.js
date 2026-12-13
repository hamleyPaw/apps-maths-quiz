import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import { parseNumber, checkPart, workingIsShown, scoreAttempt, roundTo } from '../js/engine/marking.js';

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

test('parseNumber reads money, percentages and commas', () => {
  assert.equal(parseNumber('£1,234.56'), 1234.56);
  assert.equal(parseNumber(' 0.2466% '), 0.2466);
  assert.equal(parseNumber('-3'), -3);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber('1.2.3'), null);
});

test('checkPart accepts correct rounding and rejects wrong answers', () => {
  const part = { answer: 0.246627, dp: 4 };
  assert.equal(checkPart(part, '0.2466').status, 'correct');
  assert.equal(checkPart(part, '0.24663').status, 'correct');
  assert.equal(checkPart(part, '0.2467').status, 'wrong');
  assert.equal(checkPart(part, '0.25').status, 'wrong');
  assert.equal(checkPart(part, 'x').status, 'invalid');
});

test('checkPart honours a custom tolerance', () => {
  const part = { answer: 12.3456, dp: 2, tol: 0.01 };
  assert.equal(checkPart(part, '12.35').status, 'correct');
  assert.equal(checkPart(part, '12.34').status, 'correct');
  assert.equal(checkPart(part, '12.36').status, 'wrong');
  assert.equal(checkPart(part, '12.33').status, 'wrong');
});

test('working must be typed and contain a number', () => {
  assert.equal(workingIsShown(''), false);
  assert.equal(workingIsShown('dunno'), false);
  assert.equal(workingIsShown('just guessed'), false);
  assert.equal(workingIsShown('1.03^(1/12)'), true);
});

test('scoreAttempt leaves skipped and unanswered questions out', () => {
  const qs = [
    { parts: [{ marks: 2 }] },
    { parts: [{ marks: 1 }, { marks: 2 }] },
    { parts: [{ marks: 3 }] },
    { parts: [{ marks: 1 }] },
  ];
  const answers = [
    { checked: true, results: [{ status: 'correct' }] },
    { checked: true, results: [{ status: 'correct' }, { status: 'wrong' }] },
    { skipped: true },
    undefined,
  ];
  assert.deepEqual(scoreAttempt(qs, answers), { score: 3, outOf: 5, skipped: 1, unanswered: 1 });
});

test('roundTo handles halves', () => {
  assert.equal(roundTo(1.005, 2), 1.01);
  assert.equal(roundTo(2.345, 2), 2.35);
});
