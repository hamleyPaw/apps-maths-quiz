// 18.2 Loan repayment schedules. Ported from the "Chapter 18.2 Quiz" artifact:
// six schedule grids in the textbook layout, typed working and result in every
// cell, follow-through marking, 110 marks. Same number ranges and checks as the
// original, so every set gives sensible schedules.
import { money, short } from '../../engine/format.js';
import { buildSchedule, toPence } from '../../engine/schedule.js';

const up = (x, step) => Math.ceil(x / step - 1e-9) * step;

// Question shapes: payments per year, rows, whether the last row clears the loan.
const SHAPES = {
  1: { perYear: 12, rows: 3, final: false, per: 'Month', topic: '18.2 Monthly schedule' },
  2: { perYear: 12, rows: 3, final: false, per: 'Month', topic: '18.2 Monthly schedule' },
  3: { perYear: 12, rows: 3, final: true, per: 'Month', topic: '18.2 Final repayment' },
  4: { perYear: 1, rows: 3, final: true, per: 'Year', topic: '18.2 Yearly schedule' },
  5: { perYear: 4, rows: 4, final: true, per: 'Quarter', topic: '18.2 Quarterly schedule' },
  6: { perYear: 12, rows: 2, final: false, per: 'Month', topic: '18.2 Interpreting a schedule' },
};

function drawNumbers(n, rng) {
  if (n === 1) { const L = rng.step(3000, 9000, 100); return [L, rng.step(3, 8, 0.5), up((L * rng.step(3, 6, 0.5)) / 100, 5)]; }
  if (n === 2) { const L = rng.step(1200, 3900, 100); return [L, rng.step(1.5, 7, 0.5), up((L * rng.step(3, 6, 0.5)) / 100, 5)]; }
  if (n === 3) { const L = rng.step(900, 2700, 100); return [L, rng.step(3, 9, 0.5), up((L / 3) * rng.step(1.03, 1.09, 0.01), 10)]; }
  if (n === 4) { const L = rng.step(5000, 15000, 500); return [L, rng.step(2.5, 7, 0.5), up((L / 3) * rng.step(1.08, 1.16, 0.01), 100)]; }
  if (n === 5) { const L = rng.step(2000, 7000, 200); return [L, rng.step(3, 9, 0.5), up((L / 4) * rng.step(1.04, 1.1, 0.01), 10)]; }
  const L = rng.step(3000, 9000, 500);
  const a = rng.step(9, 18, 1);
  const monthly = (1 + a / 100) ** (1 / 12) - 1;
  return [L, a, up(L * monthly * rng.step(0.6, 0.85, 0.05), 5)];
}

// Keeps drawing until the schedule behaves: a smaller final payment where there
// is one, a balance that stays positive, and (question 6) interest above the payment.
function makeSchedule(n, rng) {
  const shape = SHAPES[n];
  for (;;) {
    const [loan, annualPct, payment] = drawNumbers(n, rng);
    const part = buildSchedule({ ...shape, loan, annualPct, payment });
    const ok = part.model.every((r) => (r.final ? r.rep >= payment * 0.4 && r.rep <= payment - 1 : r.out > 0))
      && (n !== 6 || payment <= toPence(loan * part.rate) - 2);
    if (ok) return part;
  }
}

const intro = (p) => `A loan of ${money(p.loan, 0)} has an effective rate of interest of ${short(p.annualPct)}% per annum.`;

function grid(n, text) {
  return (rng) => {
    const part = makeSchedule(n, rng);
    return { topic: SHAPES[n].topic, context: `<p>${intro(part)} ${text(part)}</p>`, parts: [part] };
  };
}

const q1 = grid(1, (p) => `It is repaid in regular monthly payments of ${money(p.payment, 0)}. Complete a partial loan repayment schedule to find the loan outstanding after three months.`);
const q2 = grid(2, (p) => `It is repaid in regular monthly payments of ${money(p.payment, 0)}. Complete a partial loan repayment schedule to find the loan outstanding after three months.`);
const q3 = grid(3, (p) => `It is repaid by monthly payments of ${money(p.payment, 0)}, with a smaller third and final payment that clears the loan. Complete the full schedule, including the final repayment.`);
const q4 = grid(4, (p) => `It is repaid by yearly payments of ${money(p.payment, 0)}, with a smaller third and final payment. Complete the full schedule.`);
const q5 = grid(5, (p) => `It is repaid by quarterly payments of ${money(p.payment, 0)}, with a smaller fourth and final payment. Complete the full schedule. Remember to convert the annual rate to a quarterly rate.`);

function q6(rng) {
  const part = makeSchedule(6, rng);
  const int1 = part.model[0].int;
  return {
    topic: SHAPES[6].topic,
    context: `<p>${intro(part)} The monthly repayment is ${money(part.payment, 0)}. Complete the schedule for the first two months.</p>`,
    parts: [
      { ...part, label: '(a)' },
      {
        label: '(b)',
        kind: 'choice',
        fixedAnswer: true, // the point of the question: the payment never covers the interest
        prompt: '<p><b>Will this loan ever be repaid by these payments?</b></p>',
        workingLabel: 'Explain your answer in a sentence, using figures from your schedule',
        workingPlaceholder: 'The interest each month is ...',
        options: ['Yes', 'No'],
        answer: 'No',
        scheme: [
          { text: `States that the interest content (about ${money(int1)}) is more than the ${money(part.payment, 0)} repayment, so the loan outstanding grows`, cause: 'explain' },
          { text: 'Answers No', cause: 'choice', auto: true },
        ],
        solution: `<p>The interest content each month is about ${money(int1)}, which is more than the ${money(part.payment, 0)}
          repayment. The capital content is negative, so the loan outstanding rises each month. <b>No</b>, the loan will never be repaid.</p>`,
      },
    ],
  };
}

export default {
  id: 'repayment-schedules',
  version: 1,
  title: 'Loan repayment schedules',
  area: 'Finance',
  section: '18.2',
  summary: 'Fill in the schedule grid: interest, capital, loan outstanding, final repayment. 6 questions, 110 marks.',
  wide: true,
  intro: `<p>Calculator allowed. Each cell has a Working box and a Result box. Type the calculation in the first,
    exactly as you would key it into your calculator, and the answer in the second. The app reads and marks both.
    Keep full values in your calculator for the rate, and round each interest content to the nearest penny.
    Use the rounded value from the row above, as in your book.</p>`,
  formulas: `
    <p>Interest is charged on the loan outstanding from the previous period.</p>
    <code>interest content = outstanding × ((1 + r)^(1/m) − 1)</code>
    <p>r is the effective annual rate and m is the number of payments a year (12 monthly, 4 quarterly, 1 yearly).</p>
    <code>capital content = repayment − interest content</code>
    <code>new outstanding = old outstanding − capital content</code>
    <p>Final repayment = outstanding + interest content for that period, so the loan ends at £0.</p>
    <p><b>Typing:</b> use + − × ÷ ( ) and ^ for powers, for example <code>5000*(1.04^(1/12)-1)</code>.</p>
    <p>Each cell's working and result earn a mark each. If an earlier cell is wrong, a later cell that is correct
      from your own earlier value still earns its mark (follow-through). Check this against the data booklet and your book.</p>`,
  causes: {
    interest: 'Interest content',
    rep: 'Final repayment',
    capital: 'Capital content',
    balance: 'Loan outstanding',
    choice: 'Conclusion in context',
    explain: 'Explaining in words',
  },
  generators: [q1, q2, q3, q4, q5, q6],
};
