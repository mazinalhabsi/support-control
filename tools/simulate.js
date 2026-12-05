#!/usr/bin/env node
/*
 * Monte Carlo comparison: legacy placement test (v1) vs adaptive test (v2).
 *
 * Simulated learners have a true ability θ spread evenly over A1–C2.
 * To avoid flattering v2, TRUE item parameters differ from the provisional
 * ones the engine uses (b ± N(0, 0.4), a in 0.7–1.4, c in 0.10–0.25), and the
 * self-assessment that seeds v2 is noisy (± 1 logit).
 *
 * Legacy v1 rules are copied from the shipped bundle: 5 items per level,
 * 3 options, pass = 3/5, climb until the first failed level, place at that level.
 *
 * Usage: node tools/simulate.js [N=4000] [seed=7]
 */
"use strict";
const path = require("path");
const E = require(path.join(__dirname, "../placement/engine.js"));
const bank = require(path.join(__dirname, "../placement/bank.js"));

const N = +(process.argv.find((a, i) => i >= 2 && /^\d+$/.test(a)) || 4000);
// Sensitivity: --lenient defines "true level" with the legacy test's own 60 % mastery
// criterion (cuts at level centre + 0.24) instead of v2's ≈ 76 % (centre + 0.5).
const LENIENT = process.argv.includes("--lenient");
const TRUE_CUTS = LENIENT ? E.LEVELS.slice(0, 5).map(l => E.CENTRE[l] + 0.24) : E.CUTS;
const trueLevel = th => { let i = 0; while (i < TRUE_CUTS.length && th >= TRUE_CUTS[i]) i++; return E.LEVELS[i]; };
const rng = E.mulberry32(7);
const gauss = () => { let u = 0, v = 0; while (!u) u = rng(); v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const L = E.LEVELS;
const idx = l => L.indexOf(l);

// ---- true (unknown to the engine) item parameters ----
const truth = {};
for (const u of E.prepare(bank)) for (const it of u.items) {
  truth[it.id] = { b: it.b + 0.4 * gauss(), a: 0.7 + 0.7 * rng(), c: 0.10 + 0.15 * rng() };
}
const pTrue = (theta, p) => p.c + (1 - p.c) / (1 + Math.exp(-1.7 * p.a * (theta - p.b)));

// ---- legacy v1 ----
const v1Items = L.flatMap(l => Array.from({ length: 5 }, () => ({ lvl: l, b: E.CENTRE[l] + 0.4 * gauss(), a: 0.7 + 0.7 * rng() })));
function runV1(theta, guessRate) {
  let lastPassed = -1, n = 0;
  for (let li = 0; li < L.length; li++) {
    let correct = 0;
    for (const it of v1Items.filter(x => x.lvl === L[li])) {
      n++;
      const c = guessRate / 3; // 3 options; guessRate = share of unknown items guessed
      if (rng() < pTrue(theta, { ...it, c })) correct++;
    }
    if (correct >= 3) lastPassed = li; else break;
  }
  return { level: L[Math.min(lastPassed + 1, L.length - 1)], n };
}

// ---- adaptive v2 ----
function runV2(theta, listening = true) {
  const noisy = theta + gauss();
  const self = E.SELF.reduce((a, s) => Math.abs(s.theta - noisy) < Math.abs(a.theta - noisy) ? s : a);
  const s = new E.Session(bank, { priorMean: self.theta, listening, seed: Math.floor(rng() * 2 ** 32) });
  let u;
  while ((u = s.next())) for (const it of u.items) {
    const ok = rng() < pTrue(theta, truth[it.id]);
    // map correctness back to a shown choice index
    const shownKey = it.order.indexOf(0);
    const choice = ok ? shownKey : (shownKey + 1) % 4;
    s.answer(it, choice, 8000);
  }
  const r = s.result();
  return { level: r.level, n: r.n, conf: r.confidence };
}

function evaluate(name, fn) {
  let exact = 0, adj = 0, over = 0, under = 0, items = 0, over2 = 0;
  const byBand = Object.fromEntries(L.map(l => [l, { n: 0, exact: 0 }]));
  for (let i = 0; i < N; i++) {
    const theta = -3.25 + 7 * (i + rng()) / N; // even spread A1..C2
    const trueLvl = trueLevel(theta);
    const r = fn(theta);
    const d = idx(r.level) - idx(trueLvl);
    if (d === 0) exact++;
    if (Math.abs(d) <= 1) adj++;
    if (d > 0) over++;
    if (d > 1) over2++;
    if (d < 0) under++;
    items += r.n;
    byBand[trueLvl].n++;
    if (d === 0) byBand[trueLvl].exact++;
  }
  const pct = x => (100 * x / N).toFixed(1).padStart(5) + "%";
  console.log(
    name.padEnd(40), pct(exact), pct(adj), pct(over), pct(over2), pct(under), (items / N).toFixed(1).padStart(6),
    "   " + L.map(l => `${l} ${(100 * byBand[l].exact / Math.max(1, byBand[l].n)).toFixed(0)}%`).join(" ")
  );
}

console.log(`Simulated learners: ${N} (true θ spread evenly over A1–C2); mastery criterion: ${LENIENT ? "lenient 60 % (legacy's own)" : "≈ 76 % (v2)"}\n`);
console.log("test".padEnd(40), " exact", " ±1lvl", "  over", " over2", " under", " items", "   exact by true level");
evaluate("v1 legacy, learners always guess", th => runV1(th, 1));
evaluate("v1 legacy, learners guess half the time", th => runV1(th, 0.5));
evaluate("v1 legacy, honest 'I don't know'", th => runV1(th, 0));
evaluate("v2 adaptive (all four skills)", th => runV2(th, true));
evaluate("v2 adaptive (no listening support)", th => runV2(th, false));
console.log("\nexact = placed in the true level; ±1lvl = within one level; over = placed too high;");
console.log("over2 = placed two or more levels too high; items = mean number of questions.");
console.log("Caveat: a simulation shows measurement precision under stated assumptions, not validity.");
console.log("Validity needs real learners (pilot + external benchmark), see docs/03-placement-test-spec.md.");
