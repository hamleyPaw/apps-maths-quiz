// 7.1 Tree diagrams (independent events). Written for the app in the style of
// the Zeta Press book's Exercise 7.1A: read a tree with boxed unknowns, fill in
// the outcome table (Outcome | Working | Probability), then combine outcomes,
// use complements, work backwards and find expected frequencies.
import { short } from '../../engine/format.js';
import { buildOutcomes, clean } from '../../engine/outcomes.js';
import { treeSvg } from './tree-svg.js';

const f = (x) => short(x, 6);
// An answer for a model solution: exact if it fits in 4 decimal places, otherwise rounded.
const ans = (x) => (dpOf(x) <= 4 ? f(x) : `${x.toFixed(4)} to 4 decimal places`);

// Number of decimal places needed to write x exactly (up to 6).
function dpOf(x) {
  for (let d = 0; d <= 6; d++) {
    if (Math.abs(Math.round(x * 10 ** d) - x * 10 ** d) < 1e-6) return d;
  }
  return 6;
}

const gridPart = (stages, extra = {}) => ({
  label: '(a)',
  prompt: `<p>Complete the outcome table. Work out any boxed values on the tree first, then multiply along
    the branches for each outcome.</p>`,
  ...buildOutcomes({ stages, ...extra }),
});

// A probability answer worth 2 marks: method (ticked by the student) and answer (automatic).
function probPart(label, prompt, answer, method, solution) {
  const dp = Math.max(dpOf(answer), 2);
  const exact = dp <= 4;
  return {
    label,
    prompt: `${prompt}<p class="muted">Give your answer as ${exact ? 'an exact decimal' : 'a decimal to 4 decimal places'}.</p>`,
    answer: clean(answer),
    dp: exact ? dp : 4,
    probability: true,
    scheme: [
      { text: method, cause: 'combine' },
      { text: `Correct answer: ${exact ? f(answer) : answer.toFixed(4)}`, cause: 'answer', auto: true },
    ],
    solution,
  };
}

// Expected frequency = number of trials × probability. Accepts the exact value or the nearest whole number.
function expectedPart(label, prompt, n, p, unit, what) {
  const e = clean(n * p);
  return {
    label,
    prompt,
    answer: e,
    dp: dpOf(e) === 0 ? 0 : 1,
    tol: 0.5, // the exact value or the nearest whole number
    unit,
    scheme: [
      { text: `Uses ${n} × ${f(p)}`, cause: 'expected' },
      { text: `Correct answer: ${f(e)}${Number.isInteger(e) ? '' : ` (about ${Math.round(e)})`}`, cause: 'answer', auto: true },
    ],
    solution: `<p>Expected number = number of trials × probability = ${n} × ${f(p)} = <b>${f(e)}</b>${
      Number.isInteger(e) ? '' : `, so about ${Math.round(e)}`} ${what}.</p>`,
  };
}

