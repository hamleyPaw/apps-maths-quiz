import { markSchedule, scheduleTicks } from './schedule.js';
import { markOutcomes, outcomesTicks } from './outcomes.js';

// Reading typed answers, deciding whether they are right, and adding up marks.
//
// Marks come from each part's mark scheme: a list of items, each worth one mark.
// Items with `auto: true` are ticked by the app when the answer is right; the
// others are working marks the student ticks after comparing their working with
// the model solution.

export const DEFAULT_CAUSES = {
  rate: 'Converting or choosing the rate',
  periods: 'Counting the periods',
  formula: 'Applying the formula',
  interpret: 'Conclusions in context',
  answer: 'Final answer and rounding',
};

// Turns what the student typed into a number. Accepts "£1,234.56", "0.2466%",
// " 12 ", a typographic minus and a simple fraction such as "9/25".
// Returns null if it is not a number.
export function parseNumber(text) {
  if (text == null) return null;
  const s = String(text).trim().replace(/[£$,%\s]/g, '').replace(/−/g, '-');
  if (s === '') return null;
  const frac = s.match(/^([-+]?(?:\d+\.?\d*|\.\d+))\/(\d+\.?\d*|\.\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    return den === 0 ? null : Number(frac[1]) / den;
  }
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
  return 0.5 * 10 ** -(part.dp ?? 2);
}

// status: 'correct' | 'close' (within ten times the tolerance: a rounding slip)
//       | 'wrong' | 'blank' | 'invalid' (typed something that is not a number)
// Grids (schedule, outcomes) return 'correct' | 'partial' | 'wrong' | 'invalid' with per-cell detail.
export function checkPart(part, input) {
  if (part.kind === 'schedule') return markSchedule(part, input || {});
  if (part.kind === 'outcomes') return markOutcomes(part, input || {});
  const raw = input == null ? '' : String(input).trim();
  if (raw === '') return { status: 'blank', value: null };
  if (part.kind === 'choice') {
    return { status: raw === part.answer ? 'correct' : 'wrong', value: raw };
  }
  let value = parseNumber(raw);
  if (value === null) return { status: 'invalid', value: null };
  // Probability parts want a decimal, but "30.8%" means 0.308 there.
  if (part.probability && raw.includes('%')) value /= 100;
  const diff = Math.abs(value - part.answer);
  const tol = toleranceFor(part);
  if (diff <= tol + 1e-9) return { status: 'correct', value };
  if (diff <= tol * 10 + 1e-9) return { status: 'close', value };
  return { status: 'wrong', value };
}

// Working must be typed before an answer is checked: at least a few characters
// and at least one number, so a single word cannot get past it.
export const MIN_WORKING_LENGTH = 6;

// Grid parts (repayment schedules, outcome tables) have working in every cell
// instead of one working box.
export const isGrid = (part) => part.kind === 'schedule' || part.kind === 'outcomes';

export function workingIsShown(text) {
  const t = (text || '').trim();
  return t.length >= MIN_WORKING_LENGTH && /\d/.test(t);
}

export const partMarks = (part) => part.scheme.length;
export const marksFor = (question) => question.parts.reduce((s, p) => s + partMarks(p), 0);

// Ticks straight after checking: auto items follow the answer, working items start unticked.
export function initialTicks(part, result) {
  if (part.kind === 'schedule') return scheduleTicks(part, result);
  if (part.kind === 'outcomes') return outcomesTicks(part, result);
  return part.scheme.map((item) => Boolean(item.auto) && result.status === 'correct');
}

export function questionScore(question, answer) {
  if (!answer?.checked) return 0;
  return question.parts.reduce(
    (sum, _, j) => sum + (answer.ticks?.[j] || []).filter(Boolean).length,
    0,
  );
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
      score += questionScore(q, a);
    } else if (a?.skipped) {
      skipped += 1;
    } else {
      unanswered += 1;
    }
  });
  return { score, outOf, skipped, unanswered };
}

// Marks lost on checked questions, grouped by the cause on each scheme item.
export function lostByCause(questions, answers) {
  const lost = {};
  questions.forEach((q, i) => {
    const a = answers[i];
    if (!a?.checked) return;
    q.parts.forEach((p, j) => {
      p.scheme.forEach((item, k) => {
        if (!a.ticks?.[j]?.[k]) {
          const c = item.cause || 'answer';
          lost[c] = (lost[c] || 0) + 1;
        }
      });
    });
  });
  return lost;
}
