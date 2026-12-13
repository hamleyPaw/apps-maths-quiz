// Builds the questions for one attempt from a quiz definition and a seed.
// Pure (no page or storage access), so it can be tested in Node.
import { createRng } from './rng.js';
import { marksFor } from './marking.js';

/*
A quiz definition looks like this (see js/quizzes/finance/rate-conversion.js):

  {
    id: 'rate-conversion',        // unique, used in the URL and for saved progress
    title: 'Interest rate conversion',
    area: 'Finance',              // Finance | Statistics | Modelling | Planning
    section: '18.1',              // textbook section, shown on the card
    summary: 'One-line description',
    questionCount: 6,             // how many questions per set
    generators: [fnA, fnB],       // each takes rng, returns a question; used in turn
  }

A generator returns:

  {
    prompt: '<p>HTML question text</p>',
    parts: [
      { label: '(a)', answer: 0.3434, dp: 4, unit: '%', marks: 1, tol?: 0.01, hint?: '...' },
    ],
    solution: '<p>HTML worked solution</p>',
  }

`answer` is the exact value; marking accepts anything within half a unit of
the last decimal place asked for (`dp`), unless `tol` is given.
*/

export function buildQuestionSet(quiz, seed) {
  const rng = createRng(seed);
  const count = quiz.questionCount ?? quiz.generators.length;
  const questions = [];
  for (let i = 0; i < count; i++) {
    const gen = quiz.generators[i % quiz.generators.length];
    const q = gen(rng);
    questions.push({ ...q, index: i, marks: marksFor(q) });
  }
  return questions;
}

export function validateQuestion(q) {
  const problems = [];
  if (!q.prompt) problems.push('missing prompt');
  if (!q.solution) problems.push('missing solution');
  if (!Array.isArray(q.parts) || q.parts.length === 0) problems.push('no parts');
  (q.parts || []).forEach((p, i) => {
    if (!Number.isFinite(p.answer)) problems.push(`part ${i}: answer is not a finite number`);
    if (!(p.marks > 0)) problems.push(`part ${i}: marks must be positive`);
  });
  return problems;
}