// 1. Two groups of people (Exercise 7.1A Q1 style).
function hairAndEyes(rng) {
  const n1 = rng.pick([10, 20]);
  const brown = rng.int(Math.round(n1 * 0.3), Math.round(n1 * 0.8));
  const n2 = rng.pick([10, 20]);
  const blue = rng.int(Math.round(n2 * 0.1), Math.round(n2 * 0.4));
  const p = clean(brown / n1);
  const q = clean(blue / n2);
  const np = clean(1 - p);
  const nq = clean(1 - q);
  const neither = clean(np * nq);
  const atLeast = clean(1 - neither);
  const same = clean(p * q + np * nq);
  return {
    topic: '7.1 Reading a tree diagram',
    context: `<p>There are two groups of people. In the first group of ${n1}, ${brown} have brown hair.
      In the second group of ${n2}, ${blue} have blue eyes. One person is chosen at random from each group.</p>
      ${treeSvg({
        headers: ['Brown hair', 'Blue eyes'],
        first: [['Y', f(p)], ['N', 'A']],
        second: [['Y', f(q)], ['N', 'B']],
      })}
      <p class="muted">Y means yes, N means no.</p>`,
    parts: [
      gridPart([
        [{ code: 'Y', name: 'brown hair', p }, { code: 'N', name: 'not brown', p: np }],
        [{ code: 'Y', name: 'blue eyes', p: q }, { code: 'N', name: 'not blue', p: nq }],
      ]),
      probPart('(b)',
        '<p>Find the probability that the first person has brown hair <b>or</b> the second person has blue eyes (or both).</p>',
        atLeast,
        'Adds YY + YN + NY, or uses 1 − P(NN)',
        `<p>Every outcome except NN counts. Quickest: 1 − P(NN) = 1 − ${f(np)} × ${f(nq)} = 1 − ${f(neither)} = <b>${f(atLeast)}</b>.</p>
         <p>Or add the rows: ${f(p * q)} + ${f(p * nq)} + ${f(np * q)} = ${f(atLeast)}.</p>`),
      probPart('(c)',
        '<p>Find the probability that both answers are the same (YY or NN).</p>',
        same,
        'Adds P(YY) + P(NN)',
        `<p>P(YY) + P(NN) = ${f(p * q)} + ${f(neither)} = <b>${f(same)}</b>.</p>`),
    ],
  };
}

// 2. Drawing with replacement (Exercise 7.1A Q2 style).
function marbles(rng) {
  const total = rng.pick([10, 20, 25, 50]);
  const red = rng.int(Math.round(total * 0.2), Math.round(total * 0.7));
  const green = total - red;
  const pr = clean(red / total);
  const pg = clean(green / total);
  const diff = clean(2 * pr * pg);
  const n = rng.pick([100, 200, 250, 400, 500, 750, 1000]);
  return {
    topic: '7.1 Drawing twice with replacement',
    context: `<p>A bag contains ${red} red marbles and ${green} green marbles. A marble is drawn and then
      replaced, then another marble is drawn.</p>
      ${treeSvg({ headers: ['Draw 1', 'Draw 2'], first: [['R', 'A'], ['G', 'B']], second: [['R', 'C'], ['G', 'D']] })}`,
    parts: [
      gridPart([
        [{ code: 'R', name: 'red', p: pr }, { code: 'G', name: 'green', p: pg }],
        [{ code: 'R', name: 'red', p: pr }, { code: 'G', name: 'green', p: pg }],
      ]),
      probPart('(b)',
        '<p>Find the probability that the two marbles are different colours.</p>',
        diff,
        'Adds P(RG) + P(GR)',
        `<p>Different colours is RG or GR: ${f(pr * pg)} + ${f(pg * pr)} = <b>${f(diff)}</b>.</p>
         <p>Because the marble is replaced, A = C = ${red}/${total} = ${f(pr)} and B = D = ${green}/${total} = ${f(pg)}.</p>`),
      expectedPart('(c)',
        `<p>The experiment is repeated ${n} times. How many times would you expect to draw red both times?</p>`,
        n, clean(pr * pr), 'times', 'times'),
    ],
  };
}

