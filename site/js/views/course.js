// Course map: levels, units, lessons, unit checkpoints and the level exit test.
import { esc, num, pct, icon, lvVar, LV_AR, LEVELS } from "../util.js";
import { C, studyLevel, levelOpen, lessonOpen, levelProgress, unitReady, measured } from "../content.js";
import { get } from "../store.js";
import { lvName, nav } from "./common.js";

let sel = null;

export function render(root, ctx) {
  const s = get();
  if (nav.level) { sel = nav.level; nav.level = null; }
  if (!sel) sel = studyLevel(s);
  const draw = () => {
    const L = C.levels.find(l => l.id === sel);
    const open = levelOpen(sel, s);
    const p = levelProgress(sel, s);
    const exit = s.exits[sel];
    const prev = LEVELS[LEVELS.indexOf(sel) - 1];
    const m = measured(s);
    const lvlDone = m && LEVELS.indexOf(m) >= LEVELS.indexOf(sel);
    root.innerHTML = `
      <h1>المنهج</h1>
      <div class="row" role="tablist" aria-label="المستويات" style="gap:8px;margin-bottom:16px">
        ${C.levels.map(l => `<button class="btn sm" role="tab" aria-selected="${l.id === sel}" data-lv="${l.id}" style="${l.id === sel ? `background:${lvVar(l.id)};border-color:${lvVar(l.id)};color:#fff` : ""}">${!levelOpen(l.id, s) ? icon("lock") : ""}<span class="en">${lvName(l.id)}</span></button>`).join("")}
      </div>
      <section class="sheet" style="--lc:${lvVar(sel)};margin-bottom:16px">
        <div class="row" style="gap:20px;align-items:center">
          <div class="hero-code en">${lvName(sel)}</div>
          <div class="grow" style="min-width:240px">
            <h2 style="margin:0 0 4px">${esc(L.title.ar)} <span class="faint en small">${esc(L.title.en)}</span></h2>
            <p class="muted" style="margin:0 0 10px">${esc(L.description.ar)}</p>
            <div class="row small"><div class="bar grow" style="--lc:var(--lc)"><i style="width:${p.ratio * 100}%"></i></div><span class="num faint">${num(p.done)}/${num(p.total)}</span></div>
          </div>
        </div>
        ${L.note ? `<div class="note info small" style="margin-top:14px">${esc(L.note)}</div>` : ""}
        ${!open ? `<div class="note" style="margin-top:14px">${icon("lock", "")} هذا المستوى مغلق. افتحه باجتياز <a href="#exit-${prev}">اختبار نهاية ${lvName(prev)}</a> أو <a href="#test-placement">اختبار تحديد المستوى</a>.</div>` : ""}
        ${sel !== "F" ? `<div class="row" style="margin-top:16px">
          <a class="btn ${p.ratio >= 0.8 && !exit?.passed ? "lvl" : ""}" href="#exit-${sel}">${icon("flag")} اختبار نهاية ${lvName(sel)}</a>
          <span class="small faint">${exit ? (exit.passed ? `اجتزته بتاريخ ${esc(exit.date)}` : `آخر محاولة ${esc(exit.date)}: لم يُجتز بعد`) : lvlDone ? "مستوى مُثبت سابقًا" : "اجتيازه يفتح المستوى التالي ويُثبت في جوازك اللغوي"}</span>
        </div>` : ""}
      </section>
      ${L.units.map((U, ui) => {
        const ready = unitReady(U, s);
        const ck = s.checks[U.id];
        return `<section class="sheet" style="--lc:${lvVar(sel)};margin-bottom:12px">
          <div class="row spread" style="margin-bottom:10px"><h3 style="margin:0">الوحدة ${num(ui + 1)}: ${esc(U.title.ar)}</h3><span class="en faint small">${esc(U.title.en)}</span></div>
          <div class="list">
            ${U.lessons.map((lesson, k) => {
              const e = C.byId.get(lesson.id);
              const st = s.lessons[lesson.id];
              const ok = lessonOpen(e, s);
              const dot = st ? (st.mastered ? `<span class="dot star">${icon("star")}</span>` : `<span class="dot done">${icon("check")}</span>`) : ok ? `<span class="dot num">${num(k + 1)}</span>` : `<span class="dot">${icon("lock")}</span>`;
              const inner = `${dot}<span><b>${esc(lesson.title.ar)}</b>${lesson.isNew ? ' <span class="chip" style="font-size:11px;padding:0 8px">جديد</span>' : ""}<br><span class="small faint en" style="display:block">${esc(lesson.title.en)}</span></span>
                <span class="small faint num">${st ? (st.testedOut ? "تجاوزته باختبار" : pct(st.best)) : ""}</span>`;
              return ok ? `<a class="item" href="#lesson-${lesson.id}">${inner}</a>` : `<div class="item locked" aria-disabled="true">${inner}</div>`;
            }).join("")}
            ${open ? `<a class="item" href="#check-${U.id}" style="background:transparent;border:1.5px dashed var(--line2)">
              <span class="dot ${ck?.passedAt ? "done" : ""}">${ck?.passedAt ? icon("check") : icon("flag")}</span>
              <span><b>اختبار الوحدة</b><br><span class="small muted">${ck?.passedAt ? `اجتزته بنسبة ${pct(ck.best)}` : ready ? "جاهز: اختبر ما تعلمته في هذه الوحدة" : "تعرف هذه المواضيع؟ اجتز الاختبار بنسبة ٨٠٪ لتتجاوز الوحدة"}</span></span><span></span></a>` : ""}
          </div></section>`;
      }).join("")}`;
  };
  draw();
  const onClick = e => {
    const b = e.target.closest("[data-lv]");
    if (b && b.tagName === "BUTTON") { sel = b.dataset.lv; draw(); }
  };
  root.addEventListener("click", onClick);
  return { live: true, cleanup: () => root.removeEventListener("click", onClick) };
}

export function selectLevel(id) { sel = id; }
