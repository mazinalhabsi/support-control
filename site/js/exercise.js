// Exercise runner: renders and grades every exercise type, gives feedback with
// explanations (and an optional AI explanation), re-queues mistakes once,
// and reports first-try accuracy for mastery decisions.

import { esc, mix, icon, shuffle, matchText, norm, SKILL_AR } from "./util.js";
import { speak, stopSpeaking, aiReady, ask } from "./caps.js";
import { get, recordAnswer } from "./store.js";

const SKILL_OF = { gap: "grammar", fix: "grammar", order: "grammar", translate: "writing", listen: "listening", match: "vocabulary", tf: "reading" };
export const skillOf = ex => ex.skill || SKILL_OF[ex.type] || "grammar";

/**
 * items: [{ex, key, ref:{lessonId, grammarTitle}, level}]
 * opts: {onFinish(result), onQuit(), lc (level colour), title, requeue: true}
 */
export class Runner {
  constructor(root, items, opts = {}) {
    this.root = root;
    this.queue = items.map(it => ({ ...it, retry: false }));
    this.total = items.length;
    this.opts = { requeue: true, ...opts };
    this.i = 0;
    this.first = new Map(); // key → first-try ok
    this.st = null;
    this.onKey = e => this.key(e);
    document.addEventListener("keydown", this.onKey);
    this.root.addEventListener("click", this.onClick = e => this.click(e));
    this.root.addEventListener("submit", this.onSubmit = e => { e.preventDefault(); this.check(); });
    this.show();
  }
  destroy() {
    this.dead = true;
    document.removeEventListener("keydown", this.onKey);
    this.root.removeEventListener("click", this.onClick);
    this.root.removeEventListener("submit", this.onSubmit);
    stopSpeaking();
  }
  get cur() { return this.queue[this.i]; }

  show() {
    const it = this.cur;
    if (!it) return this.finish();
    const ex = it.ex;
    const r = Math.random;
    this.st = { phase: "answer", sel: null, built: [], matched: {}, pickL: null, errors: 0, input: "" };
    if (ex.type === "mcq") this.st.order = shuffle(ex.options.map((_, k) => k), r);
    if (ex.type === "order") this.st.pool = shuffle([...ex.en.replace(/([.,!?])/g, " $1").split(/\s+/).filter(w => w && !/^[.,!?]$/.test(w)), ...(ex.distractors || [])].map((w, k) => ({ w, k })), r);
    if (ex.type === "match") { this.st.left = shuffle(ex.pairs.map((p, k) => k), r); this.st.right = shuffle(ex.pairs.map((p, k) => k), r); }
    if (ex.type === "fix") this.st.tokens = ex.sentence.split(/\s+/);
    this.render();
    if (ex.audio || ex.type === "listen") { const me = it; setTimeout(() => { if (this.cur === me) this.play(); }, 250); }
  }

  progress() {
    const done = Math.min(this.first.size, this.total);
    return `<div class="row" style="gap:12px;margin-bottom:6px">
      <button class="btn quiet sm" data-x="quit" aria-label="خروج">${icon("x")}</button>
      <div class="bar grow" style="--lc:${this.opts.lc || "var(--ink)"}"><i style="width:${(done / this.total) * 100}%"></i></div>
      <span class="tiny faint num">${done}/${this.total}</span></div>`;
  }

