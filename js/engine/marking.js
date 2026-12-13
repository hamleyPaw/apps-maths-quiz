// Reading typed answers and deciding whether they are right.

// Turns what the student typed into a number. Accepts "£1,234.56", "0.2466%", " 12 ".
// Returns null if it is not a number.
export function parseNumber(text) {
  if (text == null) return null;
  const s = String(text).trim().replace(/[£$,%\s]/g, '');
  if (s === '') return null;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  return Number(s);
}

export function roundTo(x, dp) {
  const f = 10 ** dp;
  return Math.round((x + Math.sign(x) * Number.EPSILON) * f) / f;
}

// Default tolerance is half a unit in the last place asked for, so a correctly
// rounded answer (or a more precise one) is accepted. A part can set its own `tol`.
export function toleranceFor(part) {
  if (typeof part.tol === 'number') return part.tol;
  const dp = part.dp ?? 2;
  return 0.5 * 10 ** -dp;
}

export function checkPart(part, input) {
  const value = parseNumber(input);
  if (value === null) return { status: 'invalid', value: null };
  const ok = Math.abs(value - part.answer) <= toleranceFor(part) + 1e-9;
  return { status: ok ? 'correct' : 'wrong', value };
}

// Working must be typed before an answer is checked: at least a few characters
// and at least one number, so a single word cannot get past it.
export const MIN_WORKING_LENGTH = 6;

export function workingIsShown(text) {
  const t = (text || '').trim();
  return t.length >= MIN_WORKING_LENGTH && /\d/.test(t);
}

export function marksFor(question) {
  return question.parts.reduce((sum, p) => sum + (p.marks ?? 1), 0);
}

// Score for a whole attempt. Skipped and unanswered questions are left out of
// both the score and the total.
export function scoreAttempt(questions, answers) {
  let score = 0;
  let outOf = 0;
  let skipped = 0;
  let unanswered = 0;
  questions.forEach((q, i) => {
    const a = answers[i];
    if (a?.checked) {
      outOf += marksFor(q);
      a.results.forEach((r, j) => {
        if (r.status === 'correct') score += q.parts[j].marks ?? 1;
      });
    } else if (a?.skipped) {
      skipped += 1;
    } else {
      unanswered += 1;
    }
  });
  return { score, outOf, skipped, unanswered };
}
