// Checks every quiz in the registry: unique ids, and 200 random sets build
// without errors and with sensible answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUIZZES, AREAS } from '../js/quizzes/index.js';
import { buildQuestionSet, validateQuestion } from '../js/engine/question-set.js';
import { checkPart } from '../js/engine/marking.js';

test('quiz ids are unique and URL-safe', () => {
  const ids = QUIZZES.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[\w-]+$/);
});

test('every quiz has a known area', () => {
  for (const q of QUIZZES) assert.ok(AREAS.includes(q.area), `${q.id}: unknown area ${q.area}`);
});

for (const quiz of QUIZZES) {
  test(`${quiz.id}: 200 sets build cleanly`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const set = buildQuestionSet(quiz, seed);
      assert.equal(set.length, quiz.questionCount);
      for (const q of set) {
        assert.deepEqual(validateQuestion(q), [], `seed ${seed}, question ${q.index + 1}`);
        // The answer rounded to the requested places must mark as correct.
        for (const p of q.parts) {
          const typed = p.answer.toFixed(p.dp ?? 2);
          assert.equal(checkPart(p, typed).status, 'correct', `seed ${seed}: ${typed} vs ${p.answer}`);
        }
      }
    }
  });

  test(`${quiz.id}: same seed rebuilds the same set`, () => {
    const a = buildQuestionSet(quiz, 12345);
    const b = buildQuestionSet(quiz, 12345);
    assert.deepEqual(a, b);
  });
}