// 3. A two-round game (Exercise 7.1A Q3 style).
function game(rng) {
  const w1 = rng.int(15, 45) / 100;
  const w2 = rng.int(5, 30) / 100;
  const l1 = clean(1 - w1);
  const l2 = clean(1 - w2);
  const one = clean(w1 * l2 + l1 * w2);
  const n = rng.pick([200, 250, 300, 400, 500, 1000]);
  return {
    topic: '7.1 Winning both rounds',
    context: `<p>A game has two rounds. You must win both rounds to receive a prize. The chance of winning the
      first round is ${Math.round(w1 * 100)}% and the chance of winning the second round is ${Math.round(w2 * 100)}%.</p>
      ${treeSvg({ headers: ['Round 1', 'Round 2'], first: [['W', 'A'], ['L', 'B']], second: [['W', 'C'], ['L', 'D']] })}`,
    parts: [
      gridPart([
        [{ code: 'W', name: 'win', p: w1 }, { code: 'L', name: 'lose', p: l1 }],
        [{ code: 'W', name: 'win', p: w2 }, { code: 'L', name: 'lose', p: l2 }],
      ]),
      probPart('(b)',
        '<p>Find the probability of winning <b>exactly one</b> round.</p>',
        one,
        'Adds P(WL) + P(LW)',
        `<p>Exactly one win is WL or LW: ${f(w1 * l2)} + ${f(l1 * w2)} = <b>${f(one)}</b>.</p>`),
      expectedPart('(c)',
        `<p>If ${n} people played this game, how many would you expect to receive a prize?</p>`,
        n, clean(w1 * w2), 'people', 'people'),
    ],
  };
}

// 4. Two tests (the book's worked example).
function twoTests(rng) {
  const name = rng.pick(['Carl', 'Aisha', 'Ross', 'Megan', 'Jamie', 'Eilidh']);
  const p1 = clean(rng.int(10, 18) * 0.05);
  const p2 = clean(rng.int(4, 12) * 0.05);
  const f1 = clean(1 - p1);
  const f2 = clean(1 - p2);
  const ff = clean(f1 * f2);
  const atLeast = clean(1 - ff);
  const n = rng.pick([40, 60, 80, 120, 200]);
  return {
    topic: '7.1 At least one',
    context: `<p>${name} has to take two tests. ${Math.round(p1 * 100)}% of people pass the first test and
      ${Math.round(p2 * 100)}% pass the second. The tests are independent.</p>
      <p class="muted">Sketch the tree yourself: P for pass, F for fail.</p>`,
    parts: [
      gridPart([
        [{ code: 'P', name: 'pass 1', p: p1 }, { code: 'F', name: 'fail 1', p: f1 }],
        [{ code: 'P', name: 'pass 2', p: p2 }, { code: 'F', name: 'fail 2', p: f2 }],
      ]),
      probPart('(b)',
        `<p>Find the probability that ${name} passes <b>at least one</b> of the tests.</p>`,
        atLeast,
        'Adds PP + PF + FP, or uses 1 − P(FF)',
        `<p>At least one pass is every outcome except FF.</p>
         <p>PP + PF + FP = ${f(p1 * p2)} + ${f(p1 * f2)} + ${f(f1 * p2)} = <b>${f(atLeast)}</b></p>
         <p>Or 1 − P(FF) = 1 − ${f(ff)} = ${f(atLeast)}.</p>`),
      expectedPart('(c)',
        `<p>${n} people sit both tests. How many would you expect to fail both?</p>`,
        n, ff, 'people', 'people'),
    ],
  };
}

// 5. Working backwards from P(both).
function bothOnTime(rng) {
  const bus = rng.pick([0.4, 0.5, 0.6, 0.75, 0.8, 0.9]);
  const train = clean(rng.int(10, 19) * 0.05);
  const both = clean(bus * train);
  const late = clean(1 - both);
  const days = rng.pick([20, 40, 50, 100, 200]);
  return {
    topic: '7.1 Working backwards',
    context: `<p>Ruth takes a bus and then a train to work. The probability that the bus is on time is ${f(bus)}.
      The probability that <b>both</b> are on time is ${f(both)}. The bus and train are independent.</p>`,
    parts: [
      {
        label: '(a)',
        prompt: '<p>Find the probability that the train is on time.</p>',
        answer: train,
        dp: 2,
        probability: true,
        scheme: [
          { text: `Uses P(bus) × P(train) = ${f(both)}, so divides ${f(both)} ÷ ${f(bus)}`, cause: 'multiply' },
          { text: `Correct answer: ${f(train)}`, cause: 'answer', auto: true },
        ],
        solution: `<p>P(both) = P(bus) × P(train), so ${f(bus)} × P(train) = ${f(both)}.</p>
          <p>P(train) = ${f(both)} ÷ ${f(bus)} = <b>${f(train)}</b>.</p>`,
      },
      probPart('(b)',
        '<p>Find the probability that the bus or the train (or both) is late.</p>',
        late,
        'Uses 1 − P(both on time)',
        `<p>"At least one late" is everything except "both on time": 1 − ${f(both)} = <b>${f(late)}</b>.</p>`),
      expectedPart('(c)',
        `<p>Over ${days} working days, on how many days would you expect both to be on time?</p>`,
        days, both, 'days', 'days'),
    ],
  };
}

