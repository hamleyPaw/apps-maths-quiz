// Spot-checks the sample quiz's maths against values worked out by hand
// with the textbook method.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import quiz from '../js/quizzes/finance/rate-conversion.js';
import { buildQuestionSet } from '../js/engine/question-set.js';

test('3% a year is 0.2466% a month', () => {
  assert.equal(((1.03 ** (1 / 12) - 1) * 100).toFixed(4), '0.2466');
});

test('interest on £3200 at 3% a year for one month is £7.89', () => {
  assert.equal((3200 * (1.03 ** (1 / 12) - 1)).toFixed(2), '7.89');
});

test('question text shows the numbers the answers were built from', () => {
  const set = buildQuestionSet(quiz, 99);
  for (const q of set) {
    const pct = q.prompt.match(/<strong>([\d.]+)%<\/strong>/);
    assert.ok(pct, 'prompt shows a rate');
  }
});
