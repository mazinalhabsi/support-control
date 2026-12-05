# Talaqa (طلاقة) — review and development

Academic review of the Talaqa English platform (A1–C2, for Arabic speakers) and the first phase of its redevelopment.

## Read first

| Document | Contents |
|---|---|
| [`docs/01-evaluation.md`](docs/01-evaluation.md) | Evidence-based evaluation of the current platform and its placement test (Arabic) |
| [`docs/02-roadmap.md`](docs/02-roadmap.md) | Development plan towards an accreditable platform (Arabic) |
| [`docs/03-placement-test-spec.md`](docs/03-placement-test-spec.md) | Placement test v2 specification and calibration plan (Arabic) |
| [`docs/simulation-results.txt`](docs/simulation-results.txt) | Monte Carlo comparison of the legacy and new placement tests |

## Layout

```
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
```

## Commands (Node 18+)

```sh
node tools/validate-bank.js
node tools/test-engine.js
node tools/simulate.js 3000
node tools/audit-course.js
```

Open `placement/index.html` in a browser to take the test. Item difficulties are provisional expert estimates until the pilot calibration described in the spec is done; results are for choosing a starting point, not for certification.
