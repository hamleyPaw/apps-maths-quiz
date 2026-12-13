// 18.1 Loan repayments and interest periods. Ported from the "Loan Interest
// Periods Quiz" artifact: same question types and mark schemes (41 marks), with
// new numbers for every set.
import { money, short } from '../../engine/format.js';
import { convertRate, payment, presentValue, toPence, roundUpToPenny, finalPayment } from './finance-math.js';

const f = (pct) => short(1 + pct / 100, 6);
const pctTxt = (x, dp) => `${(x * 100).toFixed(dp)}%`;
const TOPIC = '18.1 Loans and interest periods';

function q1QuarterToMonth(rng) {
  const q = rng.step(0.8, 2, 0.1);
  const i = convertRate(q / 100, 1 / 3);
  return {
    topic: TOPIC,
    parts: [{
      prompt: `<p>A savings account pays ${short(q)}% per quarter. Find the equivalent monthly rate,
        as a percentage to 3 decimal places.</p>`,
      answer: i * 100, dp: 3, unit: '% per month',
      scheme: [
        { text: `Converts using (${f(q)})<sup>1/3</sup>`, cause: 'rate' },
        { text: 'Subtracts 1 to leave the rate', cause: 'rate' },
        { text: `Correct rate: ${pctTxt(i, 3)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>i = ${f(q)}<sup>1/3</sup> − 1 = ${i.toFixed(6)}, which is <b>${pctTxt(i, 3)} per month</b>.</p>`,
    }],
  };
}

function q2CheaperBank(rng) {
  let a;
  let m;
  let effB;
  for (let tries = 0; tries < 20; tries++) {
    a = rng.step(3.5, 7, 0.1);
    const exact = convertRate(a / 100, 1 / 12) * 100;
    m = Number((Math.round(exact * 100) / 100 + rng.pick([-0.02, -0.01, 0.01, 0.02])).toFixed(2));
    effB = convertRate(m / 100, 12) * 100;
    if (Math.abs(effB - a) >= 0.05) break;
  }
  const cheaper = effB < a ? 'Bank B' : 'Bank A';
  return {
    topic: TOPIC,
    parts: [{
      kind: 'choice',
      prompt: `<p>Bank A has an effective annual rate of ${short(a)}%. Bank B charges ${short(m)}% per month.
        Which bank is cheaper for a borrower?</p>`,
      options: ['Bank A', 'Bank B'],
      answer: cheaper,
      scheme: [
        { text: `Converts using ${f(m)}<sup>12</sup> − 1`, cause: 'rate' },
        { text: `Finds ${effB.toFixed(2)}% for Bank B`, cause: 'rate' },
        { text: `Concludes ${cheaper} is cheaper, comparing ${effB.toFixed(2)}% with ${short(a)}%`, cause: 'interpret', auto: true },
      ],
      solution: `<p>Bank B as an effective annual rate: ${f(m)}<sup>12</sup> − 1 = ${(effB / 100).toFixed(5)}, which is
        ${effB.toFixed(2)}%. That is ${effB < a ? 'below' : 'above'} ${short(a)}%, so <b>${cheaper}</b> is cheaper.</p>`,
    }],
  };
}

function q3PaymentAndInterest(rng) {
  const P = rng.step(5000, 12000, 500);
  const r = rng.step(3, 7, 0.1);
  const years = rng.int(2, 5);
  const n = years * 12;
  const i = convertRate(r / 100, 1 / 12);
  const A = payment(P, i, n);
  const L = toPence(A);
  const total = toPence(L * n);
  const interest = toPence(total - P);
  return {
    topic: TOPIC,
    context: `<p>A loan of ${money(P, 0)} has an effective annual rate of ${short(r)}%.
      It is repaid by equal monthly payments over ${years} years.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Calculate the monthly payment.</p>',
        answer: A, dp: 2, unit: '£',
        scheme: [
          { text: `Monthly rate ${f(r)}<sup>1/12</sup> − 1 = ${pctTxt(i, 4)}`, cause: 'rate' },
          { text: `n = ${years} × 12 = ${n} payments`, cause: 'periods' },
          { text: `Payment ${money(A)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = ${i.toFixed(6)} and n = ${n}.
          A = ${P} × i ÷ (1 − (1 + i)<sup>−${n}</sup>) = <b>${money(A)}</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Calculate the total interest paid, using the rounded payment.</p>',
        answer: interest, dp: 2, unit: '£',
        scheme: [{ text: `Total interest ${money(interest)}`, cause: 'answer', auto: true }],
        solution: `<p>${L.toFixed(2)} × ${n} = ${money(total)}. Interest = ${money(total)} − ${money(P)} = <b>${money(interest)}</b>.</p>`,
      },
    ],
  };
}

function q4MonthlyOrQuarterly(rng) {
  const P = rng.step(8000, 20000, 1000);
  const r = rng.step(3, 7, 0.1);
  const years = rng.int(3, 5);
  const im = convertRate(r / 100, 1 / 12);
  const iq = convertRate(r / 100, 1 / 4);
  const nm = years * 12;
  const nq = years * 4;
  const Am = payment(P, im, nm);
  const Aq = payment(P, iq, nq);
  const Tm = toPence(toPence(Am) * nm);
  const Tq = toPence(toPence(Aq) * nq);
  const diff = toPence(Math.abs(Tq - Tm));
  const more = Tq > Tm ? 'quarterly' : 'monthly';
  return {
    topic: TOPIC,
    context: `<p>Rowan borrows ${money(P, 0)} at an effective annual rate of ${short(r)}% for ${years} years.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Calculate the payment if Rowan repays monthly.</p>',
        answer: Am, dp: 2, unit: '£',
        scheme: [
          { text: `Monthly rate ${f(r)}<sup>1/12</sup> − 1 = ${pctTxt(im, 4)}`, cause: 'rate' },
          { text: `n = ${years} × 12 = ${nm}`, cause: 'periods' },
          { text: `Payment ${money(Am)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = ${im.toFixed(6)} and n = ${nm}, so A = <b>${money(Am)}</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Calculate the payment if Rowan repays quarterly.</p>',
        answer: Aq, dp: 2, unit: '£',
        scheme: [
          { text: `Quarterly rate ${f(r)}<sup>1/4</sup> − 1 = ${pctTxt(iq, 4)}`, cause: 'rate' },
          { text: `n = ${years} × 4 = ${nq}`, cause: 'periods' },
          { text: `Payment ${money(Aq)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>i = ${f(r)}<sup>1/4</sup> − 1 = ${iq.toFixed(6)} and n = ${nq}, so A = <b>${money(Aq)}</b>.</p>`,
      },
      {
        label: '(c)',
        prompt: '<p>Which option costs more in total? Use the rounded payments and enter how much more it costs.</p>',
        answer: diff, dp: 2, unit: '£',
        scheme: [
          { text: `Totals ${money(Tm)} (monthly) and ${money(Tq)} (quarterly)`, cause: 'formula' },
          { text: `${more.charAt(0).toUpperCase() + more.slice(1)} costs ${money(diff)} more`, cause: 'answer', auto: true },
        ],
        solution: `<p>Monthly: ${toPence(Am).toFixed(2)} × ${nm} = ${money(Tm)}. Quarterly: ${toPence(Aq).toFixed(2)} × ${nq} = ${money(Tq)}.
          The <b>${more}</b> option costs <b>${money(diff)}</b> more.</p>`,
      },
    ],
  };
}

function q5Weekly(rng) {
  const P = rng.step(1000, 4000, 100);
  const r = rng.step(4, 9, 0.1);
  const n = rng.pick([52, 104, 156]);
  const i = convertRate(r / 100, 1 / 52);
  const A = payment(P, i, n);
  return {
    topic: TOPIC,
    parts: [{
      prompt: `<p>A loan of ${money(P, 0)} has an effective annual rate of ${short(r)}%. It is repaid by equal
        weekly payments over ${n} weeks (${n / 52} year${n === 52 ? '' : 's'}, 52 weeks a year). Calculate the weekly payment.</p>`,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Weekly rate ${f(r)}<sup>1/52</sup> − 1 = ${pctTxt(i, 4)}`, cause: 'rate' },
        { text: `n = ${n}`, cause: 'periods' },
        { text: 'Substitutes correctly into the formula', cause: 'formula' },
        { text: `Payment ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>i = ${f(r)}<sup>1/52</sup> − 1 = ${i.toFixed(6)} and n = ${n}, so A = <b>${money(A)}</b>.</p>`,
    }],
  };
}

function q6HalfYearly(rng) {
  const P = rng.step(4000, 12000, 500);
  const h = rng.step(1.5, 3.5, 0.1);
  const n = rng.pick([6, 8, 10]);
  const A = payment(P, h / 100, n);
  const eff = convertRate(h / 100, 2);
  return {
    topic: TOPIC,
    context: `<p>A loan of ${money(P, 0)} is charged interest at ${short(h)}% per half-year.
      It is repaid by ${n} equal half-yearly payments.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Calculate the half-yearly payment.</p>',
        answer: A, dp: 2, unit: '£',
        scheme: [
          { text: `Uses i = ${short(h / 100, 5)} with no conversion`, cause: 'rate' },
          { text: `n = ${n}`, cause: 'periods' },
          { text: `Payment ${money(A)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>The rate is already per half-year, so i = ${short(h / 100, 5)} and n = ${n}.
          A = ${P} × ${short(h / 100, 5)} ÷ (1 − ${f(h)}<sup>−${n}</sup>) = <b>${money(A)}</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Find the equivalent effective annual rate, as a percentage to 2 decimal places.</p>',
        answer: eff * 100, dp: 2, unit: '%',
        scheme: [{ text: `Effective annual rate ${pctTxt(eff, 2)}`, cause: 'answer', auto: true }],
        solution: `<p>${f(h)}<sup>2</sup> − 1 = ${eff.toFixed(6)}, which is <b>${pctTxt(eff, 2)}</b>.</p>`,
      },
    ],
  };
}

function q7RoundedUpAndFinal(rng) {
  const P = rng.step(4000, 9000, 500);
  const r = rng.step(2.5, 6, 0.1);
  const n = rng.pick([24, 30, 36]);
  const i = convertRate(r / 100, 1 / 12);
  const A = payment(P, i, n);
  const L = roundUpToPenny(A);
  const last = finalPayment(P, i, n, L);
  return {
    topic: TOPIC,
    context: `<p>A loan of ${money(P, 0)} has an effective annual rate of ${short(r)}%. It is repaid over ${n} months.
      The level monthly payment is rounded up to the next penny. The final payment is adjusted so the loan is cleared exactly.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Calculate the level monthly payment.</p>',
        answer: L, dp: 2, unit: '£',
        scheme: [
          { text: `Monthly rate ${f(r)}<sup>1/12</sup> − 1 = ${pctTxt(i, 4)}`, cause: 'rate' },
          { text: `Unrounded payment £${A.toFixed(4)}…`, cause: 'formula' },
          { text: `Rounded up to ${money(L)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = ${i.toFixed(6)} and n = ${n}. A = £${A.toFixed(4)}…,
          which rounds up to <b>${money(L)}</b>.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Calculate the final payment.</p>',
        // 1p tolerance: rounding interest to the penny each month, or not, can differ by a penny.
        answer: last, dp: 2, unit: '£', tol: 0.01,
        scheme: [
          { text: `Balance after ${n - 1} payments, plus one month of interest`, cause: 'formula' },
          { text: `Final payment ${money(last)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>Apply a month of interest and a ${money(L)} payment ${n - 1} times, then add one more month
          of interest to the balance. The final payment is <b>${money(last)}</b>.</p>`,
      },
    ],
  };
}

function q8LargestLoan(rng) {
  const A = rng.step(150, 450, 10);
  const r = rng.step(3, 7, 0.1);
  const years = rng.int(2, 5);
  const n = years * 12;
  const i = convertRate(r / 100, 1 / 12);
  const P = presentValue(A, i, n);
  return {
    topic: TOPIC,
    parts: [{
      prompt: `<p>Priya can afford ${money(A, 0)} a month for ${years} years. The effective annual rate is ${short(r)}%.
        What is the largest loan she can take?</p>`,
      answer: P, dp: 2, unit: '£',
      scheme: [
        { text: `Monthly rate ${f(r)}<sup>1/12</sup> − 1 = ${pctTxt(i, 4)}`, cause: 'rate' },
        { text: `n = ${n}`, cause: 'periods' },
        { text: 'Rearranged formula P = A × (1 − (1 + i)<sup>−n</sup>) ÷ i', cause: 'formula' },
        { text: `Loan ${money(P)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = ${i.toFixed(6)} and n = ${n}.
        P = ${A} × (1 − (1 + i)<sup>−${n}</sup>) ÷ i = <b>${money(P)}</b>.</p>`,
    }],
  };
}

function q9DivideByTwelve(rng) {
  // Annual rates whose twelfth is a short decimal.
  const r = rng.pick([3, 3.6, 4.2, 4.5, 4.8, 5.4, 6, 6.6, 7.2, 7.5]);
  const wrong = r / 12;
  const effWrong = convertRate(wrong / 100, 12);
  const right = convertRate(r / 100, 1 / 12);
  return {
    topic: TOPIC,
    context: `<p>A student converts an effective annual rate of ${short(r)}% to a monthly rate by dividing by 12,
      giving ${short(wrong, 4)}% per month.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: `<p>Find the effective annual rate that ${short(wrong, 4)}% per month produces, as a percentage to 2 decimal places.</p>`,
        answer: effWrong * 100, dp: 2, unit: '%',
        scheme: [
          { text: `Uses ${short(1 + wrong / 100, 6)}<sup>12</sup> − 1`, cause: 'formula' },
          { text: `${pctTxt(effWrong, 2)}, which is above ${short(r)}%, so dividing by 12 is wrong`, cause: 'interpret', auto: true },
        ],
        solution: `<p>${short(1 + wrong / 100, 6)}<sup>12</sup> − 1 = ${effWrong.toFixed(6)}, which is <b>${pctTxt(effWrong, 2)}</b>.
          That is more than ${short(r)}%, so dividing by 12 overstates the rate.</p>`,
      },
      {
        label: '(b)',
        prompt: '<p>Write the correct monthly rate as a percentage to 4 decimal places.</p>',
        answer: right * 100, dp: 4, unit: '% per month',
        scheme: [{ text: `${f(r)}<sup>1/12</sup> − 1 = ${pctTxt(right, 4)}`, cause: 'answer', auto: true }],
        solution: `<p>i = ${f(r)}<sup>1/12</sup> − 1 = <b>${pctTxt(right, 4)} per month</b>.</p>`,
      },
    ],
  };
}

function q10Annual(rng) {
  const P = rng.step(3000, 10000, 500);
  const r = rng.step(2, 6, 0.1);
  const n = rng.int(3, 8);
  const A = payment(P, r / 100, n);
  return {
    topic: TOPIC,
    parts: [{
      prompt: `<p>A loan of ${money(P, 0)} has an effective annual rate of ${short(r)}%. It is repaid by equal
        annual payments over ${n} years. Calculate the annual payment.</p>`,
      answer: A, dp: 2, unit: '£',
      scheme: [
        { text: `Uses i = ${short(r / 100, 5)} with no conversion`, cause: 'rate' },
        { text: `n = ${n}`, cause: 'periods' },
        { text: `Payment ${money(A)}`, cause: 'answer', auto: true },
      ],
      solution: `<p>Payments are annual, so i = ${short(r / 100, 5)} and n = ${n}.
        A = ${P} × ${short(r / 100, 5)} ÷ (1 − ${f(r)}<sup>−${n}</sup>) = <b>${money(A)}</b>.</p>`,
    }],
  };
}

export default {
  id: 'loan-interest-periods',
  version: 1,
  title: 'Loan repayments and interest periods',
  area: 'Finance',
  section: '18.1',
  summary: 'Period rates, level payments, total interest, largest loan. 10 questions, 41 marks.',
  intro: `<p>Calculator allowed. Give money to the nearest penny. Use the full period rate in your calculator
    and round only at the end.</p>`,
  formulas: `
    <p>Rate for one period from an effective annual rate r, with m periods a year:</p>
    <code>i = (1 + r)^(1/m) − 1</code>
    <p>Level payment A for a loan P over n payments:</p>
    <code>A = P × i ÷ (1 − (1 + i)^(−n))</code>
    <p><b>Worked example.</b> £12,000 at 4.5% effective annual, repaid monthly over 5 years.</p>
    <code>i = 1.045^(1/12) − 1 = 0.003675</code>
    <code>n = 5 × 12 = 60</code>
    <code>A = 12000 × i ÷ (1 − (1 + i)^(−60)) = £223.22</code>
    <p>Keep the full value of i in the calculator and round only the payment. Check this layout against the data booklet.</p>`,
  causes: {
    rate: 'Converting the rate',
    periods: 'Counting the payments',
  },
  generators: [
    q1QuarterToMonth, q2CheaperBank, q3PaymentAndInterest, q4MonthlyOrQuarterly, q5Weekly,
    q6HalfYearly, q7RoundedUpAndFinal, q8LargestLoan, q9DivideByTwelve, q10Annual,
  ],
};