  render() {
    const it = this.cur, ex = it.ex, st = this.st, fb = st.phase === "feedback";
    let body = "";
    const audioBtn = text => `<div class="row"><button type="button" class="play" data-x="play" aria-label="استمع">${icon("play")}</button><button type="button" class="btn sm quiet" data-x="slow">${icon("slow")} ببطء</button>${text ? `<span class="faint small">${esc(text)}</span>` : ""}</div>`;
    switch (ex.type) {
      case "mcq": {
        const ar = /[؀-ۿ]/.test(ex.options.join(""));
        body = `${ex.audio ? audioBtn(ex.promptAr || "استمع واختر") : ""}
          ${ex.prompt ? `<div class="prompt en">${esc(ex.prompt)}</div>` : ""}
          ${ex.promptAr && !ex.audio ? `<div class="prompt" style="font-size:19px">${mix(ex.promptAr)}</div>` : ""}
          <div class="opts">${st.order.map((k, n) => {
            const cls = fb ? (k === ex.answer ? "good" : k === st.sel ? "badc" : "") : "";
            return `<button type="button" class="opt ${ar ? "ar" : ""} ${cls}" data-x="opt" data-k="${k}" ${fb ? "disabled" : ""}><kbd>${n + 1}</kbd><span>${ar ? mix(ex.options[k]) : esc(ex.options[k])}</span></button>`;
          }).join("")}</div>`;
        break;
      }
      case "tf":
        body = `<div class="muted small">صح أم خطأ؟</div><div class="prompt en">${esc(ex.statement)}</div>
          <div class="tf">${[true, false].map(v => {
            const cls = fb ? (v === ex.answer ? "good" : v === st.sel ? "badc" : "") : "";
            return `<button type="button" class="opt ar ${cls}" data-x="tf" data-v="${v}" ${fb ? "disabled" : ""}><kbd>${v ? 1 : 2}</kbd><span>${v ? "صح · True" : "خطأ · False"}</span></button>`;
          }).join("")}</div>`;
        break;
      case "gap": {
        const parts = ex.sentence.split("___");
        body = `<div class="muted small">أكمل الفراغ${ex.ar ? ` · ${mix(ex.ar)}` : ""}</div>
          <form class="gapline en" autocomplete="off">${esc(parts[0])}<input id="gapIn" aria-label="الإجابة" value="${esc(st.input)}" ${fb ? "disabled" : ""} autocapitalize="off" spellcheck="false">${esc(parts.slice(1).join("___"))}</form>
          ${ex.hint && !fb ? `<div class="faint small">تلميح: <span class="en">${esc(ex.hint)}</span></div>` : ""}`;
        break;
      }
      case "translate":
        body = `<div class="muted small">ترجم إلى الإنجليزية</div><div class="prompt">${mix(ex.ar)}</div>
          <form><textarea class="field en" id="txIn" rows="2" placeholder="Type in English…" ${fb ? "disabled" : ""} autocapitalize="sentences" spellcheck="false">${esc(st.input)}</textarea></form>`;
        break;
      case "listen":
        body = `${audioBtn("اكتب ما تسمعه")}
          <form><textarea class="field en" id="txIn" rows="2" placeholder="Type what you hear…" ${fb ? "disabled" : ""} autocapitalize="sentences" spellcheck="false">${esc(st.input)}</textarea></form>`;
        break;
      case "order":
        body = `<div class="muted small">رتّب الكلمات: ${mix(ex.ar)}</div>
          <div class="build" aria-label="الجملة">${st.built.map((p, n) => `<button type="button" class="tok" data-x="unbuild" data-n="${n}" ${fb ? "disabled" : ""}>${esc(p.w)}</button>`).join("") || '<span class="faint small" style="direction:rtl">اضغط الكلمات بالترتيب</span>'}</div>
          <div class="tokens">${st.pool.map(p => `<button type="button" class="tok" data-x="build" data-k="${p.k}" ${st.built.includes(p) || fb ? "disabled" : ""}>${esc(p.w)}</button>`).join("")}</div>`;
        break;
      case "fix":
        body = `<div class="muted small">اضغط الكلمة الخطأ</div>
          <div class="tokens prompt">${st.tokens.map((t, n) => {
            const bad = this.isWrongToken(n);
            const cls = fb ? (bad ? "good" : n === st.sel ? "badc" : "") : "";
            return `<button type="button" class="tok ${cls}" data-x="tok" data-n="${n}" ${fb ? "disabled" : ""}>${esc(t)}</button>`;
          }).join("")}</div>`;
        break;
      case "match": {
        const done = st.matched;
        body = `<div class="muted small">صِل كل كلمة بمعناها</div>
          <div class="match"><div class="col en">${st.left.map(k => `<button type="button" class="opt ${done[k] ? "good" : st.pickL === k ? "sel" : ""}" data-x="ml" data-k="${k}" ${done[k] || fb ? "disabled" : ""}><span>${esc(ex.pairs[k][0])}</span></button>`).join("")}</div>
          <div class="col">${st.right.map(k => `<button type="button" class="opt ${ex.rightLtr ? "" : "ar"} ${done[k] ? "good" : st.wrongR === k ? "badc" : ""}" data-x="mr" data-k="${k}" ${done[k] || fb ? "disabled" : ""}><span>${ex.rightLtr ? esc(ex.pairs[k][1]) : mix(ex.pairs[k][1])}</span></button>`).join("")}</div></div>`;
        break;
      }
      default:
        body = `<div class="note">نوع تمرين غير معروف</div>`;
    }
    const needsCheck = ["gap", "translate", "listen", "order"].includes(ex.type) && !fb;
    this.root.innerHTML = `${this.progress()}
      <section class="sheet ex" style="--lc:${this.opts.lc || "var(--ink)"}">
        <div class="row spread"><span class="chip">${esc(SKILL_AR[skillOf(ex)] || "")}</span>${it.retry ? '<span class="chip">إعادة محاولة</span>' : ""}</div>
        ${body}
        ${fb ? this.feedback() : ""}
        <div class="exfoot">
          ${needsCheck ? `<button type="button" class="btn quiet" data-x="skip">لا أعرف</button><button type="button" class="btn primary" data-x="check">تحقّق</button>` : ""}
          ${fb ? `<span></span><button type="button" class="btn primary" data-x="next" id="nextBtn">متابعة</button>` : ""}
        </div>
      </section>`;
    const inp = this.root.querySelector("#gapIn,#txIn");
    if (inp && !fb) { inp.addEventListener("input", () => { st.input = inp.value; }); inp.focus({ preventScroll: true }); }
    if (fb) this.root.querySelector("#nextBtn")?.focus({ preventScroll: true });
  }

