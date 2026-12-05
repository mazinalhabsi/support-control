// Today: the journey picture, one clear next step, a short daily plan, and the week.
import { esc, num, pct, icon, lvVar, LV_AR, SKILL_AR, lastDays, dayName, dayKey } from "../util.js";
import { C, nextLesson, studyLevel, measured, levelProgress } from "../content.js";
import { get, streakNow, doneToday } from "../store.js";
import { ladder, ring, goalXp, lvName, nav } from "./common.js";
import { dueCount } from "./review.js";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "صباح الخير" : h < 18 ? "نهارك سعيد" : "مساء الخير";
}

function weakestSkill(s) {
  const rows = Object.entries(s.skills).filter(([, v]) => v.t >= 6).map(([k, v]) => [k, v.c / v.t]);
  if (!rows.length) return null;
  rows.sort((a, b) => a[1] - b[1]);
  return rows[0][1] < 0.8 ? rows[0] : null;
}

const BOOST = {
  listening: { href: "#library", t: "قراءة مسموعة", d: "استمع إلى نص من مستواك ثم أجب عن أسئلته", i: "library" },
  reading: { href: "#library", t: "قراءة قصيرة", d: "نص من مستواك مع معاني الكلمات وأسئلة فهم", i: "library" },
  speaking: { href: "#talk", t: "محادثة قصيرة", d: "خمس دقائق من الحديث مع شريك المحادثة", i: "talk" },
  writing: { href: "#write", t: "فقرة قصيرة", d: "اكتب واحصل على تصحيح مفصّل", i: "write" },
  grammar: { href: "#mistakes", t: "علاج الأخطاء", d: "أعد الأسئلة التي أخطأت فيها حتى تثبت", i: "practice" },
  vocabulary: { href: "#review", t: "مفردات إضافية", d: "جولة مراجعة إضافية لكلماتك", i: "review" }
};

