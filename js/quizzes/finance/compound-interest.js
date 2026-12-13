// Chapter 15: compound interest, 15.1 to 15.4. Ported from the "Chapter 15 Quiz"
// artifact: same question types, topics and mark schemes (37 marks), with new
// numbers for every set.
import { money, short } from '../../engine/format.js';
import { compound, convertRate } from './finance-math.js';

const f = (pct) => short(1 + pct / 100, 6); // growth factor as text, e.g. 3.2 -> "1.032"
const pctTxt = (x, dp) => `${(x * 100).toFixed(dp)}%`;

const T1 = '15.1 Compounding interest';
const T2 = '15.2 Different time frequencies';
const T3 = '15.3 Converting between time frequencies';
const T4 = '15.4 Combining interest rates';

function q1ValueAfterYears(rng) {
  const P = rng.step(1000, 9000, 500);
  const r = rng.step(1.5, 5, 0.1);
  const n = rng.int(3, 10);
  const A = compound(P, r / 100, n);
  return {
    topic: T1,
    parts: [{
      prompt: `<p>${money(P, 0)} is invested at ${short(r)}% a year, compound interest.
        Find the value of the investment after ${n} years, to the nearest penny.</p>`,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Uses ${P} × ${f(r)}<sup>${n}</sup>`, cause: 'formula' },
        { text: `Correct value: ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>A = ${P} × ${f(r)}<sup>${n}</sup> = ${A.toFixed(4)}, which is <b>${money(A)}</b>.</p>`,
    }],
  };
}

function q2InterestEarned(rng) {
  const P = rng.step(2000, 10000, 500);
  const r = rng.step(1.5, 4.5, 0.1);
  const n = rng.int(3, 8);
  const A = compound(P, r / 100, n);
  const I = A - P;
  return {
    topic: T1,
    parts: [{
      prompt: `<p>${money(P, 0)} is invested at ${short(r)}% a year, compound interest.
        Find the interest earned in ${n} years, to the nearest penny.</p>`,
      answer: I, dp: 2, unit: '£', tol: 0.01,
      scheme: [
        { text: `Uses ${P} × ${f(r)}<sup>${n}</sup> = ${money(A)}`, cause: 'formula' },
        { text: `Subtracts the ${money(P, 0)} invested to find the interest`, cause: 'interpret' },
        { text: `Correct interest: ${money(I)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>Value = ${P} × ${f(r)}<sup>${n}</sup> = ${A.toFixed(4)}.
        Interest = ${A.toFixed(2)} − ${P} = <b>${money(I)}</b>.</p>`,
    }],
  };
}

function q3Depreciation(rng) {
  const P = rng.step(8000, 25000, 500);
  const d = rng.int(8, 20);
  const n = rng.int(2, 5);
  const factor = 1 - d / 100;
  const A = compound(P, -d / 100, n);
  return {
    topic: T1,
    parts: [{
      prompt: `<p>A car costing ${money(P, 0)} loses ${d}% of its value each year.
        Find its value after ${n} years, to the nearest penny.</p>`,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Uses a yearly factor of ${short(factor)} (a fall of ${d}%)`, cause: 'rate' },
        { text: `Uses ${P} × ${short(factor)}<sup>${n}</sup>`, cause: 'formula' },
        { text: `Correct value: ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>Factor = 1 − ${short(d / 100)} = ${short(factor)}.
        Value = ${P} × ${short(factor)}<sup>${n}</sup> = ${A.toFixed(4)}, which is <b>${money(A)}</b>.</p>`,
    }],
  };
}

// Questions 4 to 6: a rate per month or per quarter over a number of years.
function periodGrowth({ unit, perYear, P, i, years, loan }) {
  const n = years * perYear;
  const A = compound(P, i / 100, n);
  const what = loan ? 'amount owed' : 'value';
  const prompt = loan
    ? `<p>A loan of ${money(P, 0)} charges ${short(i)}% interest per ${unit}. No repayments are made.
        Find the amount owed after ${years} years, to the nearest penny.</p>`
    : `<p>${money(P, 0)} is invested at ${short(i)}% per ${unit}, compound interest.
        Find its value after ${years} years, to the nearest penny.</p>`;
  return {
    topic: T2,
    parts: [{
      prompt,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Counts n = ${n} ${unit}s`, cause: 'periods' },
        { text: `Uses ${P} × ${f(i)}<sup>${n}</sup>`, cause: 'formula' },
        { text: `Correct ${what}: ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>${years} years = ${n} ${unit}s. A = ${P} × ${f(i)}<sup>${n}</sup> = ${A.toFixed(4)},
        which is <b>${money(A)}</b>.</p>`,
    }],
  };
}

const q4Monthly = (rng) => periodGrowth({
  unit: 'month', perYear: 12, P: rng.step(1000, 6000, 500), i: rng.step(0.2, 0.8, 0.05), years: rng.int(2, 5),
});
const q5Quarterly = (rng) => periodGrowth({
  unit: 'quarter', perYear: 4, P: rng.step(2000, 12000, 1000), i: rng.step(0.8, 1.8, 0.1), years: rng.int(3, 6),
});
const q6LoanMonthly = (rng) => periodGrowth({
  unit: 'month', perYear: 12, P: rng.step(2000, 9000, 500), i: rng.step(0.5, 1.5, 0.1), years: rng.int(1, 3), loan: true,
});

function q7MonthlyToAnnual(rng) {
  const i = rng.step(0.2, 0.9, 0.05);
  const r = convertRate(i / 100, 12);
  return {
    topic: T3,
    parts: [{
      prompt: `<p>A savings account pays ${short(i)}% per month. Find the equivalent effective
        annual rate, as a percentage to 2 decimal places.</p>`,
      answer: r * 100, dp: 2, unit: '% a year',
      scheme: [
        { text: `Uses ${f(i)}<sup>12</sup> (k = 12)`, cause: 'rate' },
        { text: `Correct rate: ${pctTxt(r, 2)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>r = ${f(i)}<sup>12</sup> − 1 = ${r.toFixed(6)}, which is <b>${pctTxt(r, 2)}</b>.</p>`,
    }],
  };
}

function q8AnnualToMonthly(rng) {
  const r = rng.step(2, 9, 0.5);
  const i = convertRate(r / 100, 1 / 12);
  return {
    topic: T3,
    parts: [{
      prompt: `<p>Find the monthly rate equivalent to an effective annual rate of ${short(r)}%,
        as a percentage to 3 decimal places.</p>`,
      answer: i * 100, dp: 3, unit: '% per month',
      scheme: [
        { text: `Uses ${f(r)}<sup>1/12</sup> (k = 1/12)`, cause: 'rate' },
        { text: `Correct rate: ${pctTxt(i, 3)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = ${i.toFixed(6)}, which is <b>${pctTxt(i, 3)} per month</b>.</p>`,
    }],
  };
}

function q9CompareAccounts(rng) {
  const h = rng.step(1.5, 3, 0.1);
  const effA = convertRate(h / 100, 2) * 100;
  // Account B's annual rate is at least 0.05 percentage points away from A's.
  const b = Number((Math.round(effA * 10) / 10 + rng.pick([-0.2, -0.1, 0.1, 0.2])).toFixed(1));
  const better = b > effA ? 'Account B' : 'Account A';
  const cmp = b > effA ? `${short(b)}% is above ${effA.toFixed(2)}%` : `${effA.toFixed(2)}% is above ${short(b)}%`;
  return {
    topic: T3,
    parts: [{
      kind: 'choice',
      prompt: `<p>Account A pays ${short(h)}% per half-year. Account B pays ${short(b)}% a year.
        Which account gives the better return?</p>`,
      options: ['Account A', 'Account B'],
      answer: better,
      scheme: [
        { text: `Converts A with ${f(h)}<sup>2</sup> − 1 = ${effA.toFixed(2)}% a year`, cause: 'rate' },
        { text: `Compares ${effA.toFixed(2)}% with ${short(b)}% on the same time basis`, cause: 'formula' },
        { text: `Concludes ${better} is better, as ${cmp}`, cause: 'interpret', auto: true },
      ],
      solution: `<p>Account A: ${f(h)}<sup>2</sup> − 1 = ${(effA / 100).toFixed(5)}, which is ${effA.toFixed(2)}% a year.
        Account B is ${short(b)}% a year. <b>${better}</b> is better.</p>`,
    }],
  };
}

function q10CombinedRates(rng) {
  const P = rng.step(2000, 8000, 500);
  const r = [rng.step(1.5, 4.5, 0.1), rng.step(1.5, 4.5, 0.1), rng.step(1.5, 4.5, 0.1)];
  const F = r.reduce((acc, x) => acc * (1 + x / 100), 1);
  const A = P * F;
  const eq = F ** (1 / 3) - 1;
  const factors = r.map(f).join(' × ');
  return {
    topic: T4,
    context: `<p>${money(P, 0)} is invested for 3 years. The interest rate is ${short(r[0])}% in year 1,
      ${short(r[1])}% in year 2 and ${short(r[2])}% in year 3, all compound.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Find the value of the investment after 3 years, to the nearest penny.</p>',
        answer: A, dp: 2, unit: '£',
        scheme: [
          { text: `Uses ${P} × ${factors}`, cause: 'formula' },
          { text: `Correct value: ${money(A)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>A = ${P} × ${factors} = ${A.toFixed(4)}, which is <b>${money(A)}</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Find the overall percentage increase over the 3 years, to 2 decimal places.</p>',
        answer: (F - 1) * 100, dp: 2, unit: '%',
        scheme: [
          { text: `Total factor ${factors} = ${F.toFixed(5)}`, cause: 'formula' },
          { text: `Correct increase: ${pctTxt(F - 1, 2)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>Total factor = ${F.toFixed(6)}. Increase = <b>${pctTxt(F - 1, 2)}</b>.
          Do not add ${short(r[0])} + ${short(r[1])} + ${short(r[2])} = ${short(r[0] + r[1] + r[2])}%.</p>`,
      },
      {
        label: '(c)',
        prompt: '<p>Find the constant annual rate that would give the same final value, as a percentage to 2 decimal places.</p>',
        answer: eq * 100, dp: 2, unit: '% a year',
        scheme: [
          { text: `Uses ${F.toFixed(6)}<sup>1/3</sup> (a cube root of the total factor)`, cause: 'formula' },
          { text: `Correct rate: ${pctTxt(eq, 2)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>i = ${F.toFixed(6)}<sup>1/3</sup> − 1 = ${eq.toFixed(6)}, which is <b>${pctTxt(eq, 2)} a year</b>.</p>`,
      },
    ],
  };
}

function q11MixedPeriods(rng) {
  const P = rng.step(2000, 8000, 500);
  const h = rng.step(1, 2.5, 0.1);
  const m = rng.step(0.2, 0.7, 0.05);
  const A = P * (1 + h / 100) ** 2 * (1 + m / 100) ** 12;
  return {
    topic: T4,
    parts: [{
      prompt: `<p>${money(P, 0)} is invested for 2 years. In the first year interest is ${short(h)}% per half-year.
        In the second year interest is ${short(m)}% per month. Find the value after 2 years, to the nearest penny.</p>`,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Uses ${f(h)}<sup>2</sup> for year 1 (2 half-years)`, cause: 'periods' },
        { text: `Uses ${f(m)}<sup>12</sup> for year 2 (12 months)`, cause: 'periods' },
        { text: `Multiplies ${P} × ${f(h)}<sup>2</sup> × ${f(m)}<sup>12</sup>`, cause: 'formula' },
        { text: `Correct value: ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>A = ${P} × ${f(h)}<sup>2</sup> × ${f(m)}<sup>12</sup> = ${A.toFixed(4)}, which is <b>${money(A)}</b>.</p>`,
    }],
  };
}

function q12ReachTarget(rng) {
  const P = rng.pick([1000, 1500, 2000, 2500]);
  const r = rng.step(2.5, 6, 0.1);
  const n = rng.int(5, 12);
  const A = compound(P, r / 100, n);
  let target = Math.round(A / 100) * 100;
  if (Math.abs(A - target) < 10) target += rng.pick([100, -100]);
  const yes = A >= target;
  const answer = yes ? 'Yes' : 'No';
  return {
    topic: T1,
    parts: [{
      kind: 'choice',
      prompt: `<p>${money(P, 0)} is invested at ${short(r)}% a year, compound interest.
        Will it be worth at least ${money(target, 0)} after ${n} years?</p>`,
      options: ['Yes', 'No'],
      answer,
      scheme: [
        { text: `Uses ${P} × ${f(r)}<sup>${n}</sup>`, cause: 'formula' },
        { text: `Finds the value as ${money(A)}`, cause: 'answer' },
        { text: `Concludes ${answer}, as ${money(A)} is ${yes ? 'at least' : 'less than'} ${money(target, 0)}`, cause: 'interpret', auto: true },
      ],
      solution: `<p>A = ${P} × ${f(r)}<sup>${n}</sup> = ${A.toFixed(4)}, which is ${money(A)}.
        This is ${yes ? 'above' : 'below'} ${money(target, 0)}, so the answer is <b>${answer}</b>.</p>`,
    }],
  };
}

export default {
  id: 'compound-interest',
  version: 1,
  title: 'Compound interest',
  area: 'Finance',
  section: '15.1 to 15.4',
  summary: 'Compounding, time frequencies, converting and combining rates. 12 questions, 37 marks.',
  intro: `<p>Calculator allowed. Keep the full value in your calculator and round only at the end,
    to the decimal places asked for. Rates are per period, as stated in each question.</p>`,
  formulas: `
    <p>Compounding (15.1, 15.2): value after n periods at rate i per period.</p>
    <code>A = P × (1 + i)^n</code>
    <p>Count periods in the same units as the rate: 3 years at a monthly rate is n = 36.
      Depreciation uses a negative rate: a fall of 12% a year means 1 − 0.12 = 0.88.</p>
    <p>Converting rates (15.3):</p>
    <code>i_new = (1 + i_old)^k − 1</code>
    <p>k = new period length ÷ old period length. Year to month k = 1/12, month to year k = 12.</p>
    <p>Combining rates (15.4): multiply the growth factors.</p>
    <code>total factor = (1 + i₁) × (1 + i₂) × (1 + i₃)</code>
    <p>Overall % change = (total factor − 1) × 100. Equivalent constant rate over t periods = (total factor)^(1/t) − 1.</p>
    <p>Check this against the data booklet and your book.</p>`,
  causes: {
    rate: 'Converting or choosing the rate',
    periods: 'Counting the periods',
  },
  generators: [
    q1ValueAfterYears, q2InterestEarned, q3Depreciation, q4Monthly, q5Quarterly, q6LoanMonthly,
    q7MonthlyToAnnual, q8AnnualToMonthly, q9CompareAccounts, q10CombinedRates, q11MixedPeriods, q12ReachTarget,
  ],
};
