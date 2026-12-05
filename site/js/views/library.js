// Graded readings: tap a highlighted word for its meaning, listen paragraph by paragraph,
// then answer comprehension questions.
import { esc, num, pct, icon, lvVar, CEFR } from "../util.js";
import { C, studyLevel } from "../content.js";
import { get, update, addXp } from "../store.js";
import { speak, stopSpeaking, canSpeak } from "../caps.js";
import { Runner } from "../exercise.js";
import { backLink, XP, lvName } from "./common.js";

export function render(root, ctx) {
  if (ctx.name === "reading") return renderReading(root, ctx);
  const s = get();
  const here = studyLevel(s);
  root.innerHTML = `<h1>المكتبة</h1><p class="lead">نصوص متدرجة من A1 إلى C2، كل نص مع صوت وكلمات مشروحة وأسئلة فهم. اقرأ في مستواك أو أعلى قليلًا.</p>
    ${CEFR.map(l => {
      const rs = C.readings.filter(r => r.level === l);
      if (!rs.length) return "";
      return `<section style="margin-top:18px;--lc:${lvVar(l)}"><div class="row" style="margin-bottom:8px"><span class="lv" style="--lc:${lvVar(l)}">${l}</span>${l === here ? '<span class="chip">مستواك</span>' : ""}</div>
        <div class="grid2">${rs.map(r => {
          const d = s.readings[r.id];
          return `<a class="sheet" href="#reading-${r.id}" style="text-decoration:none;display:grid;gap:6px;padding:18px;border-top:4px solid var(--lc)">
            <span class="en" style="font-weight:600;font-size:18px">${esc(r.title)}</span><span class="muted small">${esc(r.titleAr)} · ${esc(r.topic?.ar || "")}</span>
            <span class="small faint">${num(r.paragraphs.join(" ").split(/\s+/).length)} كلمة · ${num(r.questions.length)} أسئلة${d ? ` · <span class="right">${pct(d.best)}</span>` : ""}</span></a>`;
        }).join("")}</div></section>`;
    }).join("")}`;
}

function glossify(text, gloss) {
  if (!gloss.length) return esc(text);
  const base = w => w.replace(/\s*\(.*?\)/g, ""); // "discriminate (between)" is found as "discriminate"
  const byBase = new Map(gloss.map(g => [base(g.word).toLowerCase(), g.word]));
  const words = gloss.map(g => base(g.word)).sort((x, y) => y.length - x.length);
  const re = new RegExp(`\\b(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi");
  const used = new Set();
  let out = "", last = 0, m;
  while ((m = re.exec(text))) {
    const key = byBase.get(m[1].toLowerCase());
    if (used.has(key)) continue;
    used.add(key);
    out += esc(text.slice(last, m.index)) + `<button class="gloss" data-g="${esc(key)}">${esc(m[1])}</button>`;
    last = m.index + m[1].length;
  }
  return out + esc(text.slice(last));
}

function renderReading(root, ctx) {
  const r = C.readings.find(x => x.id === ctx.arg);
  if (!r) { root.innerHTML = `<div class="sheet"><h2>النص غير موجود</h2><a class="btn" href="#library">المكتبة</a></div>`; return; }
  const lc = lvVar(r.level);
  let runner = null;
  const glossMap = new Map((r.glossary || []).map(g => [g.word, g.ar]));
  const draw = () => {
    root.innerHTML = `<div style="--lc:${lc}">${backLink("#library", "المكتبة")}
      <div class="row" style="gap:10px"><span class="lv" style="--lc:${lc}">${r.level}</span><span class="faint small">${esc(r.topic?.ar || "")}</span></div>
      <h1 class="en" style="text-align:left">${esc(r.title)}</h1><p class="muted" style="margin-top:-6px">${esc(r.titleAr)}</p>
      <section class="sheet stack">
        <div class="row spread">${canSpeak() ? `<div class="row"><button class="play" data-all aria-label="استمع للنص كاملًا">${icon("play")}</button><span class="small muted">استمع للنص كاملًا، أو اضغط زر كل فقرة</span></div>` : "<span></span>"}<span class="small faint">اضغط الكلمة المسطّرة لترى معناها</span></div>
        <div id="pop" class="note info small" hidden></div>
        ${r.paragraphs.map((p, i) => `<div class="row" style="align-items:start;gap:10px;flex-wrap:nowrap" data-para="${i}">${canSpeak() ? `<button class="play sm" data-p="${i}" aria-label="استمع للفقرة">${icon("play")}</button>` : ""}<p class="en para grow" style="margin:0">${glossify(p, r.glossary || [])}</p></div>`).join("")}
        ${(r.glossary || []).length ? `<details><summary class="small">كل كلمات النص المشروحة (${num(r.glossary.length)})</summary><div class="grid3" style="margin-top:8px">${r.glossary.map(g => `<span class="small"><b class="en">${esc(g.word)}</b>: ${esc(g.ar)}</span>`).join("")}</div></details>` : ""}
      </section>
      <div style="margin-top:16px"><button class="btn lvl" data-q>أسئلة الفهم (${num(r.questions.length)})</button></div>
      <div id="runner" style="margin-top:16px"></div></div>`;
  };
  const items = () => r.questions.map((q, k) => ({ ex: { ...q, skill: q.skill || "reading" }, key: `${r.id}#q${k}`, ref: null, level: r.level }));
  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const st = get().settings;
    if (b.dataset.g) {
      const pop = root.querySelector("#pop");
      pop.hidden = false;
      pop.innerHTML = `<b class="en">${esc(b.dataset.g)}</b>: ${esc(glossMap.get(b.dataset.g) || "")}`;
      if (canSpeak()) speak(b.dataset.g, { rate: st.rate, accent: st.accent, id: "g" });
      return;
    }
    if (b.dataset.all != null) {
      b.classList.add("on");
      const mark = i => root.querySelectorAll("[data-para]").forEach((el, k) => el.style.color = k === i ? "var(--lc)" : "");
      speak(r.paragraphs.map(t => ({ text: t, who: "n" })), { rate: st.rate * (r.level < "B1" ? 0.92 : 1), accent: st.accent, id: "all", onLine: mark, onEnd: () => { b.classList.remove("on"); mark(-1); } });
      return;
    }
    if (b.dataset.p != null) { b.classList.add("on"); speak(r.paragraphs[+b.dataset.p], { rate: st.rate, accent: st.accent, id: "p", onEnd: () => b.classList.remove("on") }); return; }
    if (b.dataset.q != null) {
      stopSpeaking();
      b.hidden = true;
      runner = new Runner(root.querySelector("#runner"), items(), {
        lc, requeue: false,
        onQuit: () => { runner = null; b.hidden = false; root.querySelector("#runner").innerHTML = ""; },
        onFinish: res => {
          runner = null;
          const first = !get().readings[r.id];
          update(s => { const p = s.readings[r.id]; s.readings[r.id] = { best: Math.max(p?.best || 0, res.score), at: Date.now() }; });
          if (first) addXp(XP.reading + res.correct * XP.answer);
          root.querySelector("#runner").innerHTML = `<section class="sheet stack" style="text-align:center;justify-items:center"><div class="hero-code num" style="font-size:60px">${pct(res.score)}</div><h2>${num(res.correct)} من ${num(res.total)}</h2><div class="row"><a class="btn" href="#library">المكتبة</a></div></section>`;
        }
      });
      root.querySelector("#runner").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  root.addEventListener("click", onClick);
  draw();
  return () => { root.removeEventListener("click", onClick); runner && runner.destroy(); stopSpeaking(); };
}
