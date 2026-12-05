// First run: name, goal, daily time, and where to start (zero, placement test, or own choice).
import { esc, num, icon, lvVar, LV_AR, CEFR } from "../util.js";
import { get, update } from "../store.js";
import { lvName } from "./common.js";

const GOALS = [["general", "تطوير عام", "أفهم وأتكلم بثقة في حياتي اليومية"], ["work", "العمل", "اجتماعات وبريد وعروض"], ["study", "الدراسة", "الجامعة والقراءة الأكاديمية"], ["travel", "السفر", "المطار والفندق والمواقف اليومية"], ["exam", "اختبار دولي", "IELTS أو TOEFL أو غيرهما"]];
const draft = { step: 0, name: "", goal: null, minutes: 15 };

export function render(root, ctx) {
  const s = get();
  if (s.placement && !s.profile && draft.step < 3) draft.step = 3;
  const draw = () => {
    const st = get();
    const dots = `<div class="stepper" style="max-width:240px;margin:0 auto 22px">${[0, 1, 2, 3].map(i => `<i class="${i <= draft.step ? "on" : ""}"></i>`).join("")}</div>`;
    let body = "";
    if (draft.step === 0) body = `
      <div style="text-align:center"><div class="hero-code en" style="--lc:var(--B1)">Talaqa</div><h1>من الصفر إلى الاحتراف</h1>
      <p class="lead" style="margin:0 auto 18px">منهج كامل للمتحدثين بالعربية: من الحروف والأصوات حتى مستوى الإتقان C2، باختبارات تكيّفية ومراجعة ذكية وتدريب على النطق والكتابة والمحادثة.</p></div>
      <label class="stack" style="gap:6px;max-width:420px;margin:0 auto"><span class="small muted">ماذا نناديك؟ (اختياري)</span><input class="field" id="nm" value="${esc(draft.name)}" maxlength="40" autocomplete="given-name"></label>
      <div style="text-align:center;margin-top:18px"><button class="btn primary" data-next>لنبدأ ${icon("fwd")}</button></div>`;
    else if (draft.step === 1) body = `<h1>ما هدفك من تعلم الإنجليزية؟</h1>
      <div class="opts">${GOALS.map(([id, t, d]) => `<button class="opt ar ${draft.goal === id ? "sel" : ""}" data-goal="${id}"><span><b>${t}</b><br><span class="small muted">${d}</span></span></button>`).join("")}</div>`;
    else if (draft.step === 2) body = `<h1>كم دقيقة يوميًا؟</h1>
      <p class="muted">الاستمرار يوميًا أهم من طول الجلسة. ١٥ دقيقة يوميًا أفضل من ساعتين مرة في الأسبوع.</p>
      <div class="opts">${[[5, "خفيف"], [10, "منتظم"], [15, "جاد (موصى به)"], [20, "مكثّف"], [30, "سريع جدًا"]].map(([m, t]) => `<button class="opt ar ${draft.minutes === m ? "sel" : ""}" data-min="${m}"><span><b class="num">${num(m)} دقيقة</b> · ${t}</span></button>`).join("")}</div>
      <div style="margin-top:16px"><button class="btn primary" data-next>التالي ${icon("fwd")}</button></div>`;
    else body = `<h1>من أين تبدأ؟</h1>
      ${st.placement ? `<div class="note info">نتيجة اختبارك: <b class="en">${st.placement.measuredLevel || st.placement.level}</b>. سنبدأ من ${st.placement.level === "F" ? "مسار الأساس" : `المستوى <b class="en">${st.placement.level}</b>`}.</div>
        <div style="margin-top:16px"><button class="btn primary" data-finish="placed">ابدأ التعلم ${icon("fwd")}</button></div>` : `
      <div class="opts">
        <button class="opt ar" data-finish="zero"><span><b>أبدأ من الصفر</b><br><span class="small muted">مسار الأساس: الحروف وأصواتها، القراءة الأولى، أهم الكلمات، ثم A1</span></span></button>
        <button class="opt ar" data-finish="test"><span><b>أعرف بعض الإنجليزية: حدّد مستواي</b><br><span class="small muted">اختبار تكيّفي من ١٥ دقيقة يضعك في الوحدة المناسبة (موصى به)</span></span></button>
        <button class="opt ar" data-manual><span><b>أختار مستواي بنفسي</b><br><span class="small muted">اختيار ذاتي غير مقاس؛ يمكنك إجراء الاختبار لاحقًا</span></span></button>
      </div>
      <div id="manual" hidden style="margin-top:12px"><div class="row" style="gap:8px">${CEFR.slice(0, 5).map(l => `<button class="btn" data-finish="manual" data-lv="${l}" style="border-color:${lvVar(l)}"><span class="en" style="color:${lvVar(l)};font-weight:700">${l}</span> ${LV_AR[l]}</button>`).join("")}</div></div>`}`;
    root.innerHTML = `<div style="max-width:640px;margin:0 auto">${dots}<section class="sheet stack">${body}</section>
      ${draft.step > 0 ? `<button class="btn quiet sm" data-back style="margin-top:10px">${icon("back")} رجوع</button>` : ""}</div>`;
  };
  const finish = (mode, lv) => {
    update(s => {
      s.profile = { name: draft.name.trim(), goal: draft.goal || "general", minutes: draft.minutes, startLevel: mode === "zero" ? "F" : mode === "manual" ? lv : (s.placement?.level || "A1"), startMode: mode, createdAt: Date.now() };
    });
    draft.step = 0;
    ctx.go(mode === "zero" ? "lesson-f-u1-l1" : "today");
  };
  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.next != null) { if (draft.step === 0) draft.name = root.querySelector("#nm")?.value || ""; draft.step++; draw(); }
    else if (d.back != null) { draft.step = Math.max(0, draft.step - 1); draw(); }
    else if (d.goal) { draft.goal = d.goal; draft.step = 2; draw(); }
    else if (d.min) { draft.minutes = +d.min; draw(); }
    else if (d.manual != null) root.querySelector("#manual").hidden = false;
    else if (d.finish === "test") ctx.go("test-placement");
    else if (d.finish) finish(d.finish, d.lv);
  };
  root.addEventListener("click", onClick);
  draw();
  return () => root.removeEventListener("click", onClick);
}
