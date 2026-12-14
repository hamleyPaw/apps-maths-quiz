// Builds the questions for one attempt from a quiz definition and a seed.
// Pure (no page or storage access), so it can be tested in Node.
import { createRng } from './rng.js';
import { marksFor } from './marking.js';

/*
A quiz definition (see js/quizzes/finance/compound-interest.js):

  {
    id: 'compound-interest',      // unique, used in the URL and for saved progress
    version: 1,                   // bump if a change would break saved attempts
    title: 'Compound interest',
    area: 'Finance',              // Finance | Statistics | Modelling | Planning
    section: '15.1 to 15.4',      // textbook sections, shown on the card
    summary: 'One-line description',
    intro: '<p>Optional HTML shown above the questions</p>',
    formulas: '<p>Optional HTML for the "Formulas" panel</p>',
    causes: { rate: 'Converting the rate', ... },  // optional, names for scheme causes
    questionCount: 12,            // defaults to the number of generators
    generators: [fnA, fnB, ...],  // each takes rng and returns a question; used in turn
  }

A generator returns:

  {
    topic: '15.1 Compounding interest',   // optional, shown under the heading
    context: '<p>Shared text for all parts</p>',  // optional
    parts: [
      {
        label: '(a)',                       // optional
        prompt: '<p>Find ...</p>',
        kind: 'number',                     // or 'choice' with options: ['Yes', 'No'],
                                            // or a grid: buildSchedule() (engine/schedule.js)
                                            // or buildOutcomes() (engine/outcomes.js)
        answer: 3020.0782,                  // exact value (or the option text for choice)
        dp: 2, unit: '£',                   // '£' goes before the box; anything else after
        tol: 0.01,                          // optional; default is half a unit in the last place
        probability: true,                  // optional; reads "30.8%" as 0.308
        scheme: [                           // one mark per item
          { text: 'Uses 2500 × 1.032<sup>6</sup>', cause: 'formula' },
          { text: 'Correct value: £3,020.08', cause: 'answer', auto: true },
        ],
        solution: '<p>Worked solution</p>',
      },
    ],
  }

Items with `auto: true` are ticked by the app when the answer is right. The
others are working marks the student ticks after reading the model solution.
A part with no scheme gets `marks` auto-marked items (default 1).
*/

function normalisePart(p) {
  const kind = p.kind || 'number';
  const scheme =
    p.scheme && p.scheme.length
      ? p.scheme
      : Array.from({ length: p.marks ?? 1 }, () => ({ text: 'Correct answer', cause: 'answer', auto: true }));
  return { ...p, kind, scheme };
}

export function buildQuestionSet(quiz, seed) {
  const rng = createRng(seed);
  const count = quiz.questionCount ?? quiz.generators.length;
  const questions = [];
  for (let i = 0; i < count; i++) {
    const gen = quiz.generators[i % quiz.generators.length];
    const raw = gen(rng);
    const q = { ...raw, parts: raw.parts.map(normalisePart) };
    questions.push({ ...q, index: i, marks: marksFor(q) });
  }
  return questions;
}

export function validateQuestion(q) {
  const problems = [];
  if (!Array.isArray(q.parts) || q.parts.length === 0) problems.push('no parts');
  (q.parts || []).forEach((p, i) => {
    if (!p.prompt && !q.context) problems.push(`part ${i}: no prompt`);
    const grid = p.kind === 'schedule' || p.kind === 'outcomes';
    if (!p.solution && !grid) problems.push(`part ${i}: no solution`);
    if (p.kind === 'choice') {
      if (!Array.isArray(p.options) || !p.options.includes(p.answer)) {
        problems.push(`part ${i}: answer is not one of the options`);
      }
    } else if (grid) {
      if (!p.cells?.length) problems.push(`part ${i}: grid has no cells`);
    } else if (!Number.isFinite(p.answer)) {
      problems.push(`part ${i}: answer is not a finite number`);
    }
    if (!p.scheme.some((s) => s.auto)) problems.push(`part ${i}: no automatically marked item`);
  });
  return problems;
}