export function render(root, ctx) {
  const s = get();
  const next = nextLesson(s);
  const lv = studyLevel(s);
  const due = dueCount();
  const xpToday = s.xpByDay[dayKey()] || 0;
  const goal = goalXp(s);
  const streak = streakNow(s);
  const weak = weakestSkill(s);
  const mistakes = Object.keys(s.mistakes).length;
  const name = s.profile?.name ? `، ${esc(s.profile.name)}` : "";
  const prog = levelProgress(lv, s);

  const tasks = [];
  if (due) tasks.push({ href: "#review", i: "review", t: `راجع ${num(due)} ${due === 1 ? "كلمة" : "كلمات"}`, d: "المراجعة المتباعدة تثبّت الكلمات قبل أن تُنسى", done: false });
  else if (Object.keys(s.srs).length) tasks.push({ href: "#review", i: "review", t: "المراجعة", d: "لا كلمات مستحقة الآن، أحسنت", done: true });
  if (next) tasks.push({ href: `#lesson-${next.lesson.id}`, i: "course", t: `درس: ${esc(next.lesson.title.ar)}`, d: `${lvName(next.level.id)} · ${esc(next.unit.title.ar)}`, done: false });
  if (weak) { const b = BOOST[weak[0]] || BOOST.grammar; tasks.push({ ...b, t: `${b.t} · ${SKILL_AR[weak[0]]}`, d: `${b.d}. دقتك في ${SKILL_AR[weak[0]]} ${pct(weak[1])}`, done: false }); }
  else if (mistakes >= 5) tasks.push({ ...BOOST.grammar, done: false });
  else tasks.push({ href: "#pron", i: "pron", t: "تمرين نطق", d: "أصوات تصعب على المتحدثين بالعربية", done: doneToday("pron") });

  const unmeasured = !s.placement && !measured(s) && s.profile?.startMode === "manual";
  const week = lastDays(7);
  const maxXp = Math.max(goal, ...week.map(d => s.xpByDay[d] || 0));

  root.innerHTML = `
    <div class="row spread" style="margin-bottom:6px">
      <span class="muted">${greeting()}${name}</span>
      <span class="row" style="gap:8px">
        <span class="chip" title="أيام متتالية" style="color:var(--flame)">${icon("flame")}<span class="num">${num(streak)}</span></span>
        <span class="chip num">${num(s.totalXp)} نقطة</span>
      </span>
    </div>
    <h1>رحلتك من الصفر إلى الإتقان</h1>
    <section class="sheet" style="margin-bottom:16px">
      ${ladder(s)}
      <p class="small muted" style="margin:14px 0 0">أنت الآن في مستوى <b>${LV_AR[lv]}</b> (<span class="en">${lvName(lv)}</span>): أنجزت ${num(prog.done)} من ${num(prog.total)} درسًا${prog.mastered ? `، أتقنت منها ${num(prog.mastered)}` : ""}.
      ${measured(s) ? `آخر مستوى مُثبت بالاختبار: <b class="en">${measured(s)}</b>.` : ""}</p>
    </section>

    ${unmeasured ? `<div class="note info" style="margin-bottom:16px">اخترت مستواك بنفسك. اختبار تحديد المستوى (١٥ دقيقة تقريبًا) يضعك في الوحدة المناسبة بدقة. <a href="#test-placement">ابدأ الاختبار</a></div>` : ""}

    <div class="grid2">
      ${next ? `<a class="sheet" href="#lesson-${next.lesson.id}" style="text-decoration:none;--lc:${lvVar(next.level.id)};display:grid;gap:10px;border-top:5px solid var(--lc)">
        <span class="row" style="gap:8px"><span class="lv" style="--lc:${lvVar(next.level.id)}">${lvName(next.level.id)}</span><span class="faint small">${esc(next.unit.title.ar)}</span></span>
        <h2 style="margin:0">${esc(next.lesson.title.ar)}</h2>
        <span class="en faint">${esc(next.lesson.title.en)}</span>
        <span class="muted small">${(next.lesson.objectives || []).slice(0, 2).map(o => esc(o.ar)).join(" · ")}</span>
        <span class="btn lvl" style="justify-self:start;margin-top:4px">${icon("play")} ${s.lessons[next.lesson.id] ? "تابع" : "ابدأ الدرس"}</span>
      </a>` : `<div class="sheet"><h2>أنهيت كل الدروس المفتوحة</h2><p class="muted">اجتز اختبار نهاية المستوى لفتح المستوى التالي.</p><a class="btn primary" href="#exit-${lv}">اختبار نهاية ${lvName(lv)}</a></div>`}

      <div class="sheet stack" style="gap:12px">
        <div class="row" style="gap:16px">${ring(xpToday / goal, `${num(Math.min(100, Math.round((xpToday / goal) * 100)))}٪`)}
          <div><h2 style="margin:0">هدف اليوم</h2><span class="muted small">${num(xpToday)} من ${num(goal)} نقطة · ${num(s.profile?.minutes || 15)} دقيقة يوميًا</span></div></div>
        <div class="row" style="align-items:end;gap:6px;height:74px" aria-label="نشاط الأسبوع">
          ${week.map(d => { const v = s.xpByDay[d] || 0; return `<div style="flex:1;display:grid;gap:4px;justify-items:center"><i style="display:block;width:100%;max-width:26px;height:${Math.max(4, (v / maxXp) * 52)}px;border-radius:6px;background:${v >= goal ? "var(--ok)" : v ? "color-mix(in oklab,var(--ok) 45%,var(--line))" : "var(--line)"}"></i><span class="tiny faint">${dayName(d)}</span></div>`; }).join("")}
        </div>
      </div>
    </div>

    <h2 style="margin-top:26px">خطة اليوم</h2>
    <div class="list">${tasks.map(t => `<a class="task ${t.done ? "done" : ""}" href="${t.href}">
      <span class="dot ${t.done ? "done" : ""}" style="--lc:var(--ok)">${t.done ? icon("check") : icon(t.i)}</span>
      <span><b>${t.t}</b><br><span class="small muted">${t.d}</span></span>
      <span class="faint">${icon("fwd")}</span></a>`).join("")}</div>

    <h2 style="margin-top:26px">مهارات أخرى</h2>
    <div class="grid3">
      ${[["#talk", "talk", "شريك المحادثة", "تحدث بالإنجليزية في مواقف حقيقية"], ["#write", "write", "استوديو الكتابة", "تصحيح مفصّل لأخطاء العرب الشائعة"], ["#pron", "pron", "مختبر النطق", "p/b و th و v وغيرها"], ["#library", "library", "المكتبة", `${num(C.readings.length)} نصوص متدرجة مع أسئلة`]]
        .map(([h, i, t, d]) => `<a class="item" href="${h}"><span class="dot">${icon(i)}</span><span><b>${t}</b><br><span class="small muted">${d}</span></span><span></span></a>`).join("")}
    </div>`;
  const onClick = e => { const r = e.target.closest(".rung"); if (r) nav.level = r.dataset.lv; };
  root.addEventListener("click", onClick);
  return { live: true, cleanup: () => root.removeEventListener("click", onClick) };
}
