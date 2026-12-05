// Writing studio: exam-style tasks by level, an instant checker for Arab-learner errors,
// AI assessment (when available) and a history of drafts.
import { esc, num, icon, lvVar, CEFR, words as countWords, toast } from "../util.js";
import { studyLevel } from "../content.js";
import { get, update, addXp, recordAnswer } from "../store.js";
import { aiReady } from "../caps.js";
import { checkWriting, textStats } from "../writing-check.js";
import { writingFeedback, aiError } from "../tutor.js";
import { issueHtml, feedbackHtml } from "./lesson.js";
import { XP, lvName } from "./common.js";

export const TASKS = [
  { id: "f1", lv: "F", en: "Write three sentences about you: your name, your country and your age.", ar: "اكتب ثلاث جمل عن نفسك: اسمك وبلدك وعمرك.", min: 10, max: 30 },
  { id: "a1a", lv: "A1", en: "Write a short message to a friend. Invite them to your house on Friday. Say the time and what you will do.", ar: "اكتب رسالة قصيرة لصديق تدعوه إلى بيتك يوم الجمعة، واذكر الوقت وما ستفعلانه.", min: 25, max: 45 },
  { id: "a1b", lv: "A1", en: "Describe your family: who they are, their jobs and what they like.", ar: "صف عائلتك: من هم، وما أعمالهم، وماذا يحبون.", min: 30, max: 60 },
  { id: "a2a", lv: "A2", en: "Write an email to a hotel. Ask about a room for two nights, the price and breakfast.", ar: "اكتب بريدًا إلى فندق تسأل فيه عن غرفة لليلتين، والسعر، والإفطار.", min: 40, max: 70 },
  { id: "a2b", lv: "A2", en: "Write about your last holiday or a special day: where you went, what you did and how you felt.", ar: "اكتب عن آخر عطلة أو يوم مميز: أين ذهبت، وماذا فعلت، وكيف شعرت.", min: 50, max: 90 },
  { id: "b1a", lv: "B1", en: "Write a story that begins: “I opened the door and couldn't believe my eyes.”", ar: "اكتب قصة تبدأ بـ: «فتحت الباب ولم أصدق عيني».", min: 100, max: 140 },
  { id: "b1b", lv: "B1", en: "A friend wants to improve their English. Write an email giving advice and explaining why it works.", ar: "صديقك يريد تحسين إنجليزيته. اكتب له بريدًا تقدّم فيه نصائح وتشرح لماذا تنجح.", min: 100, max: 140 },
  { id: "b2a", lv: "B2", en: "Opinion essay: “University education should be free for everyone.” Do you agree? Give reasons and examples.", ar: "مقال رأي: «يجب أن يكون التعليم الجامعي مجانيًا للجميع». هل توافق؟ قدّم أسبابًا وأمثلة.", min: 180, max: 240 },
  { id: "b2b", lv: "B2", en: "Write a review of a film, series or book you know well, for an English-language website.", ar: "اكتب مراجعة لفيلم أو مسلسل أو كتاب تعرفه جيدًا لموقع إلكتروني بالإنجليزية.", min: 150, max: 220 },
  { id: "c1a", lv: "C1", en: "Essay: “Technology has made us more connected but less social.” Discuss both sides and give your view.", ar: "مقال: «جعلتنا التقنية أكثر اتصالًا وأقل اجتماعية». ناقش الرأيين وقدّم رأيك.", min: 220, max: 280 },
  { id: "c1b", lv: "C1", en: "Write a proposal to your manager recommending one change that would improve your workplace or college.", ar: "اكتب مقترحًا لمديرك توصي فيه بتغيير واحد يحسّن بيئة عملك أو كليتك.", min: 220, max: 280 },
  { id: "c2a", lv: "C2", en: "Discursive essay: To what extent does the language we speak shape who we are?", ar: "مقال جدلي: إلى أي حد تشكّل اللغة التي نتحدثها هويتنا؟", min: 280, max: 340 },
  { id: "c2b", lv: "C2", en: "Write a magazine article titled “The most overrated piece of advice”.", ar: "اكتب مقالًا لمجلة بعنوان «أكثر نصيحة نالت أكثر مما تستحق».", min: 250, max: 320 }
];

let draft = { task: null, text: "" };