  isWrongToken(n) {
    const w = ` ${norm(this.cur.ex.wrong)} `, t = norm(this.st.tokens[n]);
    return !!t && w.includes(` ${t} `); // also matches contractions: "isn't" → "is not"
  }

  correctText() {
    const ex = this.cur.ex;
    switch (ex.type) {
      case "mcq": return ex.options[ex.answer];
      case "tf": return ex.answer ? "True" : "False";
      case "gap": return ex.sentence.replace("___", ex.answers[0]);
      case "translate": return ex.answers[0];
      case "listen": return ex.text;
      case "order": return ex.en;
      case "fix": return ex.correct;
      default: return "";
    }
  }

  feedback() {
    const st = this.st, ex = this.cur.ex;
    const ok = st.ok;
    const ex2 = ex.explain;
    const grammar = this.cur.ref?.grammarTitle;
    const why = ex2 ? `<div>${mix(ex2.ar || ex2.en)}</div>${ex2.en && ex2.ar ? `<div class="faint small en">${esc(ex2.en)}</div>` : ""}`
      : !ok && grammar ? `<div class="small">راجع قاعدة الدرس: <b>${esc(grammar)}</b></div>` : "";
    const showAnswer = !ok || st.close || ex.type === "listen" || ex.type === "translate";
    return `<div class="fb ${ok ? "ok" : "no"}" role="status">
      <b>${ok ? (st.close ? "صحيح، مع خطأ إملائي بسيط" : "إجابة صحيحة") : "ليست صحيحة"}</b>
      ${showAnswer && ex.type !== "match" ? `<div><span class="faint small">${ok ? "الصيغة المعتمدة:" : "الإجابة الصحيحة:"}</span> <span class="en right">${esc(this.correctText())}</span></div>` : ""}
      ${ex.type === "listen" && ex.ar ? `<div class="faint small">${esc(ex.ar)}</div>` : ""}
      ${why}
      ${!ok && aiReady() ? `<div><button type="button" class="btn sm" data-x="ai">${icon("spark")} اشرح لي لماذا</button></div><div id="aiOut" class="small"></div>` : ""}
    </div>`;
  }

  grade(ok, close = false) {
    const it = this.cur;
    this.st.ok = ok;
    this.st.close = close;
    this.st.phase = "feedback";
    if (!this.first.has(it.key)) {
      this.first.set(it.key, ok);
      recordAnswer(skillOf(it.ex), ok, it.key, it.ref);
    }
    if (!ok && this.opts.requeue && !it.retry) this.queue.push({ ...it, retry: true });
    if (get().settings.sound) beep(ok);
    this.render();
  }

  check() {
    const ex = this.cur.ex, st = this.st;
    if (st.phase !== "answer") return;
    if (ex.type === "gap") { const m = matchText(st.input, ex.answers); if (!norm(st.input)) return; this.grade(m.ok, m.close); }
    else if (ex.type === "translate") { if (!norm(st.input)) return; const m = matchText(st.input, ex.answers); this.grade(m.ok, m.close); }
    else if (ex.type === "listen") { if (!norm(st.input)) return; const m = matchText(st.input, [ex.text]); this.grade(m.ok, m.close); }
    else if (ex.type === "order") { if (!st.built.length) return; this.grade(norm(st.built.map(p => p.w).join(" ")) === norm(ex.en)); }
  }

  play(slow) {
    const ex = this.cur?.ex;
    if (!ex || this.dead) return;
    const text = ex.audio || ex.text;
    if (!text) return;
    const btn = this.root.querySelector(".play");
    btn && btn.classList.add("on");
    const s = get().settings;
    speak(text, { rate: (s.rate || 0.95) * (slow ? 0.7 : 1), accent: s.accent, id: "ex", onEnd: () => btn && btn.classList.remove("on") });
  }

