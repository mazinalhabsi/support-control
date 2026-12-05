// Adaptive tests on one IRT scale: the placement test and the level exit tests.
// Engine and item bank are the classic scripts lib/engine.js (TQ_ENGINE) and lib/bank.js (TQ_BANK).
import { esc, num, pct, icon, lvVar, LV_AR, CEFR, dayKey, SKILL_AR } from "../util.js";
import { C } from "../content.js";
import { get, update, addXp } from "../store.js";
import { speak, stopSpeaking, canSpeak } from "../caps.js";
import { backLink, lvName, XP } from "./common.js";

const E = window.TQ_ENGINE, BANK = window.TQ_BANK;
const RATE = { A1: 0.85, A2: 0.9, B1: 0.95, B2: 1, C1: 1, C2: 1.02 };
const SELF_AR = {
  zero: ["لا أعرف شيئًا تقريبًا", "أعرف بعض الكلمات المتفرقة"],
  basic: ["أفهم جملًا بسيطة", "أعرّف بنفسي وأسأل أسئلة قصيرة"],
  everyday: ["أتدبّر مواقفي اليومية", "التسوق والسفر والحديث البسيط عن الماضي والمستقبل"],
  confident: ["أتحدث بثقة في معظم المواضيع", "أتابع الأخبار والأفلام بجهد معقول"],
  advanced: ["أستخدمها في العمل أو الجامعة", "أقرأ نصوصًا متخصصة وأكتب تقارير"]
};

/** Exit threshold on θ: passing level X means θ is above X's upper cut (C2: inside C2). */
const thresholdFor = lv => { const i = CEFR.indexOf(lv); return i >= 5 ? E.CUTS[4] : E.CUTS[i]; };

