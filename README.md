# Higher Apps of Maths Quizzes

Self-marking revision quizzes for Scottish Higher Applications of Mathematics.
Plain HTML, CSS and JavaScript: no build step and nothing to install to run it.

## What it does

- Each quiz makes a **new set of numbers** every time ("New set").
- The student must **type their working** before an answer can be checked.
- Answers are marked with sensible rounding tolerance; a **worked solution** appears after checking.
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

1. Copy `js/quizzes/finance/rate-conversion.js` to a new file and change the `id`, `title`, `section`, `summary`.
2. Write one generator function per question type. Each takes `rng` and returns:
   ```js
   {
     prompt: '<p>Question text (HTML)</p>',
     parts: [{ label: '(a)', answer: 123.456, dp: 2, unit: '£', marks: 2 }],
     solution: '<p>Worked solution (HTML)</p>',
   }
   ```
   `answer` is the exact value. Marking accepts anything within half a unit of the last decimal place asked for (`dp`), or within `tol` if given.
   Use `rng.int`, `rng.step`, `rng.pick` for random values so a set can be rebuilt from its seed.
3. Import it in `js/quizzes/index.js` and add it to `QUIZZES`.
4. Run `npm test`.

If you change a quiz's questions in a way that breaks saved attempts, add or bump `version: 2` on the quiz; saved attempts for the old version are then started fresh.

## Notes

- Finance questions follow the textbook method: annual rates are converted to the payment period with `(1 + r)^(1/n) − 1`.
- Questions are written for practice and are not SQA material.
