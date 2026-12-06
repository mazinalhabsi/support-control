# Talaqa (طلاقة) — review and development

Academic review of the Talaqa English platform (A1–C2, for Arabic speakers) and its redevelopment.

**Talaqa v2** (`site/`) is a complete rebuild of the learner app: from the alphabet (Pre-A1 Foundations) to C2, with
mastery gating, adaptive placement and level-exit tests on one IRT scale, spaced review, graded reading, a writing
checker, an AI conversation partner and a pronunciation lab. Open `site/index.html` through any static server.

**Single file:** `dist/talaqa.html` is the whole app in one HTML file (about 0.9 MB) for easy upload to any host,
or to open straight from disk. It is generated: edit `site/`, then run `node tools/build-single.mjs`.

## Read first

| Document | Contents |
|---|---|
| [`docs/01-evaluation.md`](docs/01-evaluation.md) | Evidence-based evaluation of the current platform and its placement test (Arabic) |
| [`docs/02-roadmap.md`](docs/02-roadmap.md) | Development plan towards an accreditable platform (Arabic) |
| [`docs/03-placement-test-spec.md`](docs/03-placement-test-spec.md) | Placement test v2 specification and calibration plan (Arabic) |
| [`docs/simulation-results.txt`](docs/simulation-results.txt) | Monte Carlo comparison of the legacy and new placement tests |

## Layout

```
site/                 Talaqa v2 learner app (static ES modules, no build step, Arabic RTL)
  index.html          app shell: rail nav, mobile tabs, dialog
  css/app.css         design system (tokens, components, level colours)
  js/main.js          hash router with lazy views (#today, #course, #lesson-<id>, #exit-B1 …)
  js/store.js         progress state (localStorage, synced to the user's private store inside Claude)
  js/srs.js           FSRS-4.5 scheduler for vocabulary and mistakes
  js/exercise.js      exercise runner: 8 types, requeue of misses, first-try scoring
  js/writing-check.js rule-based checker for typical Arabic-speaker errors (Arabic explanations)
  js/tutor.js         AI feedback for writing and conversation (validated JSON, Claude only)
  js/caps.js          speech, dictation and AI capabilities with browser fallbacks
  js/views/           one module per screen
  content/            new content: Foundations, 12 gap lessons, 8 readings, CEFR can-do statements
  data/, lib/         copies of legacy/*.json and placement/{engine,bank}.js (tools/build-site.js)
placement/            Adaptive placement test v2 (static, no build step)
  index.html          UI (Arabic, RTL, Talaqa design tokens)
  app.js              screens, speech playback, results
  engine.js           3PL IRT / EAP adaptive engine
  bank.js             193-item bank: grammar, vocabulary, reading, listening
  curriculum.js       generated lesson index used for recommendations
legacy/
  talaqa-v1.html      platform as delivered (compiled bundle, no source)
  course.json         curriculum extracted from the bundle
tools/
  validate-bank.js    lint the item bank
  test-engine.js      engine unit checks
  simulate.js         legacy vs adaptive test simulation (--lenient for sensitivity run)
  extract-course.js   re-extract legacy/course.json from the bundle
  audit-course.js     content statistics quoted in the evaluation
  build-curriculum.js regenerate placement/curriculum.js
  build-site.js       copy shared data and the test engine into site/
  validate-content.mjs schema check of every lesson, exercise, reading and can-do statement in site/
  build-single.mjs    join site/ into dist/talaqa.html (CSS, scripts, modules and data inlined)
dist/
  talaqa.html         generated single-file build of site/
```

## Commands (Node 18+)

```sh
node tools/validate-bank.js
node tools/test-engine.js
node tools/simulate.js 3000
node tools/audit-course.js
node tools/build-site.js
node tools/validate-content.mjs   # 80 lessons, 831 exercises, 16 readings, 48 can-do statements
node tools/build-single.mjs       # writes dist/talaqa.html
```

Open `placement/index.html` in a browser to take the standalone test (v2 includes the same test at `#test-placement`). Item difficulties are provisional expert estimates until the pilot calibration described in the spec is done; results are for choosing a starting point, not for certification.

## What v2 is not (yet)

- Not a certificate. The language passport collects evidence; it does not certify a level.
- Placement and exit tests use provisional item difficulties until the pilot calibration is done.
- Only 38 of the 621 inherited exercises explain their answers (the 210 new ones: 108). Roadmap target: all.
- B2–C2 have 9 / 6 / 6 lessons; the course map says so on each of those levels.
- The AI tutor, Claude voices and cloud sync work only when the app runs inside Claude; elsewhere it falls back to
  the browser's voice and local storage.
