// Outcome tables for tree diagrams (textbook 7.1 layout).
//
// One row per path through the tree: Outcome | Working | Probability, for
// example  PF | 0.7*0.65 | 0.455. The student types the multiplication along
// the branches and the result. Rows are independent, so there is no
// follow-through. The probabilities of all rows should add up to 1.
import { evaluate, hasOperator } from './calc.js';

const RESULT_TOL = 0.00005 + 1e-9; // results may be rounded to 4 decimal places
const WORK_TOL = 1e-6; // working should be the exact multiplication

// spec: {
//   stages: [ [{ code: 'P', name: 'pass', p: 0.7 }, { code: 'F', name: 'fail', p: 0.3 }], ... ],
//   marksPerRow: 2 (working and result, default) or 1 (both right earns the mark),
//   label, prompt
// }
// Events are independent, so each stage has the same probabilities on every branch.
export function buildOutcomes(spec) {
  const marksPerRow = spec.marksPerRow ?? 2;
  let paths = [[]];
  for (const stage of spec.stages) {
    paths = paths.flatMap((path) => stage.map((opt) => [...path, opt]));
  }
  const rows = paths.map((path, i) => ({
    id: `r${i}`,
    code: path.map((o) => o.code).join(''),
    names: path.map((o) => o.name),
    factors: path.map((o) => o.p),
    value: clean(path.reduce((v, o) => v * o.p, 1)),
  }));
  const scheme = rows.flatMap((r) =>
    marksPerRow === 1
      ? [{ text: `${r.code}: working and probability`, cause: 'multiply', auto: true }]
      : [
        { text: `${r.code}: working (multiplies along the branches)`, cause: 'multiply', auto: true },
        { text: `${r.code}: probability`, cause: 'multiply', auto: true },
      ],
  );
  return { kind: 'outcomes', ...spec, marksPerRow, rows, cells: rows, scheme };
}

// Removes floating-point noise: 0.7 * 0.2 gives 0.14, not 0.13999999999999999.
export function clean(x) {
  return Number(x.toFixed(10));
}

// Reads a typed probability: a decimal, a fraction such as 9/25, or a percentage.
export function parseProbability(text) {
  const raw = String(text ?? '').trim().replace(/\s/g, '').replace(/[−–]/g, '-');
  if (!raw) return null;
  const pct = raw.endsWith('%');
  const s = pct ? raw.slice(0, -1) : raw;
  let v = null;
  const frac = s.match(/^(\d+\.?\d*|\.\d+)\/(\d+\.?\d*|\.\d+)$/);
  if (frac) v = Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2]);
  else if (/^(\d+\.?\d*|\.\d+)$/.test(s)) v = Number(s);
  if (v === null) return null;
  return pct ? v / 100 : v;
}

// inputs: { [rowId]: { work, res } }. Returns { status: 'invalid', errors } if any
// working is not a readable calculation or any result is not a number.
export function markOutcomes(part, inputs = {}) {
  const errors = {};
  for (const r of part.rows) {
    const cell = inputs[r.id] || {};
    let readable = true;
    try { evaluate(cell.work); } catch { readable = false; }
    const badWork = !String(cell.work ?? '').trim() || !readable || !hasOperator(cell.work);
    const badRes = parseProbability(cell.res) === null;
    if (badWork || badRes) errors[r.id] = { work: badWork, res: badRes };
  }
  if (Object.keys(errors).length) return { status: 'invalid', errors };

  const cells = {};
  let total = 0;
  for (const r of part.rows) {
    const wval = evaluate(inputs[r.id].work);
    const val = parseProbability(inputs[r.id].res);
    total += val;
    cells[r.id] = {
      wval,
      val,
      wstat: Math.abs(wval - r.value) <= WORK_TOL ? 'good' : 'bad',
      rstat: Math.abs(val - r.value) <= RESULT_TOL ? 'good' : 'bad',
    };
  }
  const list = Object.values(cells);
  const allGood = list.every((c) => c.wstat === 'good' && c.rstat === 'good');
  const anyGood = list.some((c) => c.wstat === 'good' || c.rstat === 'good');
  return { status: allGood ? 'correct' : anyGood ? 'partial' : 'wrong', cells, total: clean(total) };
}

// Ticks in the same order as the scheme.
export function outcomesTicks(part, result) {
  return part.rows.flatMap((r) => {
    const c = result.cells?.[r.id];
    const w = c?.wstat === 'good';
    const v = c?.rstat === 'good';
    return part.marksPerRow === 1 ? [w && v] : [w, v];
  });
}

// Correct inputs for every row (used by tests).
export function outcomesModelInputs(part) {
  const inputs = {};
  for (const r of part.rows) {
    inputs[r.id] = { work: r.factors.join('*'), res: String(r.value) };
  }
  return inputs;
}
