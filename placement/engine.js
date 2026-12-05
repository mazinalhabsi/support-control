/*
 * Talaqa placement engine v2 — computerised adaptive test (CAT)
 *
 * Model     : 3-parameter logistic IRT, P = c + (1-c) / (1 + exp(-D·a·(θ - b)))
 *             with provisional a = 1, c = 0.20 (4 options + "I don't know"), D = 1.7.
 * Scoring   : EAP (expected a posteriori) on a θ grid, normal prior whose mean
 *             comes from a one-question self-assessment.
 * Selection : maximum Fisher information, randomesque (random pick among the
 *             top 3) for exposure control, with content balancing across
 *             grammar / vocabulary / reading / listening.
 * Stopping  : min 14 items; stop when one CEFR band holds ≥ 90 % of the
 *             posterior, or SE ≤ 0.30 after 18 items, or at 34 items.
 * Reporting : study level (band of θ), the level already mastered, posterior
 *             probability of every band, per-skill profile, lessons to review.
 *
 * All difficulty values are PROVISIONAL expert estimates. Replace them with
 * parameters calibrated on pilot data before using results for any
 * high-stakes decision (see docs/03-placement-test-spec.md).
 */
(function (root) {
  "use strict";

  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
  // Centre of each level on the θ scale and the cut scores between levels.
  // A learner at the A2/B1 cut answers A2-centre items correctly ≈ 76 % of the
  // time, i.e. has mastered A2 and should study B1.
  const CENTRE = { A1: -2.25, A2: -1.25, B1: -0.25, B2: 0.75, C1: 1.75, C2: 2.75 };
  const CUTS = [-1.75, -0.75, 0.25, 1.25, 2.25];
  const D = 1.7, A_DEFAULT = 1.0, C_DEFAULT = 0.2;
  const GRID = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1);

  const SKILLS = ["grammar", "vocab", "reading", "listening"];
  const TARGET = { grammar: 0.32, vocab: 0.24, reading: 0.22, listening: 0.22 };

  const DEFAULTS = {
    minItems: 14, maxItems: 34, seMin: 0.30, seMinAfter: 18, bandProb: 0.90,
    warmup: 4, topK: 3, priorSd: 1.25, rapidMs: 1500
  };

  // Self-assessment presets (θ prior mean). Shown in Arabic in the UI.
  const SELF = [
    { id: "zero", theta: -2.6 },
    { id: "basic", theta: -1.6 },
    { id: "everyday", theta: -0.6 },
    { id: "confident", theta: 0.6 },
    { id: "advanced", theta: 1.8 }
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function freshSeed() {
    try {
      const c = (typeof crypto !== "undefined" && crypto.getRandomValues) ? crypto : null;
      if (c) return c.getRandomValues(new Uint32Array(1))[0];
    } catch (e) { /* fall through */ }
    return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
  }
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function levelOf(theta) {
    let i = 0;
    while (i < CUTS.length && theta >= CUTS[i]) i++;
    return LEVELS[i];
  }

  function prob(theta, it) {
    const a = it.a ?? A_DEFAULT, c = it.c ?? C_DEFAULT;
    return c + (1 - c) / (1 + Math.exp(-D * a * (theta - it.b)));
  }
  function info(theta, it) {
    const a = it.a ?? A_DEFAULT, c = it.c ?? C_DEFAULT;
    const p = prob(theta, it), q = 1 - p;
    return (D * D * a * a) * (q / p) * ((p - c) / (1 - c)) ** 2;
  }

  /** Flatten the authored bank into administrable units with item parameters. */
  function prepare(bank, params) {
    const pmap = params || {};
    return bank.units.map(u => {
      const raw = u.items ? u.items : [u];
      const items = raw.map(it => {
        const cal = pmap[it.id];
        return {
          ...it,
          b: cal?.b ?? (CENTRE[it.lvl] + 0.3 * it.d),
          a: cal?.a ?? A_DEFAULT,
          c: cal?.c ?? C_DEFAULT
        };
      });
      return { id: u.id, lvl: u.lvl, skill: u.skill, title: u.title, text: u.text, script: u.script, testlet: !!u.items, items };
    });
  }

  function posterior(responses, priorMean, priorSd) {
    const logp = GRID.map(t => -0.5 * ((t - priorMean) / priorSd) ** 2);
    for (const r of responses) {
      for (let g = 0; g < GRID.length; g++) {
        const p = prob(GRID[g], r.item);
        logp[g] += Math.log(r.correct ? p : 1 - p);
      }
    }
    const m = Math.max(...logp);
    const w = logp.map(x => Math.exp(x - m));
    const s = w.reduce((a, b) => a + b, 0);
    return w.map(x => x / s);
  }
  function summarise(post) {
    let mean = 0;
    for (let g = 0; g < GRID.length; g++) mean += post[g] * GRID[g];
    let v = 0;
    for (let g = 0; g < GRID.length; g++) v += post[g] * (GRID[g] - mean) ** 2;
    const probs = Object.fromEntries(LEVELS.map(l => [l, 0]));
    for (let g = 0; g < GRID.length; g++) probs[levelOf(GRID[g])] += post[g];
    return { theta: mean, se: Math.sqrt(v), probs };
  }

  class Session {
    constructor(bank, opts = {}) {
      this.o = { ...DEFAULTS, ...opts };
      this.seed = opts.seed ?? freshSeed();
      this.rng = mulberry32(this.seed);
      this.units = prepare(bank, opts.params);
      this.allowed = SKILLS.filter(s => s !== "listening" || opts.listening !== false);
      this.priorMean = opts.priorMean ?? -0.6;
      this.used = new Set();
      this.responses = [];
      this.startedAt = Date.now();
      this.est = summarise(posterior([], this.priorMean, this.o.priorSd));
    }

    count(skill) { return this.responses.filter(r => r.item.skill === skill).length; }

    shouldStop() {
      const n = this.responses.length, o = this.o;
      if (n >= o.maxItems) return "max";
      const top = Math.max(...Object.values(this.est.probs));
      if (n >= o.minItems && top >= o.bandProb) return "band";
      if (n >= o.seMinAfter && this.est.se <= o.seMin) return "precision";
      if (!this.available().length) return "exhausted";
      return null;
    }

    available() {
      return this.units.filter(u => !this.used.has(u.id) && this.allowed.includes(u.skill));
    }

    /** Returns the next unit to administer (options shuffled), or null when done. */
    next() {
      if (this.shouldStop()) return null;
      const n = this.responses.length;
      let pool = this.available();
      if (n < this.o.warmup) pool = pool.filter(u => u.skill === "grammar" || u.skill === "vocab");
      if (!pool.length) pool = this.available();

      // content balancing: the skill furthest behind its target share
      const tsum = this.allowed.reduce((a, s) => a + TARGET[s], 0);
      const skills = [...new Set(pool.map(u => u.skill))];
      let best = null, bestGap = -Infinity;
      for (const s of shuffle(skills, this.rng)) {
        const gap = (TARGET[s] / tsum) * (n + 1) - this.count(s);
        if (gap > bestGap) { bestGap = gap; best = s; }
      }
      const theta = this.est.theta;
      const scored = pool.filter(u => u.skill === best)
        .map(u => ({ u, inf: u.items.reduce((a, it) => a + info(theta, it), 0) / u.items.length }))
        .sort((x, y) => y.inf - x.inf);
      const pick = scored[Math.floor(this.rng() * Math.min(this.o.topK, scored.length))].u;
      this.used.add(pick.id);
      return {
        ...pick,
        items: pick.items.map(it => {
          const order = shuffle([0, 1, 2, 3], this.rng);
          return { ...it, order, shown: order.map(i => it.opts[i]) };
        })
      };
    }

    /**
     * Record an answer. choice = index in the SHOWN options, or -1 for "I don't know".
     * `order` is the permutation returned by next(); key is original index 0.
     */
    answer(item, choice, ms) {
      const original = choice < 0 ? -1 : item.order[choice];
      const correct = original === 0;
      this.responses.push({ item, choice: original, correct, ms: ms ?? null });
      this.est = summarise(posterior(this.responses, this.priorMean, this.o.priorSd));
      return correct;
    }

    progress() {
      return Math.min(0.97, this.responses.length / Math.max(this.o.minItems + 6, 20));
    }

    result() {
      const est = this.est;
      const level = levelOf(est.theta);
      const li = LEVELS.indexOf(level);
      const lower = li === 0 ? -Infinity : CUTS[li - 1];
      const within = li === 0 ? Math.max(0, Math.min(1, (est.theta - (CUTS[0] - 1)) / 1))
        : li === LEVELS.length - 1 ? Math.max(0, Math.min(1, est.theta - lower))
        : (est.theta - lower) / (CUTS[li] - lower);
      const ranked = Object.entries(est.probs).sort((a, b) => b[1] - a[1]);

      const skills = {};
      for (const s of SKILLS) {
        const rs = this.responses.filter(r => r.item.skill === s);
        if (!rs.length) { skills[s] = null; continue; }
        const sub = summarise(posterior(rs, est.theta, 0.8));
        skills[s] = {
          n: rs.length,
          correct: rs.filter(r => r.correct).length,
          theta: sub.theta,
          level: levelOf(sub.theta),
          reliable: rs.length >= 5
        };
      }

      const review = [];
      const seen = new Set();
      for (const r of this.responses) {
        if (r.correct || !r.item.lesson) continue;
        if (LEVELS.indexOf(r.item.lvl) > li) continue; // above level: expected to be unknown
        if (seen.has(r.item.lesson)) continue;
        seen.add(r.item.lesson);
        review.push({ lesson: r.item.lesson, lvl: r.item.lvl, item: r.item.id });
      }
      review.sort((a, b) => LEVELS.indexOf(a.lvl) - LEVELS.indexOf(b.lvl));

      const timed = this.responses.filter(r => r.ms != null);
      const rapid = timed.filter(r => r.ms < this.o.rapidMs && r.item.skill !== "listening").length;
      const dk = this.responses.filter(r => r.choice === -1).length;

      return {
        engine: "talaqa-cat-2",
        theta: est.theta,
        se: est.se,
        level,
        mastered: li === 0 ? null : LEVELS[li - 1],
        probs: est.probs,
        confidence: est.probs[level],
        runnerUp: ranked[0][0] === level ? ranked[1] : ranked[0],
        within,
        skills,
        review,
        n: this.responses.length,
        correct: this.responses.filter(r => r.correct).length,
        dontKnow: dk,
        rapidShare: timed.length ? rapid / timed.length : 0,
        listening: this.allowed.includes("listening"),
        stop: this.shouldStop(),
        ms: Date.now() - this.startedAt
      };
    }

    /** Anonymous response record for calibration (no name, no device data). */
    log() {
      return {
        engine: "talaqa-cat-2",
        date: (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)(new Date()),
        priorMean: this.priorMean,
        seed: this.seed,
        responses: this.responses.map(r => ({
          id: r.item.id, lvl: r.item.lvl, skill: r.item.skill, b: +r.item.b.toFixed(2),
          choice: r.choice, correct: r.correct ? 1 : 0, ms: r.ms
        })),
        theta: +this.est.theta.toFixed(3),
        se: +this.est.se.toFixed(3)
      };
    }
  }

  const api = { LEVELS, CENTRE, CUTS, SKILLS, SELF, DEFAULTS, prob, info, levelOf, prepare, posterior, summarise, mulberry32, shuffle, Session };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TQ_ENGINE = api;
})(typeof window !== "undefined" ? window : globalThis);
