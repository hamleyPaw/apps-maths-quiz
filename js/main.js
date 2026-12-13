// Entry point: a tiny hash router (#/ and #/quiz/<id>) plus the home page.
import { AREAS, QUIZZES, findQuiz } from './quizzes/index.js';
import { load, attemptKey, bestScore } from './engine/storage.js';
import { escapeHtml } from './engine/format.js';
import { renderQuiz } from './ui/quiz-runner.js';

const app = document.getElementById('app');

function route() {
  const hash = location.hash || '#/';
  const match = hash.match(/^#\/quiz\/([\w-]+)/);
  if (match) {
    const quiz = findQuiz(match[1]);
    if (quiz) {
      renderQuiz(app, quiz);
      document.title = `${quiz.title} · Higher Apps of Maths`;
      return;
    }
    renderHome('That quiz could not be found.');
    return;
  }
  renderHome();
}

function renderHome(message) {
  document.title = 'Higher Apps of Maths Quizzes';
  app.classList.remove('wide');
  const sections = AREAS.map((area) => {
    const quizzes = QUIZZES.filter((q) => q.area === area);
    const cards = quizzes.length
      ? quizzes.map(quizCard).join('')
      : '<p class="muted">Coming soon.</p>';
    return `<section class="area">
        <h2>${escapeHtml(area)}</h2>
        <div class="cards">${cards}</div>
      </section>`;
  }).join('');

  app.innerHTML = `
    ${message ? `<p class="notice">${escapeHtml(message)}</p>` : ''}
    <p class="intro">Pick a quiz. Each set has new numbers. Type your working before checking an answer.</p>
    ${sections}`;
}

function quizCard(quiz) {
  const attempt = load(attemptKey(quiz.id));
  const best = bestScore(quiz.id);
  const status = [];
  if (attempt && !attempt.finished) {
    const done = (attempt.answers || []).filter((a) => a?.checked).length;
    status.push(`<span class="pill pill-progress">In progress · ${done}/${quiz.questionCount ?? quiz.generators.length} done</span>`);
  }
  if (best) {
    status.push(`<span class="pill">Best ${best.score}/${best.outOf} (${Math.round(best.pct * 100)}%)</span>`);
  }
  return `<a class="card" href="#/quiz/${encodeURIComponent(quiz.id)}">
      <span class="card-section">${escapeHtml(quiz.section || '')}</span>
      <span class="card-title">${escapeHtml(quiz.title)}</span>
      <span class="card-summary">${escapeHtml(quiz.summary || '')}</span>
      ${status.length ? `<span class="card-status">${status.join(' ')}</span>` : ''}
    </a>`;
}

window.addEventListener('hashchange', () => {
  route();
  window.scrollTo(0, 0);
});
route();
