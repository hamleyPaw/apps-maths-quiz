// Sample quiz: converting between annual and period interest rates, using the
// textbook method (equivalent period rate = (1 + r)^(1/n) − 1).
import { money, short } from '../../engine/format.js';
import { convertRate } from './finance-math.js';

const PERIODS = [
  { n: 12, name: 'monthly' },
  { n: 4, name: 'quarterly' },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function annualToPeriod(rng) {
  const r = rng.step(2, 9.9, 0.1);
  const p = rng.pick(PERIODS);
  const rate = convertRate(r / 100, 1 / p.n);
  return {
    topic: 'Annual rate to period rate',
    parts: [{
      prompt: `<p>A savings account pays an effective annual rate of <strong>${short(r)}%</strong>.
        Interest is added ${p.name}. Find the equivalent ${p.name} interest rate,
        as a percentage to 4 decimal places.</p>`,
      answer: rate * 100, dp: 4, unit: '%',
      scheme: [
        { text: `Uses ${short(1 + r / 100, 5)}<sup>1/${p.n}</sup> − 1`, cause: 'rate' },
        { text: `Correct rate: ${(rate * 100).toFixed(4)}%`, cause: 'answer', auto: true },
      ],
      solution: `<p>${cap(p.name)} rate = ${short(1 + r / 100, 5)}<sup>1/${p.n}</sup> − 1
        = ${rate.toFixed(6)}, which is <b>${(rate * 100).toFixed(4)}%</b>.</p>`,
    }],
  };
}

function interestForAMonth(rng) {
  const balance = rng.step(1000, 9000, 50);
  const r = rng.step(3, 12.9, 0.1);
  const m = convertRate(r / 100, 1 / 12);
  const interest = balance * m;
  return {
    topic: 'Interest for one month',
    context: `<p>A loan has an outstanding balance of <strong>${money(balance)}</strong>.
      The effective annual rate is <strong>${short(r)}%</strong>, charged monthly using the
      equivalent monthly rate.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Find the equivalent monthly rate as a percentage, to 4 decimal places.</p>',
        answer: m * 100, dp: 4, unit: '%',
        scheme: [{ text: `Correct rate: ${(m * 100).toFixed(4)}%`, cause: 'rate', auto: true }],
        solution: `<p>${short(1 + r / 100, 5)}<sup>1/12</sup> − 1 = ${m.toFixed(6)}, which is <b>${(m * 100).toFixed(4)}%</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Find the interest charged for the first month, to the nearest penny.</p>',
        // 1p tolerance so using the rounded rate from (a) is still accepted.
        answer: interest, dp: 2, unit: '£', tol: 0.01,
        scheme: [
          { text: 'Multiplies the balance by the monthly rate (not the annual rate)', cause: 'formula' },
          { text: `Correct interest: ${money(interest)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>${money(balance)} × ${m.toFixed(6)} = <b>${money(interest)}</b>.</p>`,
      },
    ],
  };
}

function periodToAnnual(rng) {
  const mPct = rng.step(0.3, 1.5, 0.05);
  const annual = convertRate(mPct / 100, 12);
  return {
    topic: 'Period rate to annual rate',
    parts: [{
      prompt: `<p>A store card charges interest of <strong>${short(mPct)}%</strong> per month.
        Find the equivalent effective annual rate, as a percentage to 2 decimal places.</p>`,
      answer: annual * 100, dp: 2, unit: '%',
      scheme: [
        { text: `Uses ${short(1 + mPct / 100, 5)}<sup>12</sup> − 1 (not 12 × ${short(mPct)}%)`, cause: 'rate' },
        { text: `Correct rate: ${(annual * 100).toFixed(2)}%`, cause: 'answer', auto: true },
      ],
      solution: `<p>${short(1 + mPct / 100, 5)}<sup>12</sup> − 1 = ${annual.toFixed(6)},
        which is <b>${(annual * 100).toFixed(2)}%</b>.</p>`,
    }],
  };
}

export default {
  id: 'rate-conversion',
  version: 2,
  title: 'Interest rate conversion',
  area: 'Finance',
  section: '18.1',
  summary: 'Annual to monthly or quarterly rates, and back again.',
  questionCount: 6,
  formulas: `<p>Equivalent rate for a different period:</p><code>i_new = (1 + i_old)^k − 1</code>
    <p>k = new period length ÷ old period length. Year to month: k = 1/12. Month to year: k = 12.</p>`,
  generators: [annualToPeriod, interestForAMonth, periodToAnnual],
};
