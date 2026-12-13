// Sample quiz: converting between annual and period interest rates, using the
// textbook method (equivalent period rate = (1 + r)^(1/n) − 1).
import { money, short } from '../../engine/format.js';

const PERIODS = [
  { n: 12, name: 'monthly', noun: 'month' },
  { n: 4, name: 'quarterly', noun: 'quarter' },
];

function annualToPeriod(rng) {
  const r = rng.step(2, 9.9, 0.1);
  const p = rng.pick(PERIODS);
  const rate = (1 + r / 100) ** (1 / p.n) - 1;
  return {
    prompt: `<p>A savings account pays an annual interest rate of <strong>${short(r)}%</strong>.
      Interest is added ${p.name}.</p>
      <p>Find the equivalent ${p.name} interest rate. Give your answer as a percentage to 4 decimal places.</p>`,
    parts: [{ label: `${cap(p.name)} rate`, answer: rate * 100, dp: 4, unit: '%', marks: 2 }],
    solution: `<p>${cap(p.name)} rate = (1 + ${short(r / 100, 5)})<sup>1/${p.n}</sup> − 1
      = ${rate.toFixed(6)}</p>
      <p>= <strong>${(rate * 100).toFixed(4)}%</strong></p>`,
  };
}

function interestForAMonth(rng) {
  const balance = rng.step(1000, 9000, 50);
  const r = rng.step(3, 12.9, 0.1);
  const m = (1 + r / 100) ** (1 / 12) - 1;
  const interest = balance * m;
  return {
    prompt: `<p>A loan has an outstanding balance of <strong>${money(balance)}</strong>.
      The annual interest rate is <strong>${short(r)}%</strong>, charged monthly using the
      equivalent monthly rate.</p>
      <p>(a) Find the equivalent monthly rate as a percentage, to 4 decimal places.</p>
      <p>(b) Find the interest charged for the first month, to the nearest penny.</p>`,
    parts: [
      { label: '(a)', answer: m * 100, dp: 4, unit: '%', marks: 1 },
      // 1p tolerance so using the rounded rate from (a) is still accepted.
      { label: '(b)', answer: interest, dp: 2, unit: '£', marks: 2, tol: 0.01 },
    ],
    solution: `<p>(a) Monthly rate = ${short(1 + r / 100, 5)}<sup>1/12</sup> − 1
      = ${m.toFixed(6)} = <strong>${(m * 100).toFixed(4)}%</strong></p>
      <p>(b) Interest = ${money(balance)} × (${short(1 + r / 100, 5)}<sup>1/12</sup> − 1)
      = <strong>${money(interest)}</strong></p>`,
  };
}

function periodToAnnual(rng) {
  const mPct = rng.step(0.3, 1.5, 0.05);
  const annual = (1 + mPct / 100) ** 12 - 1;
  return {
    prompt: `<p>A store card charges interest of <strong>${short(mPct)}%</strong> per month.</p>
      <p>Find the equivalent annual interest rate. Give your answer as a percentage to 2 decimal places.</p>`,
    parts: [{ label: 'Annual rate', answer: annual * 100, dp: 2, unit: '%', marks: 2 }],
    solution: `<p>Annual rate = (1 + ${short(mPct / 100, 5)})<sup>12</sup> − 1
      = ${annual.toFixed(6)}</p>
      <p>= <strong>${(annual * 100).toFixed(2)}%</strong></p>`,
  };
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default {
  id: 'rate-conversion',
  title: 'Interest rate conversion',
  area: 'Finance',
  section: '18.1',
  summary: 'Annual to monthly or quarterly rates, and back again.',
  questionCount: 6,
  generators: [annualToPeriod, interestForAMonth, periodToAnnual],
};
