// Loan repayment schedule grids (textbook 18.2 layout).
//
// Each row: Repayment | Interest content | Capital content | Loan outstanding.
// Interest content is rounded to the penny each period. The student types a
// calculation (working) and a result into every cell; each is worth a mark.
// Follow-through: a cell that is right from the student's own earlier values
// still earns its mark.
import { evaluate, hasOperator } from './calc.js';

export const toPence = (x) => Math.round((x + Math.sign(x) * 1e-9) * 100) / 100;
const TOL = 0.0051;

export const COLUMNS = {
  int: { label: 'Interest content', cause: 'interest' },
  rep: { label: 'Repayment', cause: 'rep' },
  cap: { label: 'Capital content', cause: 'capital' },
  out: { label: 'Loan outstanding', cause: 'balance' },
};

// spec: { loan, annualPct, perYear, rows, payment, final, per }
// final = true: the last row's repayment clears the loan (student works it out).
export function buildSchedule(spec) {
  const { loan, annualPct, perYear, rows, payment, final } = spec;
  const rate = (1 + annualPct / 100) ** (1 / perYear) - 1;
  const model = [];
  let balance = loan;
  for (let k = 1; k <= rows; k++) {
    const isFinal = Boolean(final) && k === rows;
    const int = toPence(balance * rate);
    const rep = isFinal ? toPence(balance + int) : payment;
    const cap = toPence(rep - int);
    const out = toPence(balance - cap);
    model.push({ k, prev: balance, rep, int, cap, out, final: isFinal });
    balance = out;
  }
  const cells = [];
  for (const r of model) {
    cells.push({ id: `${r.k}-int`, k: r.k, col: 'int' });
    if (r.final) cells.push({ id: `${r.k}-rep`, k: r.k, col: 'rep' });
    cells.push({ id: `${r.k}-cap`, k: r.k, col: 'cap' });
    if (!r.final) cells.push({ id: `${r.k}-out`, k: r.k, col: 'out' });
  }
  const per = spec.per || 'Month';
  // One mark for the working and one for the result in every cell.
  const scheme = cells.flatMap((c) => [
    { text: `${per} ${c.k} ${COLUMNS[c.col].label.toLowerCase()}: working`, cause: COLUMNS[c.col].cause, auto: true },
    { text: `${per} ${c.k} ${COLUMNS[c.col].label.toLowerCase()}: result`, cause: COLUMNS[c.col].cause, auto: true },
  ]);
  return { kind: 'schedule', ...spec, per, rate, model, cells, scheme };
}

function parseResult(text) {
  const u = String(text ?? '').replace(/[£,\s]/g, '').replace(/[−–]/g, '-');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(u) ? parseFloat(u) : null;
}

// inputs: { [cellId]: { work, res } }. Returns { status: 'invalid', errors } if
// any working can't be read as a calculation or any result isn't a number.
export function markSchedule(part, inputs = {}) {
  const errors = {};
  for (const c of part.cells) {
    const cell = inputs[c.id] || {};
    let readable = true;
    try { evaluate(cell.work); } catch { readable = false; }
    const badWork = !String(cell.work ?? '').trim() || !readable || !hasOperator(cell.work);
    const badRes = parseResult(cell.res) === null;
    if (badWork || badRes) errors[c.id] = { work: badWork, res: badRes };
  }
  if (Object.keys(errors).length) return { status: 'invalid', errors };

  const val = (id) => {
    const v = parseResult(inputs[id]?.res);
    return v === null ? null : toPence(v);
  };
  const out = {};
  for (const r of part.model) {
    const prevOut = r.k === 1 ? part.loan : val(`${r.k - 1}-out`) ?? part.model[r.k - 2].out;
    const myInt = val(`${r.k}-int`) ?? r.int;
    const myRep = r.final ? val(`${r.k}-rep`) ?? r.rep : part.payment;
    const myCap = val(`${r.k}-cap`) ?? r.cap;
    for (const col of ['int', 'rep', 'cap', 'out']) {
      const id = `${r.k}-${col}`;
      if (!part.cells.some((c) => c.id === id)) continue;
      const ft = {
        int: () => toPence(prevOut * part.rate),
        rep: () => toPence(prevOut + myInt),
        cap: () => toPence(myRep - myInt),
        out: () => toPence(prevOut - myCap),
      }[col]();
      const model = r[col];
      const judge = (x) => (Math.abs(x - model) <= TOL ? 'good' : Math.abs(x - ft) <= TOL ? 'ft' : 'bad');
      const wval = toPence(evaluate(inputs[id].work));
      const v = val(id);
      out[id] = { wval, val: v, wstat: judge(wval), rstat: judge(v) };
    }
  }
  const allGood = Object.values(out).every((c) => c.wstat === 'good' && c.rstat === 'good');
  const anyMark = Object.values(out).some((c) => c.wstat !== 'bad' || c.rstat !== 'bad');
  return { status: allGood ? 'correct' : anyMark ? 'partial' : 'wrong', cells: out };
}

// Ticks in the same order as the scheme: working then result for each cell.
export function scheduleTicks(part, result) {
  const ok = (s) => s === 'good' || s === 'ft';
  return part.cells.flatMap((c) => {
    const r = result.cells?.[c.id];
    return [ok(r?.wstat), ok(r?.rstat)];
  });
}

// Correct inputs for every cell (used by tests and to show a full model).
export function modelInputs(part) {
  const rateTxt = part.perYear === 1
    ? `${Number((part.annualPct / 100).toFixed(6))}`
    : `(${Number((1 + part.annualPct / 100).toFixed(6))}^(1/${part.perYear})-1)`;
  const inputs = {};
  for (const r of part.model) {
    const set = (col, work) => { inputs[`${r.k}-${col}`] = { work, res: r[col].toFixed(2) }; };
    set('int', `${r.prev.toFixed(2)}*${rateTxt}`);
    if (r.final) set('rep', `${r.prev.toFixed(2)}+${r.int.toFixed(2)}`);
    set('cap', `${r.rep.toFixed(2)}-${r.int.toFixed(2)}`);
    if (!r.final) set('out', `${r.prev.toFixed(2)}-${r.cap.toFixed(2)}`);
  }
  return inputs;
}