// 6. Three independent events: penalties.
function penalties(rng) {
  const p = clean(rng.int(12, 18) * 0.05);
  const m = clean(1 - p);
  const all = p ** 3;
  const two = 3 * p * p * m;
  const atLeast = 1 - m ** 3;
  const stage = [{ code: 'S', name: 'scores', p }, { code: 'M', name: 'misses', p: m }];
  return {
    topic: '7.1 Three events',
    context: `<p>A striker scores each penalty with probability ${f(p)}, independently. She takes three penalties
      in a shoot-out practice. S means scores and M means misses.</p>
      <p class="muted">This tree has three stages, so there are 2 × 2 × 2 = 8 outcomes.</p>`,
    parts: [
      { ...gridPart([stage, stage, stage], { marksPerRow: 1 }),
        prompt: '<p>Complete the outcome table for all eight outcomes. Multiply three probabilities for each one.</p>' },
      probPart('(b)',
        '<p>Find the probability that she scores <b>exactly two</b> of the three penalties.</p>',
        two,
        'Adds SSM + SMS + MSS (or 3 × each)',
        `<p>Exactly two goals: SSM, SMS and MSS. Each has probability ${f(p)} × ${f(p)} × ${f(m)} = ${f(p * p * m)}.</p>
         <p>3 × ${f(p * p * m)} = <b>${ans(two)}</b>.</p>`),
      probPart('(c)',
        '<p>Find the probability that she scores <b>at least one</b> penalty.</p>',
        atLeast,
        'Uses 1 − P(MMM)',
        `<p>1 − P(MMM) = 1 − ${f(m)}<sup>3</sup> = 1 − ${f(m ** 3)} = <b>${ans(atLeast)}</b>.</p>
         <p>(Scoring all three: ${f(p)}<sup>3</sup> = ${f(all)}.)</p>`),
    ],
  };
}

export default {
  id: 'tree-diagrams',
  version: 1,
  title: 'Tree diagrams',
  area: 'Statistics',
  section: '7.1',
  summary: 'Independent events: outcome tables, "at least one", working backwards, expected frequency.',
  wide: true,
  intro: `<p>Calculator allowed. Lay out your working as in the book: for each outcome, type the multiplication
    along the branches and the probability in the outcome table. Then use the table for the other parts.
    Answers can be decimals or fractions (for example 0.36 or 9/25).</p>`,
  formulas: `
    <p>The branches from each point add up to 1, so a missing branch is 1 − the other one.</p>
    <code>P(A and B) = P(A) × P(B)</code>
    <p>Multiply along the branches for one outcome (independent events).</p>
    <code>P(either outcome) = P(outcome 1) + P(outcome 2)</code>
    <p>Add the rows of the outcome table that you want. All the rows add up to 1.</p>
    <code>P(at least one) = 1 − P(none)</code>
    <code>expected number = number of trials × probability</code>`,
  causes: {
    multiply: 'Multiplying along branches',
    combine: 'Adding outcomes and complements',
    expected: 'Expected frequency',
    answer: 'Final answer',
  },
  generators: [hairAndEyes, marbles, game, twoTests, bothOnTime, penalties],
};