  async explainAI() {
    const out = this.root.querySelector("#aiOut");
    const btn = this.root.querySelector('[data-x="ai"]');
    if (!out) return;
    btn && (btn.disabled = true);
    out.textContent = "يفكّر…";
    const ex = this.cur.ex;
    const learner = this.st.input || (ex.type === "mcq" && this.st.sel != null ? ex.options[this.st.sel] : String(this.st.sel ?? "—"));
    const prompt = `You are an expert English teacher for Arabic-speaking learners (level ${this.cur.level || "A2"}).
Explain in clear Modern Standard Arabic, in at most 3 short sentences, why the learner's answer is wrong and how to get it right. Quote English words exactly. If relevant, mention the typical Arabic-speaker interference behind the error. No greetings.
Exercise (${ex.type}): ${JSON.stringify(ex.prompt || ex.sentence || ex.ar || ex.statement || ex.en || ex.text || "")}
Options: ${JSON.stringify(ex.options || [])}
Learner's answer: ${JSON.stringify(learner)}
Correct answer: ${JSON.stringify(this.correctText())}`;
    try {
      await ask(prompt, { onText: ({ text }) => { out.textContent = text; } }).then(t => { if (typeof t === "string") out.textContent = t; });
    } catch (e) {
      out.textContent = e && e.code === "rate_limited" ? "المعلم الذكي مشغول الآن، حاول بعد قليل." : "تعذّر الشرح الآن.";
    }
  }

  click(e) {
    const b = e.target.closest("[data-x]");
    if (!b) return;
    const x = b.dataset.x, ex = this.cur?.ex, st = this.st;
    if (x === "quit") { this.destroy(); this.opts.onQuit && this.opts.onQuit(); return; }
    if (x === "play") return this.play(false);
    if (x === "slow") return this.play(true);
    if (x === "next") { this.i++; return this.show(); }
    if (x === "ai") return this.explainAI();
    if (st.phase !== "answer") return;
    if (x === "check") return this.check();
    if (x === "skip") { st.input = ""; return this.grade(false); }
    if (x === "opt") { st.sel = +b.dataset.k; return this.grade(st.sel === ex.answer); }
    if (x === "tf") { st.sel = b.dataset.v === "true"; return this.grade(st.sel === ex.answer); }
    if (x === "tok") { st.sel = +b.dataset.n; return this.grade(this.isWrongToken(st.sel)); }
    if (x === "build") { const p = st.pool.find(q => q.k === +b.dataset.k); if (p && !st.built.includes(p)) st.built.push(p); return this.render(); }
    if (x === "unbuild") { st.built.splice(+b.dataset.n, 1); return this.render(); }
    if (x === "ml") { st.pickL = +b.dataset.k; st.wrongR = null; return this.render(); }
    if (x === "mr") {
      if (st.pickL == null) return;
      const k = +b.dataset.k;
      if (k === st.pickL) { st.matched[k] = true; st.pickL = null; st.wrongR = null; }
      else { st.errors++; st.wrongR = k; }
      if (Object.keys(st.matched).length === ex.pairs.length) return this.grade(st.errors === 0);
      return this.render();
    }
  }

  key(e) {
    if (!this.cur || e.ctrlKey || e.metaKey || e.altKey) return;
    const ex = this.cur.ex, st = this.st;
    if (st.phase === "feedback" && e.key === "Enter") { e.preventDefault(); this.i++; return this.show(); }
    if (st.phase !== "answer") return;
    const n = { "1": 0, "2": 1, "3": 2, "4": 3, "١": 0, "٢": 1, "٣": 2, "٤": 3 }[e.key];
    if (n != null && ex.type === "mcq" && st.order[n] != null && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) {
      st.sel = st.order[n]; this.grade(st.sel === ex.answer);
    } else if (n != null && ex.type === "tf" && n < 2 && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) {
      st.sel = n === 0; this.grade(st.sel === ex.answer);
    } else if (e.key === "Enter" && ["translate", "listen"].includes(ex.type) && !e.shiftKey) { e.preventDefault(); this.check(); }
  }

  finish() {
    const vals = [...this.first.values()];
    const correct = vals.filter(Boolean).length;
    const result = { total: this.total, correct, score: this.total ? correct / this.total : 1, wrong: this.queue.filter(q => q.retry).map(q => q.key), firstTry: Object.fromEntries(this.first) };
    this.destroy();
    this.opts.onFinish && this.opts.onFinish(result);
  }
}

let ctx = null;
function beep(ok) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const tone = (f, t, d) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = ok ? "sine" : "triangle";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + d);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + d + 0.02);
    };
    if (ok) { tone(660, 0, 0.12); tone(990, 0.09, 0.18); } else { tone(220, 0, 0.2); tone(185, 0.12, 0.22); }
  } catch (e) { /* audio unavailable */ }
}
