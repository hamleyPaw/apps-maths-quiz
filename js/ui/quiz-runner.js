// The quiz screen: one question at a time, required working, check, skip,
// question map, results. All state is saved after every change.
import { buildQuestionSet } from '../engine/question-set.js';
import { checkPart, workingIsShown, scoreAttempt, MIN_WORKING_LENGTH } from '../engine/marking.js';
import { load, save, remove, attemptKey, addToHistory } from '../engine/storage.js';
import { newSeed } from '../engine/rng.js';
import { escapeHtml } from '../engine/format.js';

const blankAnswer = (q) => ({
  working: '',
  inputs: q.parts.map(() => ''),
  checked: false,
  skipped: false,
  results: [],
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

export function renderQuiz(root, quiz) {
  let state = load(attemptKey(quiz.id));
  if (!state || state.quizVersion !== (quiz.version ?? 1)) state = startAttempt(quiz);
  let questions = buildQuestionSet(quiz, state.seed);
  let confirmingNewSet = false;

  const persist = () => save(attemptKey(quiz.id), state);
  const answerFor = (i) => (state.answers[i] ||= blankAnswer(questions[i]));

  function newSet() {
    remove(attemptKey(quiz.id));
    state = startAttempt(quiz);
    questions = buildQuestionSet(quiz, state.seed);
    confirmingNewSet = false;
    persist();
    draw();
  }

  function goTo(i) {
    state.current = Math.max(0, Math.min(questions.length - 1, i));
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

  function finish() {
    state.finished = true;
    const s = scoreAttempt(questions, state.answers);
    addToHistory(quiz.id, {
      id: state.id,
      date: new Date().toISOString(),
      score: s.score,
      outOf: s.outOf,
      skipped: s.skipped + s.unanswered,
    });
    persist();
    draw();
    window.scrollTo(0, 0);
  }

  function questionState(i) {
    const a = state.answers[i];
    if (!a) return 'open';
    if (a.checked) {
      const right = a.results.filter((r) => r.status === 'correct').length;
      if (right === a.results.length) return 'correct';
      return right > 0 ? 'partial' : 'wrong';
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

  function newSetButton() {
    return `<button type="button" class="btn btn-ghost" data-action="new-set">
      ${confirmingNewSet ? 'Sure? This clears this set' : 'New set'}</button>`;
  }

  function draw() {
    if (state.finished) drawResults();
    else drawQuestion();
  }

  function drawQuestion() {
    const i = state.current;
    const q = questions[i];
    const a = answerFor(i);
    const last = i === questions.length - 1;
    const locked = a.checked;

    const partsHtml = q.parts
      .map((p, j) => {
        const r = a.results[j];
        const mark = r ? (r.status === 'correct' ? '✓' : '✗') : '';
        const before = p.unit === '£' ? '<span class="unit">£</span>' : '';
        const after = p.unit && p.unit !== '£' ? `<span class="unit">${escapeHtml(p.unit)}</span>` : '';
        return `<div class="part ${r ? 'part-' + r.status : ''}">
          <label for="ans-${j}">${escapeHtml(p.label || 'Answer')}
            <span class="muted">(${p.marks} mark${p.marks === 1 ? '' : 's'})</span></label>
          <div class="answer-row">
            ${before}<input id="ans-${j}" data-part="${j}" type="text" inputmode="decimal"
              autocomplete="off" value="${escapeHtml(a.inputs[j])}" ${locked ? 'disabled' : ''}>${after}
            <span class="tick" aria-hidden="true">${mark}</span>
          </div>
          ${r && r.status === 'wrong' ? `<p class="feedback">Not quite. See the worked solution below.</p>` : ''}
        </div>`;
      })
      .join('');

    const got = a.checked
      ? a.results.reduce((s, r, j) => s + (r.status === 'correct' ? q.parts[j].marks : 0), 0)
      : null;

    root.innerHTML = `
      <div class="quiz-head">
        <a href="#/" class="back">← All quizzes</a>
        <h1>${escapeHtml(quiz.title)}</h1>
      </div>
      ${mapHtml()}
      <article class="question">
        <h2>Question ${i + 1} of ${questions.length}
          <span class="muted">· ${q.marks} mark${q.marks === 1 ? '' : 's'}</span>
          ${a.skipped && !a.checked ? '<span class="pill pill-skip">Skipped</span>' : ''}</h2>
        <div class="prompt">${q.prompt}</div>

        <label for="working" class="working-label">Your working <span class="muted">(required)</span></label>
        <textarea id="working" rows="5" placeholder="Type each step, e.g. 1.042^(1/12) − 1 = …"
          ${locked ? 'disabled' : ''}>${escapeHtml(a.working)}</textarea>

        <div class="parts">${partsHtml}</div>

        <p class="gate muted" id="gate"></p>

        ${a.checked ? `<div class="result-line">${got} / ${q.marks} marks</div>
          <details class="solution" open><summary>Worked solution</summary>${q.solution}</details>` : ''}

        <div class="actions">
          <button type="button" class="btn" data-action="prev" ${i === 0 ? 'disabled' : ''}>← Previous</button>
          ${!a.checked ? '<button type="button" class="btn btn-ghost" data-action="skip">Skip</button>' : ''}
          ${!a.checked ? '<button type="button" class="btn btn-primary" data-action="check" id="check">Check answer</button>' : ''}
          ${a.checked && !last ? '<button type="button" class="btn btn-primary" data-action="next">Next →</button>' : ''}
          ${!a.checked && !last ? '<button type="button" class="btn" data-action="next">Next →</button>' : ''}
          ${last ? '<button type="button" class="btn btn-primary" data-action="finish">Finish</button>' : ''}
        </div>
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
    const a = answerFor(state.current);
    const workingOk = workingIsShown(a.working);
    const allFilled = a.inputs.every((v) => String(v).trim() !== '');
    btn.disabled = !(workingOk && allFilled);
    if (!workingOk) gate.textContent = `Type your working first (at least ${MIN_WORKING_LENGTH} characters, including numbers).`;
    else if (!allFilled) gate.textContent = 'Fill in every answer box.';
    else gate.textContent = '';
  }

  function check() {
    const i = state.current;
    const q = questions[i];
    const a = answerFor(i);
    if (!workingIsShown(a.working)) return updateGate();
    const results = q.parts.map((p, j) => checkPart(p, a.inputs[j]));
    const bad = results.findIndex((r) => r.status === 'invalid');
    if (bad >= 0) {
      const gate = root.querySelector('#gate');
      gate.textContent = `Answer ${q.parts[bad].label || ''} is not a number. Use digits only, e.g. 1234.56`;
      root.querySelector(`#ans-${bad}`)?.focus();
      return;
    }
    a.results = results;
    a.checked = true;
    a.skipped = false;
    persist();
    draw();
  }

  function drawResults() {
    const s = scoreAttempt(questions, state.answers);
    const pct = s.outOf ? Math.round((s.score / s.outOf) * 100) : 0;
    const left = s.skipped + s.unanswered;
    // First question not yet checked (skipped or never answered), in order.
    const firstOpen = questions.findIndex((_, i) => !state.answers[i]?.checked);
    const rows = questions
      .map((q, i) => {
        const a = state.answers[i];
        const st = questionState(i);
        const marks = a?.checked
          ? `${a.results.reduce((t, r, j) => t + (r.status === 'correct' ? q.parts[j].marks : 0), 0)} / ${q.marks}`
          : st === 'skipped' ? 'Skipped' : 'Not answered';
        return `<li><button type="button" class="link" data-goto="${i}">Question ${i + 1}</button>
          <span class="qstate qstate-${st}">${marks}</span></li>`;
      })
      .join('');

    root.innerHTML = `
      <div class="quiz-head">
        <a href="#/" class="back">← All quizzes</a>
        <h1>${escapeHtml(quiz.title)}: results</h1>
      </div>
      ${mapHtml()}
      <section class="results">
        <p class="big-score">${s.score} / ${s.outOf} <span class="muted">${s.outOf ? `(${pct}%)` : ''}</span></p>
        <p class="muted">${left ? `${left} question${left === 1 ? '' : 's'} skipped or not answered, left out of the score.` : 'Every question answered.'}</p>
        <ol class="result-list">${rows}</ol>
        <div class="actions">
          ${firstOpen >= 0 ? `<button type="button" class="btn btn-primary" data-goto="${firstOpen}">Answer the remaining questions</button>` : ''}
          ${newSetButton()}
          <a class="btn" href="#/">All quizzes</a>
        </div>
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
        if (n >= 0) return goTo(n);
        return finish();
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
    const a = answerFor(state.current);
    if (e.target.id === 'working') a.working = e.target.value;
    else if (e.target.dataset.part != null) a.inputs[Number(e.target.dataset.part)] = e.target.value;
    else return;
    persist();
    updateGate();
  };

  root.onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.dataset?.part != null) {
      e.preventDefault();
      const btn = root.querySelector('#check');
      if (btn && !btn.disabled) check();
    }
  };

  persist();
  draw();
}