export function render(root, ctx) {
  const exitLv = ctx.name === "exit" ? ctx.arg : null;
  if (exitLv && !CEFR.includes(exitLv)) { root.innerHTML = `<div class="sheet"><h2>هذا المستوى لا يملك اختبار نهاية</h2><p class="muted">أكمل دروس الأساس ثم انتقل إلى A1.</p><a class="btn" href="#course">المنهج</a></div>`; return; }
  const lc = exitLv ? lvVar(exitLv) : "var(--ink)";
  let session = null, unit = null, idx = 0, sel = null, t0 = 0, plays = 0, self = null, listening = canSpeak();
  let thr = exitLv ? thresholdFor(exitLv) : null;

  function intro() {
    const firstRun = !get().profile;
    root.innerHTML = `<div style="--lc:${lc}">${firstRun ? backLink("#welcome", "رجوع") : backLink("#course", "المنهج")}
      <h1>${exitLv ? `اختبار نهاية المستوى ${lvName(exitLv)}` : "اختبار تحديد المستوى"}</h1>
      <section class="sheet stack">
        <p>${exitLv ? `اختبار تكيّفي من ١٢ إلى ٣٠ سؤالًا في القواعد والمفردات والقراءة${listening ? " والاستماع" : ""}. ينجح من يثبت أن مستواه تجاوز <b class="en">${exitLv}</b> باحتمال ٩٠٪ على الأقل، فيُفتح المستوى التالي ويُسجَّل في جوازك اللغوي.` : `اختبار تكيّفي: يختار كل سؤال بحسب إجاباتك السابقة، فيقيس مستواك من A1 إلى C2 في ١٤ إلى ٣٤ سؤالًا (١٥ دقيقة تقريبًا).`}</p>
        <ul class="small muted" style="margin:0;padding-inline-start:20px"><li>لا تخمّن: زر «لا أعرف» يعطي نتيجة أدق من التخمين.</li><li>لا قاموس ولا ترجمة. لا يوجد وقت محدد، لكن الإجابات السريعة جدًا تُرصد.</li>${listening ? "<li>أسئلة الاستماع تُشغّل مرتين كحدّ أقصى. استخدم سماعات إن أمكن.</li>" : ""}</ul>
        ${!exitLv ? `<h3 style="margin-top:6px">كيف تصف إنجليزيتك الآن؟</h3><div class="opts">${E.SELF.map(x => `<button class="opt ar ${self === x.id ? "sel" : ""}" data-self="${x.id}"><span><b>${SELF_AR[x.id][0]}</b><br><span class="small muted">${SELF_AR[x.id][1]}</span></span></button>`).join("")}</div>` : ""}
        ${canSpeak() ? `<label class="row small"><input type="checkbox" id="lis" ${listening ? "checked" : ""}> تضمين أسئلة الاستماع (تحتاج صوتًا)</label>` : `<div class="note small">لا يتوفر صوت إنجليزي في هذا المتصفح، لذلك لن يقيس الاختبار الاستماع.</div>`}
        <div><button class="btn ${exitLv ? "lvl" : "primary"}" data-begin ${!exitLv && !self ? "disabled" : ""}>ابدأ الاختبار</button></div>
      </section></div>`;
  }

  function begin() {
    const prior = exitLv ? thr : (E.SELF.find(x => x.id === self) || E.SELF[2]).theta;
    session = new E.Session(BANK, { priorMean: prior, listening, ...(exitLv ? { minItems: 12, maxItems: 30 } : {}) });
    nextUnit();
  }
  const pAbove = () => {
    const pr = session.est.probs;
    if (!exitLv) return null;
    const i = CEFR.indexOf(exitLv);
    return i >= 5 ? pr.C2 : CEFR.slice(i + 1).reduce((a, l) => a + pr[l], 0);
  };
  function exitDecided() {
    if (!exitLv) return false;
    const n = session.responses.length, p = pAbove();
    return n >= 12 && (p >= 0.9 || p <= 0.1);
  }
  function nextUnit() {
    unit = exitDecided() ? null : session.next();
    idx = 0; plays = 0; sel = null;
    if (!unit) return finish();
    draw();
  }

  function draw() {
    const it = unit.items[idx];
    const passage = unit.skill === "reading" ? `<div class="sheet" style="background:var(--sheet2);max-height:46vh;overflow:auto"><h3 class="en">${esc(unit.title || "")}</h3><div class="en para" style="font-size:16px">${esc(unit.text).replace(/\n/g, "<br>")}</div></div>` : "";
    const audio = unit.skill === "listening" ? `<div class="row"><button class="play" data-listen ${plays >= 2 ? "disabled" : ""} aria-label="استمع">${icon("play")}</button><span class="small muted">${plays >= 2 ? "استمعت مرتين" : plays ? "يمكنك الاستماع مرة أخرى" : "استمع إلى المقطع"}</span></div>${unit.items.length > 1 ? `<span class="small faint">السؤال ${num(idx + 1)} من ${num(unit.items.length)} عن المقطع نفسه</span>` : ""}` : "";
    root.innerHTML = `<div style="--lc:${lc}">
      <div class="row" style="gap:12px;margin-bottom:12px"><span class="chip">${SKILL_AR[unit.skill] || ""}</span><div class="bar grow"><i style="width:${session.progress() * 100}%"></i></div><span class="tiny faint num">${num(session.responses.length + 1)}</span></div>
      <section class="sheet ex">${passage}${audio}
        <div class="prompt en" id="stem">${esc(it.stem)}</div>
        <div class="opts">${it.shown.map((o, k) => `<button class="opt ${sel === k ? "sel" : ""}" data-opt="${k}"><kbd>${k + 1}</kbd><span>${esc(o)}</span></button>`).join("")}</div>
        <div class="exfoot"><button class="btn quiet" data-dk>لا أعرف</button><button class="btn primary" data-ok ${sel == null ? "disabled" : ""}>التالي</button></div>
      </section>
      <p class="tiny faint" style="margin-top:10px">${exitLv ? "" : "نتيجتك تحدد نقطة البداية فقط، ويمكنك إعادة الاختبار متى شئت."}</p></div>`;
    t0 = performance.now();
  }
  function choose(k) {
    sel = k;
    root.querySelectorAll("[data-opt]").forEach(b => b.classList.toggle("sel", +b.dataset.opt === k));
    root.querySelector("[data-ok]").disabled = false;
  }
  function answer(choice) {
    stopSpeaking();
    session.answer(unit.items[idx], choice, Math.round(performance.now() - t0));
    sel = null;
    if (++idx < unit.items.length) draw(); else nextUnit();
    window.scrollTo({ top: 0 });
  }
  function listen() {
    if (plays >= 2) return;
    plays++;
    const btn = root.querySelector("[data-listen]");
    btn.classList.add("on");
    speak(unit.script.map(([who, text]) => ({ who, text })), { rate: RATE[unit.lvl] || 1, accent: get().settings.accent, id: "test", onEnd: () => { btn.classList.remove("on"); if (plays >= 2) btn.disabled = true; } });
  }

  function finish() {
    stopSpeaking();
    const r = session.result();
    const date = dayKey();
    if (exitLv) {
      const passed = r.theta >= thr && (pAbove() >= 0.5);
      update(s => {
        const prev = s.exits[exitLv];
        s.exits[exitLv] = { theta: +r.theta.toFixed(3), se: +r.se.toFixed(3), passed: passed || !!prev?.passed, date, last: passed ? "pass" : "fail" };
      });
      addXp(XP.test);
      const nextLv = CEFR[CEFR.indexOf(exitLv) + 1];
      root.innerHTML = `<div style="--lc:${lc}"><section class="sheet stack" style="text-align:center;justify-items:center">
        <div class="hero-code en">${r.level}</div>
        <h2>${passed ? `اجتزت اختبار نهاية ${lvName(exitLv)}` : `لم تتجاوز ${lvName(exitLv)} بعد`}</h2>
        <p class="muted" style="max-width:56ch">${passed ? (nextLv ? `فُتح المستوى <b class="en">${nextLv}</b> وسُجّل الإنجاز في جوازك اللغوي.` : "أثبتّ مستوى الإتقان C2 على مقياس طلاقة.") : `تقديرك الحالي <b class="en">${r.level}</b>. احتمال أنك تجاوزت ${lvName(exitLv)}: ${pct(pAbove())}. راجع الدروس المقترحة ثم أعد الاختبار.`}</p>
        ${skillsHtml(r)}
        ${!passed && r.review.length ? reviewHtml(r) : ""}
        <div class="row"><a class="btn" href="#course">المنهج</a>${passed && nextLv ? `<a class="btn lvl" style="--lc:${lvVar(nextLv)}" href="#course">ابدأ ${nextLv}</a>` : `<button class="btn" data-again>أعد الاختبار</button>`}</div>
        <p class="tiny faint">مقياس طلاقة تجريبي لم يُعايَر بعد على عينة كبيرة؛ النتيجة دليل تعلّم وليست شهادة رسمية.</p>
      </section></div>`;
      return;
    }
    // placement: start unit inside the level from where in the band θ sits
    // a learner far below the A1 centre starts with the Foundations track (alphabet, sounds, first words)
    const startLv = r.level === "A1" && !r.mastered && r.theta < -2.6 ? "F" : r.level;
    const lvl = C.levels.find(l => l.id === startLv);
    const k = startLv === "F" || r.within < 0.5 ? 0 : Math.min(lvl.units.length - 1, Math.floor(r.within * lvl.units.length * 0.75));
    const firstRun = !get().profile;
    update(s => {
      s.placement = { level: startLv, measuredLevel: r.level, mastered: r.mastered, theta: +r.theta.toFixed(3), se: +r.se.toFixed(3), probs: r.probs, date, startUnit: k, confidence: +r.confidence.toFixed(3) };
      if (s.profile) s.profile.startMode = "placed";
    });
    if (!firstRun) addXp(XP.test);
    const max = Math.max(...Object.values(r.probs));
    const borderline = r.confidence < 0.6;
    const U = lvl.units[k];
    root.innerHTML = `<div style="--lc:${lvVar(r.level)}"><section class="sheet stack">
      <div class="row" style="gap:20px"><div class="hero-code en">${r.level}</div>
        <div class="grow"><h2 style="margin:0">مستواك: ${LV_AR[r.level]}</h2><p class="muted" style="margin:4px 0 0">${r.mastered ? `أثبتّ إتقان <b class="en">${r.mastered}</b>. ` : ""}${esc(C.levels.find(l => l.id === r.level).description.ar)}</p></div></div>
      <div class="row" style="align-items:end;gap:8px;height:120px" role="img" aria-label="احتمال كل مستوى">
        ${CEFR.map(l => `<div style="flex:1;display:grid;gap:4px;justify-items:center"><span class="tiny num faint">${r.probs[l] >= 0.01 ? pct(r.probs[l]) : ""}</span><i style="display:block;width:100%;height:${Math.max(3, (r.probs[l] / max) * 80)}px;border-radius:8px;background:${lvVar(l)};opacity:${l === r.level ? 1 : 0.35}"></i><b class="en small" style="color:${lvVar(l)}">${l}</b></div>`).join("")}
      </div>
      <p class="small faint">بعد ${num(r.n)} سؤالًا (${num(r.correct)} صحيحة). ثقة التقدير: ${pct(r.confidence)}.</p>
      ${borderline ? `<div class="note small">نتيجتك على الحدّ بين <b class="en">${r.level}</b> و<b class="en">${esc(r.runnerUp[0])}</b>. ابدأ بالمقترح، واختبار الوحدة يتيح لك تجاوز ما تعرفه بسرعة.</div>` : ""}
      ${r.rapidShare > 0.2 ? `<div class="note small">أجبت عن ${pct(r.rapidShare)} من الأسئلة بسرعة كبيرة جدًا؛ قد لا تعكس النتيجة مستواك. أعد الاختبار بتأنٍّ.</div>` : ""}
      ${skillsHtml(r)}
      <div class="note info">نقطة البداية: ${startLv === "F" ? "<b>مسار الأساس</b> (الحروف والأصوات وأول الكلمات)، ثم A1 مباشرة" : `<b class="en">${r.level}</b>`} · الوحدة ${num(k + 1)}: <b>${esc(U.title.ar)}</b>. الوحدات السابقة في المستوى مفتوحة لك، واختبار كل وحدة يتيح تجاوزها.</div>
      ${r.review.length ? reviewHtml(r) : ""}
      <div class="row"><a class="btn lvl" href="${firstRun ? "#welcome" : `#lesson-${U.lessons[0].id}`}">${firstRun ? "أكمل الإعداد" : "ابدأ التعلم"} ${icon("fwd")}</a>${firstRun ? "" : '<a class="btn" href="#today">اليوم</a>'}</div>
      <p class="tiny faint">الاختبار تجريبي: صعوبة الأسئلة مقدّرة من خبير ولم تُعايَر بعد على متعلمين حقيقيين، فالنتيجة توجيهية لاختيار نقطة البداية وليست شهادة. θ = <span class="en">${r.theta.toFixed(2)}</span>، الخطأ المعياري <span class="en">${r.se.toFixed(2)}</span>.</p>
    </section></div>`;
  }

  function skillsHtml(r) {
    const sk = Object.entries(r.skills).filter(([, v]) => v);
    if (!sk.length) return "";
    return `<div style="width:100%;text-align:start"><h3>المهارات</h3><div class="stack" style="gap:6px">${sk.map(([k, v]) => `<div class="score"><span>${SKILL_AR[k]}</span><div class="bar"><i style="width:${(v.correct / v.n) * 100}%;background:${lvVar(v.level)}"></i></div><span class="en small" style="color:${lvVar(v.level)};font-weight:700">${v.level}${v.reliable ? "" : "?"}</span></div>`).join("")}</div><p class="tiny faint">علامة ؟ تعني أن عدد الأسئلة في المهارة قليل والتقدير تقريبي.</p></div>`;
  }
  function reviewHtml(r) {
    const rows = r.review.map(x => C.byId.get(x.lesson)).filter(Boolean).slice(0, 6);
    if (!rows.length) return "";
    return `<div style="width:100%;text-align:start"><h3>دروس ننصح بمراجعتها</h3><div class="list">${rows.map(e => `<a class="item" href="#lesson-${e.lesson.id}"><span class="lv" style="--lc:${lvVar(e.level.id)}">${lvName(e.level.id)}</span><span>${esc(e.lesson.title.ar)}</span><span>${icon("fwd")}</span></a>`).join("")}</div></div>`;
  }

  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.self) { self = d.self; intro(); }
    else if (d.begin != null) begin();
    else if (d.opt != null) choose(+d.opt);
    else if (d.ok != null && sel != null) answer(sel);
    else if (d.dk != null) answer(-1);
    else if (d.listen != null) listen();
    else if (d.again != null) { session = null; intro(); }
  };
  const onChange = e => { if (e.target.id === "lis") listening = e.target.checked; };
  const onKey = e => {
    if (!session || !unit || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = { "1": 0, "2": 1, "3": 2, "4": 3, "١": 0, "٢": 1, "٣": 2, "٤": 3 }[e.key];
    if (n != null) choose(n);
    else if (e.key === "Enter" && sel != null) { e.preventDefault(); answer(sel); }
  };
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  document.addEventListener("keydown", onKey);
  intro();
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("change", onChange); document.removeEventListener("keydown", onKey); stopSpeaking(); };
}
