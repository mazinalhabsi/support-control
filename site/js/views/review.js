// Spaced review (FSRS), the practice hub (skills profile, mixed drills) and "my mistakes".
import { esc, num, pct, icon, lvVar, shuffle, SKILL_AR, matchText, toast } from "../util.js";
import { C } from "../content.js";
import { get, reviewCard, addXp } from "../store.js";
import { isDue, isMastered, preview } from "../srs.js";
import { speak, canSpeak } from "../caps.js";
import { Runner } from "../exercise.js";
import { lessonItems, XP, lvName } from "./common.js";

export function dueCount(s = get()) {
  const now = Date.now();
  let n = 0;
  for (const [id, c] of Object.entries(s.srs)) if (C.vocab.has(id) && isDue(c, now)) n++;
  return n;
}

const days = d => d < 1 ? `${num(Math.max(1, Math.round(d * 24 * 60)))} د` : d < 30 ? `${num(Math.round(d))} ي` : d < 365 ? `${num(Math.round(d / 30))} ش` : `${num(+(d / 365).toFixed(1))} س`;

export function render(root, ctx) {
  if (ctx.name === "practice") return renderPractice(root, ctx);
  if (ctx.name === "mistakes") return renderMistakes(root, ctx);
  const s = get();
  const now = Date.now();
  const all = Object.entries(s.srs).filter(([id]) => C.vocab.has(id));
  let queue = all.filter(([, c]) => isDue(c, now)).sort((a, b) => a[1].due - b[1].due).slice(0, 60).map(([id]) => id);
  let extra = false;
  let i = 0, revealed = false, typed = "", verdict = null, doneN = 0, again = 0;

  const summary = () => {
    const mastered = all.filter(([, c]) => isMastered(c)).length;
    const nextDue = all.filter(([, c]) => !isDue(c, Date.now())).map(([, c]) => c.due).sort((a, b) => a - b)[0];
    root.innerHTML = `<h1>المراجعة</h1>
      <section class="sheet stack">
        ${doneN ? `<h2>أنهيت المراجعة: ${num(doneN)} بطاقة</h2>` : all.length ? `<h2>لا توجد كلمات مستحقة الآن</h2>` : `<h2>لم تضف كلمات بعد</h2><p class="muted">كلمات كل درس تُنهيه تدخل هنا تلقائيًا، وتعود إليك في الوقت المناسب قبل أن تنساها.</p>`}
        <div class="grid3">
          <div class="stat"><b class="num">${num(all.length)}</b><span>كلمة في ذاكرتك</span></div>
          <div class="stat"><b class="num">${num(mastered)}</b><span>كلمة راسخة (٢١ يومًا فأكثر)</span></div>
          <div class="stat"><b class="num">${nextDue ? days((nextDue - Date.now()) / 864e5) : "—"}</b><span>حتى المراجعة التالية</span></div>
        </div>
        <p class="small faint">نستخدم خوارزمية FSRS: كل بطاقة تعود عندما تنخفض احتمالية تذكرك لها إلى ٩٠٪ تقريبًا، فتراجع أقل وتتذكر أكثر.</p>
        ${all.length ? `<div><button class="btn" data-extra>${icon("review")} جولة إضافية (٢٠ كلمة عشوائية)</button></div>` : `<div><a class="btn primary" href="#course">ابدأ درسًا</a></div>`}
      </section>`;
  };

  const card = () => {
    const id = queue[i];
    if (!id) return summary();
    const v = C.vocab.get(id).item;
    const c = get().srs[id];
    const recall = !extra && c.reps >= 2; // older cards: produce the English word, not just recognise it
    const pv = preview(c);
    const lc = lvVar(C.vocab.get(id).level);
    root.innerHTML = `<div class="row spread"><h1 style="margin:0">المراجعة</h1><span class="chip num">${num(i + 1)} / ${num(queue.length)}</span></div>
      <div class="bar" style="margin:12px 0 18px;--lc:var(--ok)"><i style="width:${(i / queue.length) * 100}%"></i></div>
      <section class="sheet stack" style="--lc:${lc};text-align:center;justify-items:center;min-height:320px;align-content:center">
        <span class="lv" style="--lc:${lc}">${lvName(C.vocab.get(id).level)}</span>
        ${recall ? `<div class="prompt">${esc(v.ar)}</div><span class="faint small">اكتب الكلمة بالإنجليزية</span>
            <form id="rf" style="width:min(100%,360px)"><input class="field en" id="ri" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(typed)}" ${revealed ? "disabled" : ""} style="text-align:center"></form>`
          : `<div class="en" style="font:600 clamp(30px,6vw,44px)/1.2 var(--ui)">${esc(v.word)}</div>${v.ipa && get().settings.ipa ? `<span class="ipa en">${esc(v.ipa)}</span>` : ""}`}
        ${canSpeak() && (!recall || revealed) ? `<button class="play" data-play aria-label="استمع">${icon("play")}</button>` : ""}
        ${revealed ? `<div class="stack" style="gap:6px">
            ${recall ? `<div class="en" style="font:600 32px/1.2 var(--ui)">${esc(v.word)}</div>${verdict ? `<div class="${verdict.ok ? "right" : "wrong"}" style="text-decoration:none">${verdict.ok ? (verdict.close ? "صحيحة مع خطأ إملائي" : "صحيحة") : "ليست صحيحة"}</div>` : ""}` : `<div style="font-size:24px;font-weight:600">${esc(v.ar)}</div>`}
            ${v.example ? `<div class="en muted">${esc(v.example)}</div><div class="small faint">${esc(v.exampleAr || "")}</div>` : ""}</div>` : ""}
      </section>
      <div style="margin-top:16px">${revealed
        ? `<p class="small faint" style="text-align:center">كم كان التذكر سهلًا؟</p><div class="grid3" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
            ${[["نسيت", 1, "var(--bad)"], ["صعب", 2, "var(--warn)"], ["جيد", 3, "var(--ok)"], ["سهل", 4, "var(--B1)"]].map(([t, g, col]) => `<button class="btn" data-grade="${g}" style="flex-direction:column;height:auto;padding:8px 4px;border-color:${col}"><span>${t}</span><span class="tiny faint num">${days(pv[g - 1])}</span></button>`).join("")}</div>`
        : `<div class="row" style="justify-content:center"><button class="btn primary" data-reveal style="min-width:200px">${recall ? "تحقّق" : "اكشف المعنى"}</button></div>`}</div>`;
    const inp = root.querySelector("#ri");
    if (inp && !revealed) { inp.focus(); inp.addEventListener("input", () => { typed = inp.value; }); }
    if (!recall && !revealed && get().settings.sound !== false) play(v);
  };
  const play = v => speak(v.say || v.word, { rate: get().settings.rate, accent: get().settings.accent, id: "rv" });

  const reveal = () => {
    const id = queue[i];
    const v = C.vocab.get(id).item;
    const c = get().srs[id];
    if (!extra && c.reps >= 2) verdict = typed.trim() ? matchText(typed, [v.word]) : { ok: false };
    revealed = true;
    card();
    if (canSpeak()) play(v);
    const sugg = verdict ? (verdict.ok ? (verdict.close ? 2 : 3) : 1) : null;
    if (sugg) root.querySelector(`[data-grade="${sugg}"]`)?.focus();
  };
  const grade = g => {
    const id = queue[i];
    if (!extra) { reviewCard(id, g); addXp(XP.card); }
    if (g === 1) { again++; queue.push(id); }
    doneN++;
    i++; revealed = false; typed = ""; verdict = null;
    card();
  };

  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.reveal != null) reveal();
    else if (b.dataset.grade) grade(+b.dataset.grade);
    else if (b.dataset.play != null) play(C.vocab.get(queue[i]).item);
    else if (b.dataset.extra != null) { extra = true; queue = shuffle(all.map(([id]) => id)).slice(0, 20); i = 0; doneN = 0; card(); }
  };
  const onKey = e => {
    if (!queue[i] || e.ctrlKey || e.metaKey) return;
    const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
    if (!revealed && (e.key === "Enter" || (e.key === " " && !typing))) { e.preventDefault(); reveal(); }
    else if (revealed && /^[1-4١-٤]$/.test(e.key)) grade("1234١٢٣٤".indexOf(e.key) % 4 + 1);
    else if (revealed && e.key === "Enter" && document.activeElement?.dataset?.grade) { e.preventDefault(); grade(+document.activeElement.dataset.grade); }
  };
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  root.addEventListener("submit", e => e.preventDefault());
  if (queue.length) card(); else summary();
  return () => { root.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
}

// ---------------- practice hub ----------------
function renderPractice(root, ctx) {
  const s = get();
  const sk = Object.entries(s.skills);
  const mistakes = Object.keys(s.mistakes).length;
  const doneLessons = Object.keys(s.lessons).filter(id => C.byId.has(id) && !s.lessons[id].testedOut);
  let runner = null;
  root.innerHTML = `<h1>التدريب</h1>
    <section class="sheet stack" style="margin-bottom:16px">
      <h2 style="margin:0">ملف مهاراتك</h2>
      <p class="small muted" style="margin:0">الدقة من المحاولة الأولى في كل التمارين التي حللتها.</p>
      <div class="stack" style="gap:8px">${sk.map(([k, v]) => `<div class="score"><span>${SKILL_AR[k]}</span><div class="bar"><i style="width:${v.t ? (v.c / v.t) * 100 : 0}%;background:${v.t < 6 ? "var(--ink3)" : v.c / v.t >= 0.8 ? "var(--ok)" : v.c / v.t >= 0.6 ? "var(--warn)" : "var(--bad)"}"></i></div><span class="num small">${v.t ? pct(v.c / v.t) : "—"}</span></div>`).join("")}</div>
      <p class="tiny faint">المهارة التي أجبت فيها عن أقل من ستة أسئلة تظهر بالرمادي لأن تقديرها غير موثوق بعد.</p>
    </section>
    <div class="grid2">
      <a class="sheet" href="#mistakes" style="text-decoration:none;display:grid;gap:8px"><span class="row" style="gap:10px">${icon("practice")}<h2 style="margin:0">أخطائي</h2><span class="chip num">${num(mistakes)}</span></span><span class="muted small">كل سؤال أخطأت فيه يبقى هنا حتى تجيبه صحيحًا. هذا أسرع طريق لرفع دقتك.</span></a>
      <button class="sheet" data-mixed style="text-align:start;cursor:pointer;display:grid;gap:8px;font:inherit" ${doneLessons.length ? "" : "disabled"}><span class="row" style="gap:10px">${icon("spark")}<h2 style="margin:0">تمرين مختلط</h2></span><span class="muted small">${doneLessons.length ? `١٢ سؤالًا عشوائيًا من ${num(doneLessons.length)} درسًا أنهيتها، لتثبيت ما تعلمته على فترات متباعدة.` : "يتاح بعد إنهاء أول درس."}</span></button>
    </div>
    <h2 style="margin-top:24px">تدريب المهارات</h2>
    <div class="grid3">
      ${[["#talk", "talk", "التحدث", "محادثة بأدوار حقيقية"], ["#write", "write", "الكتابة", "تصحيح وتقييم مفصّل"], ["#pron", "pron", "النطق", "أصوات صعبة على العرب"], ["#library", "library", "القراءة والاستماع", "نصوص متدرجة مع أسئلة"]]
        .map(([h, i, t, d]) => `<a class="item" href="${h}"><span class="dot">${icon(i)}</span><span><b>${t}</b><br><span class="small muted">${d}</span></span><span></span></a>`).join("")}
    </div><div id="runner"></div>`;
  const onClick = e => {
    if (!e.target.closest("[data-mixed]")) return;
    const pool = [];
    for (const id of doneLessons) { const en = C.byId.get(id); en.lesson.exercises.forEach((_, k) => pool.push([en, k])); }
    const pickd = shuffle(pool).slice(0, 12);
    const items = pickd.map(([en, k]) => lessonItems(en, [k])[0]);
    root.innerHTML = `<h1>تمرين مختلط</h1><div id="runner"></div>`;
    runner = new Runner(root.querySelector("#runner"), items, {
      onQuit: () => ctx.refresh(),
      onFinish: r => { addXp(r.correct * XP.answer); root.innerHTML = resultCard(r, "#practice"); }
    });
  };
  root.addEventListener("click", onClick);
  return () => { root.removeEventListener("click", onClick); runner && runner.destroy(); };
}

function resultCard(r, back) {
  return `<section class="sheet stack" style="text-align:center;justify-items:center">
    <div class="hero-code num" style="font-size:64px;--lc:var(--ok)">${pct(r.score)}</div>
    <h2>${num(r.correct)} من ${num(r.total)} صحيحة من المحاولة الأولى</h2>
    <a class="btn primary" href="${back}">تم</a></section>`;
}

function renderMistakes(root, ctx) {
  const s = get();
  const list = Object.entries(s.mistakes)
    .filter(([k, m]) => { const [id, n] = k.split("#"); return C.byId.has(id) && C.byId.get(id).lesson.exercises[+n]; })
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt);
  if (!list.length) {
    root.innerHTML = `<h1>أخطائي</h1><section class="sheet stack"><h2>لا توجد أخطاء محفوظة</h2><p class="muted">كل سؤال تخطئ فيه في الدروس أو التمارين يُحفظ هنا لتعود إليه.</p><div><a class="btn" href="#practice">التدريب</a></div></section>`;
    return;
  }
  const items = list.slice(0, 12).map(([k]) => { const [id, n] = k.split("#"); return lessonItems(C.byId.get(id), [+n])[0]; });
  root.innerHTML = `<h1>أخطائي <span class="chip num">${num(list.length)}</span></h1><p class="muted">الإجابة الصحيحة تُخرج السؤال من القائمة بعد أن يثبت.</p><div id="runner"></div>`;
  const runner = new Runner(root.querySelector("#runner"), items, {
    onQuit: () => ctx.go("practice"),
    onFinish: r => { addXp(r.correct * XP.answer); root.innerHTML = resultCard(r, "#practice"); }
  });
  return () => runner.destroy();
}
