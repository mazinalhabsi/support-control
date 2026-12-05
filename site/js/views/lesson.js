// Lesson player (objectives → words → dialogue → grammar → practice → speaking → writing → result)
// and the unit checkpoint test.
import { esc, mix, num, pct, icon, lvVar, shuffle, words as countWords, toast } from "../util.js";
import { C, nextLesson } from "../content.js";
import { get, update, completeLesson, passCheck, addXp, recordAnswer } from "../store.js";
import { speak, stopSpeaking, canSpeak, canListen, listen, aiReady } from "../caps.js";
import { Runner } from "../exercise.js";
import { checkWriting, textStats } from "../writing-check.js";
import { writingFeedback, aiError } from "../tutor.js";
import { lessonItems, compareSpeech, speechMarks, backLink, lvName, XP } from "./common.js";

const STEP_AR = { intro: "الأهداف", words: "الكلمات", dialogue: "الحوار", grammar: "القاعدة", practice: "التمارين", speak: "التحدث", write: "الكتابة", done: "النتيجة" };

export function render(root, ctx) {
  if (ctx.name === "check") return renderCheck(root, ctx);
  const entry = C.byId.get(ctx.arg);
  if (!entry) { root.innerHTML = `<div class="sheet"><h2>الدرس غير موجود</h2><a class="btn" href="#course">المنهج</a></div>`; return; }
  const L = entry.lesson, lc = lvVar(entry.level.id);
  const steps = ["intro"];
  if (L.vocab?.length) steps.push("words");
  if (L.dialogue?.length) steps.push("dialogue");
  if (L.grammar) steps.push("grammar");
  if (L.exercises?.length) steps.push("practice");
  if (L.speaking?.length) steps.push("speak");
  if (L.writing) steps.push("write");
  steps.push("done");
  let step = 0, runner = null, result = null, hideB = false, stopMic = null;
  const st = () => get().settings;
  const off = [];

  function frame(body, { nav = true } = {}) {
    root.innerHTML = `<div style="--lc:${lc}">
      <div class="row spread">${backLink("#course", "المنهج")}<span class="row" style="gap:8px"><span class="lv" style="--lc:${lc}">${lvName(entry.level.id)}</span><span class="small faint">${esc(entry.unit.title.ar)}</span></span></div>
      <h1 style="font-size:clamp(26px,4vw,36px)">${esc(L.title.ar)}</h1>
      <p class="en faint" style="margin-top:-6px">${esc(L.title.en)}</p>
      <nav class="stepper" aria-label="خطوات الدرس">${steps.map((s, i) => `<i class="${i <= step ? "on" : ""}" title="${STEP_AR[s]}"></i>`).join("")}</nav>
      <div class="row" style="gap:6px;margin:-8px 0 16px">${steps.map((s, i) => `<button class="btn sm ${i === step ? "primary" : "quiet"}" data-step="${i}" ${s === "done" && !result && !get().lessons[L.id] ? "disabled" : ""}>${STEP_AR[s]}</button>`).join("")}</div>
      <div id="stage">${body}</div>
      ${nav ? `<div class="row spread" style="margin-top:20px">
        ${step > 0 ? `<button class="btn quiet" data-go="-1">${icon("back")} السابق</button>` : "<span></span>"}
        <button class="btn lvl" data-go="1">التالي ${icon("fwd")}</button></div>` : ""}
    </div>`;
  }

  const playBtn = (id, label = "استمع", sm = true) => canSpeak() ? `<button class="play ${sm ? "sm" : ""}" data-say="${id}" aria-label="${label}">${icon("play")}</button>` : "";
  const sayMap = new Map();
  const say = (text, who = "n") => { const id = "s" + sayMap.size; sayMap.set(id, { text, who }); return id; };

  function draw() {
    sayMap.clear();
    stopSpeaking();
    if (stopMic) { stopMic(); stopMic = null; }
    const s = steps[step];
    const showAr = st().showAr, ipa = st().ipa;
    if (s === "intro") {
      const done = get().lessons[L.id];
      frame(`<section class="sheet stack">
        <h2>في نهاية هذا الدرس ستستطيع أن:</h2>
        <ul class="list">${(L.objectives || []).map(o => `<li class="item" style="grid-template-columns:auto minmax(0,1fr)"><span class="dot">${icon("check")}</span><span>${mix(o.ar)}<br><span class="en small faint">${esc(o.en)}</span></span></li>`).join("")}</ul>
        <p class="small muted">${[L.vocab?.length && `${num(L.vocab.length)} كلمة`, L.dialogue?.length && "حوار مسموع", L.grammar && "قاعدة مشروحة", L.exercises?.length && `${num(L.exercises.length)} تمرينًا`, L.speaking?.length && "تدريب نطق", L.writing && "مهمة كتابة"].filter(Boolean).join(" · ")}</p>
        ${done ? `<div class="note info small">أنجزت هذا الدرس من قبل بنسبة ${pct(done.best)}${done.mastered ? " وأتقنته" : ""}. يمكنك مراجعته أو الانتقال مباشرة إلى <button class="btn sm" data-jump="practice">التمارين</button></div>` : ""}
        ${L.cultureNote ? `<div class="note small">${esc(L.cultureNote)}</div>` : ""}
      </section>`);
    } else if (s === "words") {
      frame(`<div class="row spread" style="margin-bottom:12px"><span class="muted small">اضغط زر التشغيل لتسمع كل كلمة ومثالها، وكررها بصوت عالٍ.</span>${canSpeak() ? `<button class="btn sm" data-allwords>${icon("play")} استمع للكل</button>` : ""}</div>
        <div class="cards">${L.vocab.map(v => `<div class="vcard">
          <div class="row spread"><span class="${v.big ? "big" : "w"} en">${esc(v.word)}</span>${playBtn(say(v.say || v.word))}</div>
          ${ipa && v.ipa ? `<span class="ipa en">${esc(v.ipa)}</span>` : ""}
          <span>${v.pos ? `<span class="chip" style="font-size:11px;padding:0 8px">${esc(v.pos)}</span> ` : ""}${showAr ? `<b>${mix(v.ar)}</b>` : `<details style="display:inline"><summary class="small">المعنى</summary>${mix(v.ar)}</details>`}</span>
          ${v.example ? `<div class="row" style="gap:8px;margin-top:6px;flex-wrap:nowrap">${playBtn(say(v.example))}<span class="en small">${esc(v.example)}</span></div>${showAr && v.exampleAr ? `<span class="faint small">${esc(v.exampleAr)}</span>` : ""}` : ""}
          ${v.tip ? `<span class="small note" style="margin-top:6px">${mix(v.tip)}</span>` : ""}
        </div>`).join("")}</div>`);
    } else if (s === "dialogue") {
      const speakers = [...new Set(L.dialogue.map(d => d.speaker))];
      const who = sp => (speakers.indexOf(sp) === 1 ? "b" : "a");
      const B = speakers[1];
      frame(`<section class="sheet stack">
        <div class="row spread"><div class="row">${canSpeak() ? `<button class="play" data-dlg aria-label="شغّل الحوار">${icon("play")}</button><button class="btn sm quiet" data-dlg="slow">${icon("slow")} ببطء</button>` : ""}</div>
          ${B ? `<button class="btn sm" data-hideb>${hideB ? "أظهر" : "مثّل دور"} <span class="en">${esc(B)}</span></button>` : ""}</div>
        ${hideB ? `<div class="note info small">أنت <span class="en">${esc(B)}</span>: قل سطورك بصوت عالٍ قبل أن تكشفها. اضغط على السطر المخفي لكشفه.</div>` : ""}
        <div class="dlg">${L.dialogue.map((d, i) => `<div class="line ${who(d.speaker)}" data-line="${i}">
          <span class="who en">${esc(d.speaker)}</span>
          <div>${hideB && d.speaker === B ? `<button class="btn sm quiet" data-reveal="${i}" style="filter:blur(0)">${esc(d.ar)} — اكشف</button><div class="en" hidden id="rv${i}">${esc(d.en)}</div>` : `<div class="row" style="gap:8px;flex-wrap:nowrap"><span class="en grow" style="font-size:17px">${esc(d.en)}</span>${playBtn(say(d.en, who(d.speaker)))}</div>${showAr ? `<div class="faint small">${mix(d.ar)}</div>` : ""}`}</div>
        </div>`).join("")}</div></section>`);
    } else if (s === "grammar") {
      const g = L.grammar;
      frame(`<section class="sheet stack">
        <h2 style="margin:0">${mix(g.title.ar)}</h2><span class="en faint" style="margin-top:-10px">${esc(g.title.en)}</span>
        <p style="font-size:17px">${mix(g.explanation?.ar || "")}</p>
        ${g.explanation?.en ? `<details><summary class="small">الشرح بالإنجليزية</summary><p class="en small muted">${esc(g.explanation.en)}</p></details>` : ""}
        ${g.table ? `<div class="scroll"><table class="g en"><thead><tr>${g.table.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${g.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
        ${g.rules?.length ? `<h3>القواعد</h3><ul class="list">${g.rules.map(r => `<li class="mist"><span>${mix(r.ar)}</span><span class="en small faint">${esc(r.en)}</span></li>`).join("")}</ul>` : ""}
        ${g.examples?.length ? `<h3>أمثلة</h3><div class="list">${g.examples.map(x => `<div class="row" style="gap:10px;flex-wrap:nowrap">${playBtn(say(x.en))}<span><span class="en">${esc(x.en)}</span><br><span class="small faint">${mix(x.ar)}</span></span></div>`).join("")}</div>` : ""}
        ${g.arabicNote ? `<div class="note"><b>للمتحدث بالعربية:</b> ${mix(g.arabicNote)}</div>` : ""}
        ${g.mistakes?.length ? `<h3>أخطاء شائعة</h3><div class="list">${g.mistakes.map(m => `<div class="mist"><span class="en"><span class="wrong">${esc(m.wrong)}</span> → <span class="right">${esc(m.right)}</span></span><span class="small muted">${mix(m.why)}</span></div>`).join("")}</div>` : ""}
      </section>`);
    } else if (s === "practice") {
      frame(`<div id="runner"></div>`, { nav: false });
      runner = new Runner(root.querySelector("#runner"), lessonItems(entry), {
        lc,
        onQuit: () => { runner = null; step = Math.max(0, step - 1); draw(); },
        onFinish: r => {
          runner = null;
          result = r;
          const vocabIds = (L.vocab || []).map(v => v.id);
          const before = get().lessons[L.id];
          completeLesson(L.id, r.score, vocabIds);
          const firstMastery = r.score >= 0.8 && !before?.mastered;
          addXp(XP.lesson + r.correct * XP.answer + (firstMastery ? XP.mastery : 0));
          result.xp = XP.lesson + r.correct * XP.answer + (firstMastery ? XP.mastery : 0);
          step++;
          draw();
        }
      });
    } else if (s === "speak") {
      frame(`<section class="sheet stack">
        <p class="muted">${canListen() ? "استمع إلى الجملة ثم اضغط الميكروفون وقلها. ستظهر الكلمات التي التُقطت بوضوح باللون الأخضر." : "استمع إلى الجملة ثم قلها بصوت عالٍ وقيّم نفسك. التعرف على الكلام غير متاح في هذا المتصفح."}</p>
        <div class="list">${L.speaking.map((t, i) => `<div class="mist" style="gap:8px">
          <div class="row" style="flex-wrap:nowrap;gap:10px">${playBtn(say(t))}<span class="en grow" style="font-size:18px">${esc(t)}</span>
          ${canListen() ? `<button class="play sm" data-mic="${i}" aria-label="سجّل" style="background:var(--ink)">${icon("mic")}</button>` : `<span class="row" style="gap:4px"><button class="btn sm" data-self="${i}" data-ok="1">نطقتها</button><button class="btn sm quiet" data-self="${i}" data-ok="0">صعبة</button></span>`}</div>
          <div id="sp${i}" class="small en" aria-live="polite"></div></div>`).join("")}</div>
      </section>`);
    } else if (s === "write") {
      const w = L.writing;
      const prev = get().writings.find(x => x.lessonId === L.id);
      frame(`<section class="sheet stack">
        <h2 style="margin:0">${mix(w.prompt.ar)}</h2><span class="en faint">${esc(w.prompt.en)}</span>
        ${w.checklist?.length ? `<ul class="list">${w.checklist.map(c => `<li class="small">☐ ${mix(c.ar)} <span class="en faint">${esc(c.en)}</span></li>`).join("")}</ul>` : ""}
        <textarea class="field en" id="wr" rows="6" placeholder="Write here…" spellcheck="false">${esc(prev?.text || "")}</textarea>
        <div class="row spread small"><span class="faint" id="wc"></span><span class="row"><button class="btn sm" data-wcheck>${icon("check")} دقّق كتابتي</button>${aiReady() ? `<button class="btn sm" data-wai>${icon("spark")} تصحيح المعلم الذكي</button>` : ""}</span></div>
        <div id="wout" class="stack"></div>
        <details><summary class="small">نموذج إجابة</summary><p class="en" style="margin-top:8px;white-space:pre-line">${esc(w.model)}</p></details>
      </section>`);
      const ta = root.querySelector("#wr"), wc = root.querySelector("#wc");
      const upd = () => { const n = countWords(ta.value); wc.textContent = `${num(n)} كلمة${w.minWords ? ` · المطلوب ${num(w.minWords)} على الأقل` : ""}`; };
      ta.addEventListener("input", upd); upd();
    } else if (s === "done") {
      const rec = get().lessons[L.id];
      if (!rec && !result) {
        frame(`<section class="sheet stack"><h2>بقيت التمارين</h2><p class="muted">نتيجة الدرس تُحسب من التمارين. أكملها لتسجيل الدرس وإضافة كلماته إلى المراجعة.</p><div><button class="btn lvl" data-jump="practice">إلى التمارين</button></div></section>`, { nav: false });
        return;
      }
      const sc = result ? result.score : rec?.best || 0;
      const mastered = sc >= 0.8;
      const nx = nextLesson(get());
      frame(`<section class="sheet stack" style="text-align:center;justify-items:center">
        <div class="hero-code num" style="font-size:72px">${pct(sc)}</div>
        <h2>${mastered ? "أتقنت هذا الدرس" : "أنجزت الدرس، والإتقان يحتاج ٨٠٪"}</h2>
        <p class="muted" style="max-width:52ch">${mastered ? "انتقلت كلمات الدرس إلى المراجعة المتباعدة، وستعود إليك قبل أن تنساها." : "أعد التمارين: الأسئلة التي أخطأت فيها محفوظة في «أخطائي»، وستتدرب عليها حتى تثبت."}</p>
        ${result ? `<div class="row" style="justify-content:center"><span class="chip num">${num(result.correct)} / ${num(result.total)} من المحاولة الأولى</span>${result.xp ? `<span class="chip num">+${num(result.xp)} نقطة</span>` : ""}${L.vocab?.length ? `<span class="chip">${num(L.vocab.length)} كلمة للمراجعة</span>` : ""}</div>` : ""}
        <div class="row" style="justify-content:center;margin-top:8px">
          ${!mastered ? `<button class="btn" data-jump="practice">أعد التمارين</button>` : ""}
          ${nx && nx.lesson.id !== L.id ? `<a class="btn lvl" href="#lesson-${nx.lesson.id}">الدرس التالي: ${esc(nx.lesson.title.ar)} ${icon("fwd")}</a>` : `<a class="btn lvl" href="#course">المنهج</a>`}
        </div></section>`, { nav: false });
    }
  }

  function playDialogue(slow) {
    const speakers = [...new Set(L.dialogue.map(d => d.speaker))];
    const lines = L.dialogue.map(d => ({ text: d.en, who: speakers.indexOf(d.speaker) === 1 ? "b" : "a" }));
    const btn = root.querySelector("[data-dlg]");
    btn && btn.classList.add("on");
    const mark = i => root.querySelectorAll(".line").forEach((el, k) => el.classList.toggle("speaking", k === i));
    speak(lines, { rate: st().rate * (slow ? 0.75 : 1), accent: st().accent, id: "dlg", onLine: mark, onEnd: () => { btn && btn.classList.remove("on"); mark(-1); } });
  }

  async function aiWriting() {
    const ta = root.querySelector("#wr"), out = root.querySelector("#wout");
    const text = ta.value.trim();
    if (countWords(text) < 5) { toast("اكتب خمس كلمات على الأقل"); return; }
    out.innerHTML = `<div class="skeleton" style="height:80px"></div>`;
    try {
      const f = await writingFeedback(text, { level: entry.level.id === "F" ? "A1" : entry.level.id, task: L.writing.prompt.en });
      saveWriting(text, f);
      out.innerHTML = feedbackHtml(f);
      addXp(XP.writing);
    } catch (e) { out.innerHTML = `<div class="note">${esc(aiError(e))}</div>`; }
  }
  function saveWriting(text, ai) {
    update(s => {
      s.writings = [{ lessonId: L.id, text, at: Date.now(), level: entry.level.id, ai: ai || null, issues: checkWriting(text).filter(x => !x.info).length }, ...s.writings.filter(w => w.lessonId !== L.id)].slice(0, 40);
    }, { silent: true });
  }

  const onClick = e => {
    const t = e.target.closest("button,[data-step]");
    if (!t) return;
    const d = t.dataset;
    if (d.step != null) { if (runner) { runner.destroy(); runner = null; } step = +d.step; draw(); window.scrollTo({ top: 0 }); return; }
    if (d.go) { step = Math.max(0, Math.min(steps.length - 1, step + +d.go)); draw(); window.scrollTo({ top: 0 }); return; }
    if (d.jump) { if (runner) { runner.destroy(); runner = null; } step = steps.indexOf(d.jump); draw(); return; }
    if (d.say) { const x = sayMap.get(d.say); t.classList.add("on"); speak(x.text, { rate: st().rate, accent: st().accent, id: d.say, onEnd: () => t.classList.remove("on") }); return; }
    if (d.allwords != null) { speak(L.vocab.map(v => ({ text: v.say || v.word, who: "n" })), { rate: st().rate * 0.95, accent: st().accent, id: "all" }); return; }
    if (d.dlg != null) return playDialogue(d.dlg === "slow");
    if (d.hideb != null) { hideB = !hideB; draw(); return; }
    if (d.reveal != null) { t.hidden = true; root.querySelector("#rv" + d.reveal).hidden = false; return; }
    if (d.self != null) {
      const ok = d.ok === "1";
      recordAnswer("speaking", ok);
      root.querySelector("#sp" + d.self).innerHTML = ok ? '<span class="right">أحسنت</span>' : '<span class="faint">كرّرها بعد الاستماع مرة أخرى ببطء</span>';
      return;
    }
    if (d.mic != null) {
      const i = +d.mic, target = L.speaking[i], out = root.querySelector("#sp" + i);
      if (stopMic) { stopMic(); stopMic = null; t.classList.remove("on"); return; }
      stopSpeaking();
      let heard = "";
      t.classList.add("on");
      out.innerHTML = '<span class="faint">أستمع…</span>';
      stopMic = listen({
        onPartial: x => { out.textContent = heard + " " + x; },
        onFinal: x => { heard = (heard + " " + x).trim(); out.textContent = heard; },
        onError: code => { out.innerHTML = `<span class="faint">${code === "not_granted" || code === "not-allowed" ? "لم يُسمح بالميكروفون. يمكنك تقييم نفسك بدلًا من ذلك." : "تعذّر التسجيل، حاول مجددًا."}</span>`; },
        onEnd: () => {
          t.classList.remove("on"); stopMic = null;
          if (!heard) return;
          const r = compareSpeech(heard, target);
          recordAnswer("speaking", r.score >= 0.75);
          out.innerHTML = `<div>${speechMarks(r, target)}</div><div class="faint" dir="rtl">${r.score >= 0.9 ? "ممتاز، نطق واضح" : r.score >= 0.75 ? "جيد جدًا، انتبه للكلمات الحمراء" : "حاول مرة أخرى ببطء، وركّز على الكلمات الحمراء"} · سمعنا: <span class="en">${esc(heard)}</span></div>`;
        }
      });
      return;
    }
    if (d.wcheck != null) {
      const text = root.querySelector("#wr").value;
      const out = root.querySelector("#wout");
      if (!text.trim()) return;
      const issues = checkWriting(text), stats = textStats(text);
      const min = L.writing.minWords || 0;
      saveWriting(text);
      recordAnswer("writing", issues.filter(x => !x.info).length <= Math.max(1, Math.floor(stats.words / 40)));
      out.innerHTML = `${min && stats.words < min ? `<div class="note">النص أقصر من المطلوب (${num(stats.words)} من ${num(min)} كلمة).</div>` : ""}
        ${issues.length ? `<div class="issues">${issues.map(issueHtml).join("")}</div>` : `<div class="fb ok"><b>لم نجد أخطاء شائعة</b><span class="small">المدقق يكشف أخطاء العرب الشائعة فقط؛ للتصحيح الكامل استخدم المعلم الذكي إن كان متاحًا.</span></div>`}
        <p class="small faint">${num(stats.words)} كلمة · ${num(stats.unique)} كلمة مختلفة · متوسط الجملة ${num(Math.round(stats.avgSentence))} كلمة</p>`;
      return;
    }
    if (d.wai != null) return aiWriting();
  };
  root.addEventListener("click", onClick);
  draw();
  return () => { root.removeEventListener("click", onClick); if (runner) runner.destroy(); if (stopMic) stopMic(); stopSpeaking(); };
}

export function issueHtml(x) {
  return `<div class="issue ${x.info ? "info" : ""}"><b>${esc(x.title)}</b>
    <span class="en small">«${esc(x.match)}»${x.fix ? ` → <span class="right">${esc(x.fix)}</span>` : ""}</span>
    <span class="small muted">${mix(x.why)}</span></div>`;
}

export function feedbackHtml(f) {
  const lab = { task: "إنجاز المهمة", grammar: "القواعد", vocabulary: "المفردات", organisation: "التنظيم" };
  return `<div class="sheet stack" style="background:var(--sheet2)">
    <div class="row spread"><h3 style="margin:0">${icon("spark")} تقييم المعلم الذكي</h3>${f.cefr ? `<span class="lv" style="--lc:var(--${f.cefr})">${f.cefr}</span>` : ""}</div>
    ${f.summary ? `<p>${esc(f.summary)}</p>` : ""}
    <div class="stack" style="gap:6px">${Object.entries(f.scores).map(([k, v]) => `<div class="score"><span>${lab[k]}</span><div class="bar"><i style="width:${v * 20}%;background:var(--ok)"></i></div><span class="num">${num(v)}/٥</span></div>`).join("")}</div>
    ${f.corrections.length ? `<h3>التصحيحات</h3><div class="list">${f.corrections.map(c => `<div class="mist"><span class="en"><span class="wrong">${esc(c.wrong)}</span> → <span class="right">${esc(c.right)}</span></span><span class="small muted">${mix(c.why)}</span></div>`).join("")}</div>` : ""}
    ${f.improved ? `<details><summary>نسختك بمستوى أعلى</summary><p class="en" style="margin-top:8px">${esc(f.improved)}</p></details>` : ""}
    ${f.next ? `<div class="note info small"><b>الخطوة التالية:</b> ${esc(f.next)}</div>` : ""}
    <p class="tiny faint">تقييم آلي إرشادي، وليس درجة امتحان رسمية.</p></div>`;
}

// ---------------- unit checkpoint ----------------
function renderCheck(root, ctx) {
  const u = C.units.get(ctx.arg);
  if (!u) { root.innerHTML = `<div class="sheet"><h2>الوحدة غير موجودة</h2></div>`; return; }
  const { unit: U, level: Lv } = u;
  const lc = lvVar(Lv.id);
  let runner = null;
  const intro = () => {
    const ck = get().checks[U.id];
    root.innerHTML = `<div style="--lc:${lc}">${backLink("#course", "المنهج")}
      <h1>اختبار الوحدة: ${esc(U.title.ar)}</h1>
      <section class="sheet stack">
        <p>أسئلة مختارة من دروس الوحدة (${U.lessons.map(l => esc(l.title.ar)).join("، ")}). لا تظهر الإجابات الصحيحة إلا بعد كل سؤال، ولا تُعاد الأسئلة الخاطئة.</p>
        <p class="muted small">النجاح بنسبة ٨٠٪ يثبت إتقانك للوحدة، ويفتح الدروس التالية حتى لو لم تدرس دروس هذه الوحدة.</p>
        ${ck ? `<div class="note info small">أفضل نتيجة سابقة: ${pct(ck.best)}${ck.passedAt ? " (ناجح)" : ""}</div>` : ""}
        <div><button class="btn lvl" data-start>ابدأ الاختبار</button></div></section></div>`;
  };
  const start = () => {
    const items = [];
    for (const l of U.lessons) {
      const e = C.byId.get(l.id);
      const idx = l.exercises.map((_, k) => k);
      const per = U.lessons.length >= 3 ? 4 : 6;
      items.push(...lessonItems(e, shuffle(idx).slice(0, per)));
    }
    root.innerHTML = `<div style="--lc:${lc}"><h2>اختبار الوحدة: ${esc(U.title.ar)}</h2><div id="runner"></div></div>`;
    runner = new Runner(root.querySelector("#runner"), shuffle(items), {
      lc, requeue: false,
      onQuit: () => { runner = null; intro(); },
      onFinish: r => {
        runner = null;
        const before = get().checks[U.id]?.passedAt;
        passCheck(U.id, r.score, U.lessons.map(l => l.id));
        if (r.score >= 0.8 && !before) addXp(XP.check);
        const weak = U.lessons.filter(l => Object.entries(r.firstTry).some(([k, ok]) => !ok && k.startsWith(l.id + "#")));
        root.innerHTML = `<div style="--lc:${lc}"><section class="sheet stack" style="text-align:center;justify-items:center">
          <div class="hero-code num" style="font-size:72px">${pct(r.score)}</div>
          <h2>${r.score >= 0.8 ? "نجحت في اختبار الوحدة" : "لم تصل إلى ٨٠٪ بعد"}</h2>
          <p class="muted">${num(r.correct)} من ${num(r.total)} إجابة صحيحة.</p>
          ${weak.length ? `<div style="text-align:start;width:100%"><h3>راجع هذه الدروس</h3><div class="list">${weak.map(l => `<a class="item" href="#lesson-${l.id}"><span class="dot">${icon("course")}</span><span>${esc(l.title.ar)}</span><span>${icon("fwd")}</span></a>`).join("")}</div></div>` : ""}
          <div class="row"><button class="btn" data-start>أعد الاختبار</button><a class="btn lvl" href="#course">المنهج</a></div></section></div>`;
      }
    });
  };
  const onClick = e => { if (e.target.closest("[data-start]")) start(); };
  root.addEventListener("click", onClick);
  intro();
  return () => { root.removeEventListener("click", onClick); if (runner) runner.destroy(); };
}
