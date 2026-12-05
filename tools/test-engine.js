#!/usr/bin/env node
/* Unit checks for placement/engine.js. Usage: node tools/test-engine.js */
"use strict";
const path = require("path");
const assert = require("assert");
const E = require(path.join(__dirname, "../placement/engine.js"));
const bank = require(path.join(__dirname, "../placement/bank.js"));

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log("ok -", name); };

t("levelOf maps cut scores to bands", () => {
  assert.strictEqual(E.levelOf(-3), "A1");
  assert.strictEqual(E.levelOf(-1.75), "A2");
  assert.strictEqual(E.levelOf(0), "B1");
  assert.strictEqual(E.levelOf(0.25), "B2");
  assert.strictEqual(E.levelOf(2.3), "C2");
});

t("3PL probability respects guessing floor and is monotonic", () => {
  const it = { b: 0, a: 1, c: 0.2 };
  assert(Math.abs(E.prob(-10, it) - 0.2) < 1e-3);
  assert(Math.abs(E.prob(0, it) - 0.6) < 1e-9);
  assert(E.prob(1, it) > E.prob(0, it));
});

t("shuffled options map back to the key", () => {
  const s = new E.Session(bank, { seed: 42 });
  const u = s.next();
  const it = u.items[0];
  assert.strictEqual(it.shown[it.order.indexOf(0)], it.opts[0]);
  assert.strictEqual(s.answer(it, it.order.indexOf(0), 5000), true);
});

t("'I don't know' is scored as incorrect and logged as -1", () => {
  const s = new E.Session(bank, { seed: 1 });
  const it = s.next().items[0];
  assert.strictEqual(s.answer(it, -1, 3000), false);
  assert.strictEqual(s.log().responses[0].choice, -1);
});

t("warm-up items are grammar or vocabulary only", () => {
  for (let seed = 0; seed < 30; seed++) {
    const s = new E.Session(bank, { seed });
    for (let k = 0; k < 4; k++) {
      const u = s.next();
      assert(["grammar", "vocab"].includes(u.skill), `seed ${seed} got ${u.skill}`);
      for (const it of u.items) s.answer(it, 0, 4000);
    }
  }
});

function simulate(theta, seed, listening = true) {
  const rng = E.mulberry32(seed);
  const s = new E.Session(bank, { seed, listening, priorMean: -0.6 });
  let u;
  while ((u = s.next())) for (const it of u.items) {
    const ok = rng() < E.prob(theta, it);
    const k = it.order.indexOf(0);
    s.answer(it, ok ? k : (k + 1) % 4, 6000);
  }
  return s;
}

t("test length stays between min and max items", () => {
  for (let seed = 0; seed < 40; seed++) {
    const r = simulate(-3 + (seed % 7), seed).result();
    assert(r.n >= E.DEFAULTS.minItems && r.n <= E.DEFAULTS.maxItems + 2, `n=${r.n}`);
  }
});

t("a strong learner is placed above a weak one", () => {
  const lo = simulate(-2.5, 11).result(), hi = simulate(2.5, 11).result();
  assert(E.LEVELS.indexOf(hi.level) - E.LEVELS.indexOf(lo.level) >= 3, `${lo.level} vs ${hi.level}`);
});

t("no listening units when listening is unsupported", () => {
  const s = simulate(0, 5, false);
  assert(!s.responses.some(r => r.item.skill === "listening"));
  assert.strictEqual(s.result().listening, false);
});

t("no unit is administered twice", () => {
  const s = simulate(0.5, 9);
  const ids = s.responses.map(r => r.item.id);
  assert.strictEqual(new Set(ids).size, ids.length);
});

t("level probabilities sum to 1", () => {
  const r = simulate(0.2, 3).result();
  const sum = Object.values(r.probs).reduce((a, b) => a + b, 0);
  assert(Math.abs(sum - 1) < 1e-9);
});

t("review list only contains lessons at or below the placed level", () => {
  const r = simulate(-0.3, 21).result();
  for (const x of r.review) assert(E.LEVELS.indexOf(x.lvl) <= E.LEVELS.indexOf(r.level));
});

t("calibrated parameters override provisional ones", () => {
  const units = E.prepare(bank, { "G-A1-01": { b: 1.23, a: 1.4, c: 0.1 } });
  const it = units.find(u => u.id === "G-A1-01").items[0];
  assert.deepStrictEqual([it.b, it.a, it.c], [1.23, 1.4, 0.1]);
});

console.log(`\n${passed} checks passed`);
