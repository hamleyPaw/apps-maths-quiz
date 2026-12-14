// The quiz screen: one question at a time. Each part needs typed working before
// it can be checked; after checking, the student compares their working with
// the model solution and ticks the working marks they earned. Skip, question
// map, results with marks lost by cause. State is saved after every change.
import { buildQuestionSet } from '../engine/question-set.js';
import {
  checkPart, workingIsShown, scoreAttempt, questionScore, initialTicks,
  lostByCause, partMarks, DEFAULT_CAUSES, MIN_WORKING_LENGTH, isGrid,
} from '../engine/marking.js';
import { load, save, remove, attemptKey, historyKey, addToHistory } from '../engine/storage.js';
import { newSeed } from '../engine/rng.js';
import { escapeHtml, money } from '../engine/format.js';
import { gridHtml, scheduleSolutionHtml } from './schedule-grid.js';
import { outcomeGridHtml, outcomeSolutionHtml } from './outcome-grid.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const blankAnswer = (q) => ({
  work: q.parts.map(() => ''),
  inputs: q.parts.map((p) => (isGrid(p) ? {} : '')),
  checked: false,
  skipped: false,
  results: [],
  ticks: [],
});

function startAttempt(quiz) {
  return {
    id: Date.now(),
    quizVersion: quiz.version ?? 1,
    seed: newSeed(),
    current: 0,
    answers: [],
    finished: false,
  };
}

export function formatAnswer(part) {
  if (part.kind === 'choice') return escapeHtml(part.answer);
  const dp = part.dp ?? 2;
  if (part.unit === '£') return money(part.answer, dp);
  const unit = part.unit || '';
  const sep = unit === '' || unit.startsWith('%') ? '' : ' ';
  return `${part.answer.toFixed(dp)}${sep}${escapeHtml(unit)}`;
}

const FEEDBACK = {
  correct: (ans) => `Correct: <b>${ans}</b>.`,
  close: (ans) => `Close. The answer is <b>${ans}</b>. Check your rounding: keep the full value in the calculator and round only at the end.`,
  wrong: (ans) => `Not quite. The answer is <b>${ans}</b>.`,
  blank: (ans) => `No answer entered. The answer is <b>${ans}</b>.`,
};