export function render(root) {
  const s = get();
  const here = studyLevel(s);
  const hereC = here === "F" ? "F" : here;
  if (!draft.task) draft.task = (TASKS.find(t => t.lv === hereC) || TASKS[1]).id;
  const draw = () => {
    const t = TASKS.find(x => x.id === draft.task);
    const hist = get().writings.slice(0, 8);
    root.innerHTML = `<h1>استوديو الكتابة</h1>
      <p class="lead">اكتب، ودع المدقق يكشف الأخطاء الشائعة لدى المتحدثين بالعربية فورًا${aiReady() ? "، ثم اطلب تقييمًا كاملًا من المعلم الذكي على معايير الامتحانات" : ""}.</p>
      <div class="row" style="gap:8px;margin-bottom:14px">${["F", ...CEFR].map(l => `<button class="btn sm" data-lv="${l}" style="${TASKS.find(x => x.id === draft.task).lv === l ? `background:${lvVar(l)};border-color:${lvVar(l)};color:#fff` : ""}"><span class="en">${lvName(l)}</span></button>`).join("")}</div>
      <section class="sheet stack" style="--lc:${lvVar(t.lv)}">
        <div class="opts">${TASKS.filter(x => x.lv === t.lv).map(x => `<button class="opt ar ${x.id === t.id ? "sel" : ""}" data-task="${x.id}"><span><b>${esc(x.ar)}</b><br><span class="en small faint">${esc(x.en)}</span></span></button>`).join("")}</div>
        <p class="small muted" style="margin:0">الطول المطلوب: ${num(t.min)}–${num(t.max)} كلمة.</p>
        <textarea class="field en" id="wr" rows="10" placeholder="Start writing…" spellcheck="false">${esc(draft.text)}</textarea>
        <div class="row spread small"><span class="faint" id="wc"></span>
          <span class="row"><button class="btn sm" data-check>${icon("check")} دقّق</button>${aiReady() ? `<button class="btn sm lvl" data-ai>${icon("spark")} تقييم كامل</button>` : ""}</span></div>
        <div id="out" class="stack"></div>
      </section>
      ${hist.length ? `<h2 style="margin-top:24px">كتاباتك الأخيرة</h2><div class="list">${hist.map((w, i) => `<button class="item" data-hist="${i}"><span class="lv" style="--lc:${lvVar(w.level || "A1")}">${lvName(w.level || "A1")}</span><span><span class="en small">${esc(w.text.slice(0, 90))}${w.text.length > 90 ? "…" : ""}</span><br><span class="tiny faint">${num(countWords(w.text))} كلمة · ${new Date(w.at).toLocaleDateString("ar-EG")}${w.ai?.cefr ? ` · تقييم ${w.ai.cefr}` : ""}</span></span><span class="small faint">${w.issues ? `${num(w.issues)} ملاحظة` : ""}</span></button>`).join("")}</div>` : ""}`;
    const ta = root.querySelector("#wr"), wc = root.querySelector("#wc");
    const upd = () => { draft.text = ta.value; const n = countWords(ta.value); wc.textContent = `${num(n)} كلمة`; wc.style.color = n && (n < t.min ? "var(--warn)" : n > t.max * 1.2 ? "var(--warn)" : "var(--ok)"); };
    ta.addEventListener("input", upd); upd();
  };
  const save = (text, ai) => {
    const t = TASKS.find(x => x.id === draft.task);
    update(s => { s.writings = [{ taskId: t.id, text, at: Date.now(), level: t.lv, ai: ai || null, issues: checkWriting(text).filter(x => !x.info).length }, ...s.writings].slice(0, 40); }, { silent: true });
  };
  const onClick = async e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.lv) { draft.task = (TASKS.find(x => x.lv === d.lv) || TASKS[0]).id; draw(); return; }
    if (d.task) { draft.task = d.task; draw(); return; }
    if (d.hist != null) { const w = get().writings[+d.hist]; draft.text = w.text; if (w.taskId) draft.task = w.taskId; draw(); if (w.ai) root.querySelector("#out").innerHTML = feedbackHtml(w.ai); return; }
    const text = root.querySelector("#wr")?.value || "";
    const out = root.querySelector("#out");
    if (d.check != null) {
      if (!text.trim()) return;
      const issues = checkWriting(text), st = textStats(text);
      recordAnswer("writing", issues.filter(x => !x.info).length <= Math.max(1, Math.floor(st.words / 40)));
      out.innerHTML = `${issues.length ? `<div class="issues">${issues.map(issueHtml).join("")}</div>` : `<div class="fb ok"><b>لم يجد المدقق أخطاء شائعة</b><span class="small">يكشف المدقق الأخطاء المتكررة لدى العرب فقط، وليس كل الأخطاء.</span></div>`}
        <p class="small faint">${num(st.words)} كلمة · تنوّع المفردات ${num(Math.round(st.variety * 100))}٪ · متوسط الجملة ${num(Math.round(st.avgSentence))} كلمة</p>`;
      return;
    }
    if (d.ai != null) {
      if (countWords(text) < 8) { toast("اكتب ثماني كلمات على الأقل"); return; }
      const t = TASKS.find(x => x.id === draft.task);
      b.disabled = true;
      out.innerHTML = `<div class="skeleton" style="height:120px"></div>`;
      try {
        const f = await writingFeedback(text, { level: t.lv === "F" ? "A1" : t.lv, task: t.en });
        save(text, f);
        addXp(XP.writing);
        out.innerHTML = feedbackHtml(f);
      } catch (err) { out.innerHTML = `<div class="note">${esc(aiError(err))}</div>`; }
      b.disabled = false;
    }
  };
  root.addEventListener("click", onClick);
  draw();
  return () => root.removeEventListener("click", onClick);
}
