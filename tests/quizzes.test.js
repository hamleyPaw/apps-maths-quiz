// Checks every quiz in the registry: unique ids, and 200 random sets build
// without errors, with answers that mark correctly when rounded as asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUIZZES, AREAS } from '../js/quizzes/index.js';
import { buildQuestionSet, validateQuestion } from '../js/engine/question-set.js';
import { checkPart } from '../js/engine/marking.js';
import { modelInputs } from '../js/engine/schedule.js';
import { outcomesModelInputs } from '../js/engine/outcomes.js';

test('quiz ids are unique and URL-safe', () => {
  const ids = QUIZZES.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[\w-]+$/);
});

test('every quiz has a known area', () => {
  for (const q of QUIZZES) assert.ok(AREAS.includes(q.area), `${q.id}: unknown area ${q.area}`);
});

for (const quiz of QUIZZES) {
  test(`${quiz.id}: 200 sets build cleanly and mark their own answers correct`, () => {
    const count = quiz.questionCount ?? quiz.generators.length;
    for (let seed = 1; seed <= 200; seed++) {
      const set = buildQuestionSet(quiz, seed);
      assert.equal(set.length, count);
      for (const q of set) {
        assert.deepEqual(validateQuestion(q), [], `seed ${seed}, question ${q.index + 1}`);
        for (const p of q.parts) {
          if (p.kind === 'schedule') {
            assert.equal(checkPart(p, modelInputs(p)).status, 'correct', `seed ${seed} Q${q.index + 1}: model schedule`);
            continue;
          }
          if (p.kind === 'outcomes') {
            assert.equal(checkPart(p, outcomesModelInputs(p)).status, 'correct', `seed ${seed} Q${q.index + 1}: model outcome table`);
            const sum = p.rows.reduce((t, r) => t + r.value, 0);
            assert.ok(Math.abs(sum - 1) < 1e-9, `seed ${seed} Q${q.index + 1}: outcomes add to ${sum}`);
            continue;
          }
          const typed = p.kind === 'choice' ? p.answer : p.answer.toFixed(p.dp ?? 2);
          assert.equal(checkPart(p, typed).status, 'correct', `seed ${seed} Q${q.index + 1}: ${typed} vs ${p.answer}`);
          if (p.kind !== 'choice') assert.ok(p.answer > 0, `seed ${seed} Q${q.index + 1}: answer should be positive`);
        }
      }
    }
  });

  test(`${quiz.id}: same seed rebuilds the same set`, () => {
    assert.deepEqual(buildQuestionSet(quiz, 12345), buildQuestionSet(quiz, 12345));
  });
}

test('ported quizzes keep their original mark totals', () => {
  const total = (id) => buildQuestionSet(QUIZZES.find((q) => q.id === id), 1).reduce((s, q) => s + q.marks, 0);
  assert.equal(total('compound-interest'), 37);
  assert.equal(total('loan-interest-periods'), 41);
  assert.equal(total('repayment-schedules'), 110);
});

test('choice answers are not always the same option', () => {
  for (const quiz of QUIZZES) {
    const seen = {};
    for (let seed = 1; seed <= 200; seed++) {
      for (const q of buildQuestionSet(quiz, seed)) {
        q.parts.forEach((p, j) => {
          if (p.kind !== 'choice' || p.fixedAnswer) return;
          const key = `${q.index}-${j}`;
          (seen[key] ||= new Set()).add(p.answer);
        });
      }
    }
    for (const [key, answers] of Object.entries(seen)) {
      assert.ok(answers.size > 1, `${quiz.id} question ${key} always has the same answer`);
    }
  }
});