export function renderQuiz(root, quiz) {
  let state = load(attemptKey(quiz.id));
  if (!state || state.quizVersion !== (quiz.version ?? 1)) state = startAttempt(quiz);
  let questions = buildQuestionSet(quiz, state.seed);
  let confirmingNewSet = false;
  let gridErrors = {}; // part index -> cell errors from the last Check attempt
  root.classList.toggle('wide', Boolean(quiz.wide));
  const causes = { ...DEFAULT_CAUSES, ...(quiz.causes || {}) };

  const persist = () => save(attemptKey(quiz.id), state);
  const answerFor = (i) => (state.answers[i] ||= blankAnswer(questions[i]));

  function newSet() {
    remove(attemptKey(quiz.id));
    state = startAttempt(quiz);
    questions = buildQuestionSet(quiz, state.seed);
    confirmingNewSet = false;
    persist();
    draw();
    window.scrollTo(0, 0);
  }

  function goTo(i) {
    state.current = Math.max(0, Math.min(questions.length - 1, i));
    gridErrors = {};
    state.finished = false;
    confirmingNewSet = false;
    persist();
    draw();
    window.scrollTo(0, 0);
  }

  // Next question that is neither checked nor skipped, searching forward then wrapping.
  function nextOpen(from) {
    for (let k = 1; k <= questions.length; k++) {
      const i = (from + k) % questions.length;
      const a = state.answers[i];
      if (!a?.checked && !a?.skipped) return i;
    }
    return -1;
  }

  function recordHistory() {
    const s = scoreAttempt(questions, state.answers);
    addToHistory(quiz.id, {
      id: state.id,
      date: new Date().toISOString(),
      score: s.score,
      outOf: s.outOf,
      skipped: s.skipped + s.unanswered,
    });
  }

  function finish() {
    state.finished = true;
    recordHistory();
    persist();
    draw();
    window.scrollTo(0, 0);
  }

  function questionState(i) {
    const a = state.answers[i];
    if (!a) return 'open';
    if (a.checked) {
      const got = questionScore(questions[i], a);
      if (got === questions[i].marks) return 'correct';
      return got > 0 ? 'partial' : 'wrong';
    }
    return a.skipped ? 'skipped' : 'open';
  }

  function mapHtml() {
    return `<nav class="qmap" aria-label="Questions">${questions
      .map((q, i) => {
        const st = questionState(i);
        const current = i === state.current && !state.finished;
        return `<button type="button" class="qdot qdot-${st}${current ? ' qdot-current' : ''}"
          data-goto="${i}" aria-label="Question ${i + 1}, ${st}"
          ${current ? 'aria-current="step"' : ''}>${i + 1}</button>`;
      })
      .join('')}</nav>`;
  }

  function headHtml(suffix = '') {
    return `<div class="quiz-head">
        <a href="#/" class="back">← All quizzes</a>
        <h1>${escapeHtml(quiz.title)}${suffix}</h1>
        ${quiz.intro ? `<div class="quiz-intro muted">${quiz.intro}</div>` : ''}
        ${quiz.formulas ? `<details class="formulas"><summary>Formulas</summary>${quiz.formulas}</details>` : ''}
      </div>`;
  }

  function newSetButton() {
    return `<button type="button" class="btn btn-ghost" data-action="new-set">
      ${confirmingNewSet ? 'Sure? This clears this set' : 'New set (new numbers)'}</button>`;
  }

  function draw() {
    if (state.finished) drawResults();
    else drawQuestion();
  }

  function answerInputHtml(p, j, a, locked) {
    if (p.kind === 'choice') {
      return `<div class="choices" role="radiogroup" aria-label="Answer ${escapeHtml(p.label || '')}">
        ${p.options.map((o, k) => `<label class="choice">
            <input type="radio" name="choice-${j}" id="ans-${j}-${k}" data-choice="${j}" value="${escapeHtml(o)}"
              ${a.inputs[j] === o ? 'checked' : ''} ${locked ? 'disabled' : ''}> ${escapeHtml(o)}</label>`).join('')}
      </div>`;
    }
    const before = p.unit === '£' ? '<span class="unit">£</span>' : '';
    const after = p.unit && p.unit !== '£' ? `<span class="unit">${escapeHtml(p.unit)}</span>` : '';
    return `<div class="answer-row">
        ${before}<input id="ans-${j}" data-part="${j}" type="text" inputmode="decimal" autocomplete="off"
          aria-label="Your answer" value="${escapeHtml(a.inputs[j])}" ${locked ? 'disabled' : ''}>${after}
      </div>`;
  }

  function partHtml(q, p, j, a) {
    const locked = a.checked;
    const r = a.results[j];
    const multi = q.parts.length > 1;
    const marks = partMarks(p);
    let h = `<section class="part ${r ? 'part-' + r.status : ''}">`;
    if (multi || p.label) h += `<div class="part-label">${escapeHtml(p.label || '')} · ${plural(marks, 'mark')}</div>`;
    if (p.prompt) h += `<div class="part-prompt">${p.prompt}</div>`;
    if (isGrid(p)) {
      const outcomes = p.kind === 'outcomes';
      h += (outcomes ? outcomeGridHtml : gridHtml)(p, j, a.inputs[j], r, gridErrors[j], locked);
      if (r) {
        const got = (a.ticks[j] || []).filter(Boolean).length;
        h += `<div class="part-score">Grid: ${got} of ${plural(marks, 'mark')}</div>
          <details class="solution" open><summary><b>Model solution</b></summary>${(outcomes ? outcomeSolutionHtml : scheduleSolutionHtml)(p)}</details>`;
      }
      return h + '</section>';
    }
    h += `<label for="work-${j}" class="working-label">${escapeHtml(p.workingLabel || 'Working')} <span class="muted">(required)</span></label>
      <textarea id="work-${j}" data-work="${j}" rows="3" spellcheck="false"
        placeholder="${escapeHtml(p.workingPlaceholder || 'Type the calculation you would key into your calculator')}"
        ${locked ? 'disabled' : ''}>${escapeHtml(a.work[j])}</textarea>`;
    h += answerInputHtml(p, j, a, locked);

    if (r) {
      const cls = r.status === 'correct' ? 'good' : r.status === 'close' ? 'warn' : 'bad';
      const ticks = a.ticks[j] || [];
      h += `<div class="fb fb-${cls}" role="status">${FEEDBACK[r.status](formatAnswer(p))}</div>
        <div class="solution"><b>Model solution</b>${p.solution}</div>
        <p class="hint">Compare your working with the solution, then tick the marks you earned.</p>
        <ul class="scheme">${p.scheme.map((item, k) => {
          const id = `tick-${j}-${k}`;
          return item.auto
            ? `<li><input type="checkbox" id="${id}" disabled ${ticks[k] ? 'checked' : ''}>
                <label for="${id}">${item.text} <span class="auto">marked automatically</span></label></li>`
            : `<li><input type="checkbox" id="${id}" data-tick="${j}" data-item="${k}" ${ticks[k] ? 'checked' : ''}>
                <label for="${id}">${item.text}</label></li>`;
        }).join('')}</ul>
        <div class="part-score">${ticks.filter(Boolean).length} of ${plural(marks, 'mark')}</div>`;
    }
    return h + '</section>';
  }

  function drawQuestion() {
    const i = state.current;
    const q = questions[i];
    const a = answerFor(i);
    const last = i === questions.length - 1;

    root.innerHTML = `
      ${headHtml()}
      ${mapHtml()}
      <article class="question">
        <h2>Question ${i + 1} of ${questions.length}
          <span class="muted">· ${plural(q.marks, 'mark')}</span>
          ${a.skipped && !a.checked ? '<span class="pill pill-skip">Skipped</span>' : ''}</h2>
        ${q.topic ? `<div class="topic">${escapeHtml(q.topic)}</div>` : ''}
        ${q.context ? `<div class="context">${q.context}</div>` : ''}
        ${q.parts.map((p, j) => partHtml(q, p, j, a)).join('')}

        <p class="gate muted" id="gate" aria-live="polite"></p>
        ${a.checked ? `<div class="result-line">Question score: ${questionScore(q, a)} / ${q.marks}</div>` : ''}

        <div class="actions">
          <button type="button" class="btn" data-action="prev" ${i === 0 ? 'disabled' : ''}>← Previous</button>
          ${!a.checked ? '<button type="button" class="btn btn-ghost" data-action="skip">Skip</button>' : ''}
          ${!a.checked ? '<button type="button" class="btn btn-primary" data-action="check" id="check">Check answers</button>' : ''}
          ${!last ? `<button type="button" class="btn ${a.checked ? 'btn-primary' : ''}" data-action="next">Next →</button>` : ''}
          ${last ? '<button type="button" class="btn btn-primary" data-action="finish">Finish</button>' : ''}
        </div>
        ${!a.checked ? '<p class="hint">Working is required for every part. An answer box can be left empty if you cannot get an answer.</p>' : ''}
      </article>
      <div class="quiz-foot">
        ${!last ? '<button type="button" class="btn btn-ghost" data-action="finish">Finish and see score</button>' : ''}
        ${newSetButton()}
      </div>`;

    updateGate();
  }

  function updateGate() {
    const btn = root.querySelector('#check');
    const gate = root.querySelector('#gate');
    if (!btn || !gate) return;
    const q = questions[state.current];
    const a = answerFor(state.current);
    const missing = q.parts.findIndex((p, j) => !isGrid(p) && !workingIsShown(a.work[j]));
    btn.disabled = missing >= 0;
    if (missing < 0) gate.textContent = '';
    else {
      const which = q.parts.length > 1 ? ` for ${q.parts[missing].label || 'each part'}` : '';
      gate.textContent = `Type your working${which} first (at least ${MIN_WORKING_LENGTH} characters, including numbers).`;
    }
  }

  function check() {
    const i = state.current;
    const q = questions[i];
    const a = answerFor(i);
    if (q.parts.some((p, j) => !isGrid(p) && !workingIsShown(a.work[j]))) return updateGate();
    const results = q.parts.map((p, j) => checkPart(p, a.inputs[j]));
    const badGrid = q.parts.findIndex((p, j) => isGrid(p) && results[j].status === 'invalid');
    if (badGrid >= 0) {
      gridErrors = {};
      q.parts.forEach((p, j) => { if (isGrid(p) && results[j].errors) gridErrors[j] = results[j].errors; });
      const y = window.scrollY;
      draw();
      window.scrollTo(0, y);
      const [cellId, e] = Object.entries(gridErrors[badGrid])[0];
      root.querySelector(`#g${badGrid}-${cellId}-${e.work ? 'work' : 'res'}`)?.focus();
      root.querySelector('#gate').textContent = q.parts[badGrid].kind === 'outcomes'
        ? 'Every row needs a multiplication in the Working box (such as 0.7*0.35) and a probability in the '
          + 'Probability box (a decimal such as 0.245, or a fraction such as 9/25). Boxes marked in red are empty, '
          + 'have just a number where a calculation is needed, or could not be read.'
        : 'Every cell needs a calculation the page can read in the Working box '
          + '(such as 5000*(1.04^(1/12)-1) or 220-16.37) and a number in the Result box. Boxes marked in red are empty, '
          + 'have just a number where a calculation is needed, or could not be read.';
      return;
    }
    gridErrors = {};
    const bad = results.findIndex((r) => r.status === 'invalid');
    if (bad >= 0) {
      root.querySelector('#gate').textContent =
        `Answer ${q.parts[bad].label || ''} is not a number. Use digits only, for example 1234.56`;
      root.querySelector(`#ans-${bad}`)?.focus();
      return;
    }
    a.results = results;
    a.ticks = q.parts.map((p, j) => initialTicks(p, results[j]));
    a.checked = true;
    a.skipped = false;
    persist();
    draw();
  }

  function drawResults() {
    const s = scoreAttempt(questions, state.answers);
    const pct = s.outOf ? Math.round((s.score / s.outOf) * 100) : 0;
    const left = s.skipped + s.unanswered;
    const firstOpen = questions.findIndex((_, i) => !state.answers[i]?.checked);

    const rows = questions.map((q, i) => {
      const a = state.answers[i];
      const st = questionState(i);
      const marks = a?.checked ? `${questionScore(q, a)} / ${q.marks}` : st === 'skipped' ? 'Skipped' : 'Not answered';
      return `<tr><td><button type="button" class="link" data-goto="${i}">${i + 1}</button></td>
        <td>${escapeHtml(q.topic || '')}</td><td class="n qstate-${st}">${marks}</td></tr>`;
    }).join('');

    const lost = Object.entries(lostByCause(questions, state.answers)).sort((x, y) => y[1] - x[1]);
    const lostHtml = lost.length
      ? lost.map(([c, n]) => `<div class="cause"><span>${escapeHtml(causes[c] || c)}</span><span>${plural(n, 'mark')}</span></div>`).join('')
        + '<p class="hint">Practise the cause at the top of this list first.</p>'
      : '<p>No marks lost.</p>';

    const history = (load(historyKey(quiz.id)) || []).filter((h) => h.id !== state.id).slice(-8).reverse();
    const historyHtml = history.length
      ? `<h3>Earlier attempts on this device</h3>${history.map((h) =>
          `<div class="cause"><span>${new Date(h.date).toLocaleDateString('en-GB')}</span><span>${h.score} / ${h.outOf}</span></div>`).join('')}`
      : '';

    root.innerHTML = `
      ${headHtml(': results')}
      ${mapHtml()}
      <section class="results">
        <p class="big-score">${s.score} / ${s.outOf} <span class="muted">${s.outOf ? `(${pct}%)` : ''}</span></p>
        <p class="muted">${left ? `${plural(left, 'question')} skipped or not answered, left out of the score.` : 'Every question answered.'}</p>
        <h3>By question</h3>
        <div class="table-wrap"><table class="t"><thead><tr><th>Q</th><th>Topic</th><th class="n">Marks</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
        <h3>Where marks were lost</h3>
        ${lostHtml}
        ${historyHtml}
        <div class="actions">
          ${firstOpen >= 0 ? `<button type="button" class="btn btn-primary" data-goto="${firstOpen}">Answer the remaining questions</button>` : ''}
          ${newSetButton()}
          <a class="btn" href="#/">All quizzes</a>
        </div>
        <p class="fine">Questions and mark allocations are written for revision and are not SQA material.</p>
      </section>`;
  }

  // One set of listeners on the root, re-used across redraws.
  root.onclick = (e) => {
    const goto = e.target.closest('[data-goto]');
    if (goto) return goTo(Number(goto.dataset.goto));
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const i = state.current;
    switch (btn.dataset.action) {
      case 'prev':
        return goTo(i - 1);
      case 'next':
        return goTo(i + 1);
      case 'skip': {
        answerFor(i).skipped = true;
        persist();
        const n = nextOpen(i);
        return n >= 0 ? goTo(n) : finish();
      }
      case 'check':
        return check();
      case 'finish':
        return finish();
      case 'new-set':
        if (confirmingNewSet) return newSet();
        confirmingNewSet = true;
        btn.textContent = 'Sure? This clears this set';
        return;
    }
  };

  root.oninput = (e) => {
    const t = e.target;
    const a = answerFor(state.current);
    if (t.dataset.sched != null) {
      const cells = (a.inputs[Number(t.dataset.sched)] ||= {});
      (cells[t.dataset.cell] ||= { work: '', res: '' })[t.dataset.f] = t.value;
      persist();
      return;
    }
    if (t.dataset.work != null) a.work[Number(t.dataset.work)] = t.value;
    else if (t.dataset.part != null) a.inputs[Number(t.dataset.part)] = t.value;
    else return;
    persist();
    updateGate();
  };

  root.onchange = (e) => {
    const t = e.target;
    const a = answerFor(state.current);
    if (t.dataset.choice != null) {
      a.inputs[Number(t.dataset.choice)] = t.value;
      persist();
    } else if (t.dataset.tick != null) {
      const j = Number(t.dataset.tick);
      a.ticks[j][Number(t.dataset.item)] = t.checked;
      persist();
      const y = window.scrollY;
      draw();
      window.scrollTo(0, y);
      root.querySelector(`#${t.id}`)?.focus();
    }
  };

  root.onkeydown = (e) => {
    // In a grid, Enter moves to the next box.
    if (e.key === 'Enter' && e.target.dataset?.sched != null) {
      e.preventDefault();
      const boxes = [...root.querySelectorAll('input[data-sched]:not(:disabled)')];
      const next = boxes[boxes.indexOf(e.target) + 1];
      if (next) next.focus();
      return;
    }
    if (e.key === 'Enter' && e.target.dataset?.part != null) {
      e.preventDefault();
      const btn = root.querySelector('#check');
      if (btn && !btn.disabled) check();
    }
  };

  persist();
  draw();
}
