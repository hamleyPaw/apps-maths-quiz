# Higher Apps of Maths Quizzes

Self-marking revision quizzes for Scottish Higher Applications of Mathematics.
Plain HTML, CSS and JavaScript: no build step and nothing to install to run it.

## What it does

- Each quiz makes a **new set of numbers** every time ("New set").
- The student must **type their working** for every part before answers can be checked.
- After checking, the student compares their working with the **model solution** and ticks the working marks they earned. Answer marks are ticked automatically.
- Answers are marked with sensible rounding tolerance, with a "close: check your rounding" message for near misses.
- Questions can be **skipped** and returned to from the question map or results page. Skipped questions are left out of the score.
- **Progress is saved in the browser** (localStorage), so closing the tab doesn't lose an attempt. Best scores show on the home page.

## Run it on your computer

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly from disk won't work, because browsers block JavaScript modules from `file://`.)

## Tests

```sh
npm test
```

Uses Node's built-in test runner (Node 20 or later); no packages needed. The tests build 200 random sets of every quiz and check each answer marks correctly when rounded as the question asks.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository (public, for free Pages).
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs the tests and, if they pass, publishes the site at
   `https://<your-username>.github.io/<repository-name>/`.

## Folder layout

```
index.html                 page shell
css/style.css              all styling (light and dark)
js/main.js                 router (#/ and #/quiz/<id>) and home page
js/ui/quiz-runner.js       the quiz screen
js/engine/                 seeded random numbers, marking, storage, formatting
js/quizzes/index.js        list of all quizzes
js/quizzes/<area>/*.js     one file per quiz
tests/                     node:test tests
```

## Adding a quiz

1. Copy a quiz file in `js/quizzes/finance/` (for example `compound-interest.js`) and change `id`, `title`, `section`, `summary`.
2. Write one generator function per question. Each takes `rng` and returns a question with one or more parts. Each part has a `prompt`, an exact `answer` (or `kind: 'choice'` with `options`), `dp` and `unit`, a `solution`, and a mark `scheme`: one item per mark. Items with `auto: true` are ticked by the app when the answer is right; the others are working marks the student ticks after reading the model solution. For a repayment schedule grid, build the part with `buildSchedule()` from `js/engine/schedule.js` (see `repayment-schedules.js`): it marks typed working and results in every cell, with follow-through. For a tree-diagram outcome table (Outcome | Working | Probability, one row per path), use `buildOutcomes()` from `js/engine/outcomes.js` (see `statistics/tree-diagrams.js`); `treeSvg()` in `statistics/tree-svg.js` draws a two-stage tree with boxed unknowns. Each item has a `cause` (rate, periods, formula, interpret, answer) for the "where marks were lost" list. The full format is described at the top of `js/engine/question-set.js`.
3. Use `rng.int`, `rng.step`, `rng.pick` for random values, and the shared formulas in `js/quizzes/finance/finance-math.js`.
4. Import it in `js/quizzes/index.js` and add it to `QUIZZES`.
5. Run `npm test`.

If you change a quiz so that saved attempts no longer fit, bump its `version`; saved attempts for the old version start fresh.

## Notes

- Answer boxes accept simple fractions such as `9/25`. Parts with `probability: true` read `30.8%` as 0.308.
- Finance questions follow the textbook method: annual rates are converted to the payment period with `(1 + r)^(1/n) − 1`.
- Questions are written for practice and are not SQA material.
