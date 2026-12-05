// Conversation partner: role-plays by level with Claude, spoken replies, voice input,
// gentle corrections in Arabic and an end-of-chat report. Without AI: dialogue role-play.
import { esc, num, icon, lvVar, CEFR, toast } from "../util.js";
import { C, studyLevel, lessonOpen } from "../content.js";
import { get, update, addXp, recordAnswer } from "../store.js";
import { speak, stopSpeaking, canSpeak, canListen, listen, aiReady, onCaps } from "../caps.js";
import { chatTurn, chatReport, aiError } from "../tutor.js";
import { XP, lvName } from "./common.js";

const S = (id, lv, ar, role, situation, goal, opener) => ({ id, lv, ar, role, situation, goal, opener });
export const SCENARIOS = [
  S("a1-meet", "A1", "تعارف في أول يوم", "a new classmate on the first day of an English course", "You meet the learner for the first time.", "introduce yourself: name, country, work or study, one hobby", "Hello! I'm Alex. Is this your first day here too?"),
  S("a1-cafe", "A1", "في المقهى", "a friendly barista in a café", "The learner orders a drink and a snack and pays.", "order a drink and a snack, ask the price and pay", "Hi there! Welcome. What would you like today?"),
  S("a2-doctor", "A2", "عند الطبيب", "a doctor at a clinic", "The learner feels ill and describes the symptoms.", "describe the problem, say how long it has lasted and understand the advice", "Good morning. Please have a seat. What seems to be the problem?"),
  S("a2-hotel", "A2", "حجز غرفة فندق", "a hotel receptionist answering the phone", "The learner calls to book a room.", "book a room: dates, type of room, price and breakfast", "Good afternoon, Sea View Hotel. How can I help you?"),
  S("b1-interview", "B1", "مقابلة عمل", "an interviewer for a customer service job", "A job interview.", "talk about experience and strengths and explain why you want the job", "Thanks for coming in today. Could you start by telling me a little about yourself?"),
  S("b1-complaint", "B1", "تقديم شكوى", "a customer service agent at an online shop", "The learner's order arrived damaged.", "explain the problem politely and agree on a solution", "Hello, you're through to customer support. How can I help?"),
  S("b2-debate", "B2", "نقاش: العمل من المنزل", "a colleague who prefers working in the office", "A friendly debate about remote work.", "argue a view with reasons and answer counter-arguments", "Honestly, I think working from home is overrated. People get less done. Don't you agree?"),
  S("b2-negotiate", "B2", "التفاوض على إيجار", "a landlord renting out a flat", "The learner wants to rent the flat for less.", "negotiate the rent and the conditions", "So, you've seen the flat. The rent is four hundred and fifty rials a month. What do you think?"),
  S("c1-seminar", "C1", "حلقة نقاش جامعية", "a university tutor leading a seminar", "Seminar topic: has social media weakened democratic debate?", "present a nuanced position using hedging and evidence", "Let's begin. Some argue social media has weakened democratic debate. Where do you stand, and why?"),
  S("c1-meeting", "C1", "اجتماع مشروع متأخر", "a project manager", "A project is three weeks behind schedule; the learner proposes a recovery plan.", "explain causes, propose solutions and handle objections diplomatically", "We're three weeks behind on the launch. I need to understand what happened and what you suggest."),
  S("c2-board", "C2", "إقناع مجلس الإدارة", "a sceptical board member", "The learner pitches a bold new strategy.", "persuade with precise language, rhetoric and well-judged concessions", "I'll be frank: I'm not convinced this strategy is worth the risk. Persuade me."),
  S("free", "*", "محادثة حرة", "a friendly English-speaking friend", "A casual conversation about anything the learner wants.", "keep a natural conversation going", "Hey! How's your day going so far?")
];

let chat = null; // {scenario, level, history:[{role,text,correction?}], hint, suggestions, report}

export function render(root, ctx) {
  let stopMic = null, busy = false;
  const st = () => get().settings;

  const pickList = () => {
    const here = studyLevel(get());
    const lvIdx = Math.max(0, CEFR.indexOf(here === "F" ? "A1" : here));
    if (!aiReady()) return offline();
    root.innerHTML = `<h1>شريك المحادثة</h1>
      <p class="lead">مواقف حقيقية بحسب مستواك. تكلّم أو اكتب، وسيرد عليك بصوت مسموع، ويصحّح أهم خطأ بلطف بالعربية.</p>
      ${CEFR.map((l, i) => {
        const list = SCENARIOS.filter(x => x.lv === l);
        if (!list.length) return "";
        return `<div class="row" style="margin:16px 0 8px"><span class="lv" style="--lc:${lvVar(l)}">${l}</span>${i === lvIdx ? '<span class="chip">مستواك</span>' : ""}</div>
          <div class="grid2">${list.map(x => `<button class="item" data-sc="${x.id}" style="--lc:${lvVar(l)}"><span class="dot">${icon("talk")}</span><span><b>${esc(x.ar)}</b><br><span class="small muted en">${esc(x.opener)}</span></span><span>${icon("fwd")}</span></button>`).join("")}</div>`;
      }).join("")}
      <div class="row" style="margin:16px 0 8px"><span class="chip">أي مستوى</span></div>
      <button class="item" data-sc="free"><span class="dot">${icon("talk")}</span><span><b>محادثة حرة</b><br><span class="small muted">بمستواك الحالي (<span class="en">${lvName(here)}</span>)</span></span><span>${icon("fwd")}</span></button>
      <p class="tiny faint" style="margin-top:16px">المحادثة تُرسل إلى Claude لتوليد الردود فقط، ولا تُحفظ إلا على جهازك وفي حسابك.</p>`;
  };

  function offline() {
    const s = get();
    const lessons = C.lessons.filter(e => e.lesson.dialogue?.length && (s.lessons[e.lesson.id] || lessonOpen(e, s))).slice(-8).reverse();
    root.innerHTML = `<h1>شريك المحادثة</h1>
      <section class="sheet stack"><p>شريك المحادثة الذكي يعمل داخل تطبيق Claude. البديل المتاح هنا: <b>مثّل دور أحد المتحدثين</b> في حوارات دروسك، وقل سطورك بصوت عالٍ قبل كشفها${canListen() ? "، ثم سجّلها في خطوة التحدث" : ""}.</p>
      <div class="list">${lessons.map(e => `<a class="item" href="#lesson-${e.lesson.id}"><span class="lv" style="--lc:${lvVar(e.level.id)}">${lvName(e.level.id)}</span><span>${esc(e.lesson.title.ar)}<br><span class="small faint en">${esc(e.lesson.dialogue[0].en)}</span></span><span>${icon("fwd")}</span></a>`).join("") || '<p class="muted">ابدأ أول درس لتظهر حواراته هنا.</p>'}</div></section>`;
  }

  function start(id) {
    const sc = SCENARIOS.find(x => x.id === id);
    const here = studyLevel(get());
    chat = { scenario: sc, level: sc.lv === "*" ? (here === "F" ? "A1" : here) : sc.lv, history: [{ role: "ai", text: sc.opener }], hint: "", suggestions: [], report: null, turns: 0 };
    draw();
    say(sc.opener);
  }
  const say = text => { if (canSpeak()) speak(text, { rate: st().rate, accent: st().accent, id: "talk", onEnd: () => root.querySelector(".msg.ai:last-of-type .play")?.classList.remove("on") }); };

  function draw() {
    const c = chat;
    const lc = lvVar(c.level);
    root.innerHTML = `<div style="--lc:${lc}">
      <div class="row spread"><button class="btn quiet sm" data-back>${icon("back")} المواقف</button><span class="row" style="gap:8px"><span class="lv" style="--lc:${lc}">${c.level}</span><b>${esc(c.scenario.ar)}</b></span></div>
      <p class="small muted" style="margin:8px 0 14px">هدفك: <span class="en">${esc(c.scenario.goal)}</span></p>
      <div class="chat" id="chat" aria-live="polite">${c.history.map((m, i) => m.role === "ai"
        ? `<div class="msg ai en">${canSpeak() ? `<button class="play sm" data-say="${i}" aria-label="استمع" style="justify-self:end">${icon("play")}</button>` : ""}<span>${esc(m.text)}</span></div>`
        : `<div class="msg me en"><span>${esc(m.text)}</span>${m.correction ? `<div class="corr" dir="rtl"><span class="en"><span class="wrong">${esc(m.correction.wrong)}</span> → <span class="right">${esc(m.correction.right)}</span></span><br><span class="small muted">${esc(m.correction.why)}</span></div>` : ""}</div>`).join("")}
        ${busy ? '<div class="msg ai"><span class="faint">…</span></div>' : ""}</div>
      ${c.report ? reportHtml(c.report) : `
      <div class="stack" style="margin-top:14px;gap:10px">
        ${c.suggestions.length ? `<div class="row" style="gap:6px">${c.suggestions.map((x, i) => `<button class="chip en" data-sug="${i}" style="cursor:pointer">${esc(x)}</button>`).join("")}</div>` : ""}
        ${c.hint ? `<details><summary class="small">تلميح</summary><p class="small muted">${esc(c.hint)}</p></details>` : ""}
        <form class="row" id="cf" style="flex-wrap:nowrap;gap:8px">
          ${canListen() ? `<button type="button" class="play" data-mic aria-label="تحدّث" style="background:var(--ink)">${icon("mic")}</button>` : ""}
          <textarea class="field en grow" id="ci" rows="1" placeholder="Say or type your answer…" style="min-height:52px" ${busy ? "disabled" : ""}></textarea>
          <button class="btn lvl" type="submit" ${busy ? "disabled" : ""}>أرسل</button>
        </form>
        <div class="row spread"><span class="tiny faint">${num(c.turns)} ردود</span>${c.turns >= 3 ? `<button class="btn sm" data-end>${icon("flag")} أنهِ واحصل على تقييم</button>` : ""}</div>
      </div>`}</div>`;
    const box = root.querySelector("#chat");
    box && box.lastElementChild?.scrollIntoView({ block: "nearest" });
    const ci = root.querySelector("#ci");
    if (ci) ci.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
  }

  function reportHtml(r) {
    if (r.error) return `<div class="note" style="margin-top:14px">${esc(r.error)}</div>`;
    return `<section class="sheet stack" style="margin-top:16px">
      <div class="row spread"><h2 style="margin:0">تقييم المحادثة</h2>${r.cefr ? `<span class="lv" style="--lc:var(--${r.cefr})">${r.cefr}</span>` : ""}</div>
      ${r.strengths ? `<p><b>نقاط القوة:</b> ${esc(r.strengths)}</p>` : ""}
      ${r.workOn ? `<p><b>ركّز على:</b> ${esc(r.workOn)}</p>` : ""}
      ${r.phrases.length ? `<h3>عبارات مفيدة لهذا الموقف</h3><ul class="list">${r.phrases.map(p => `<li class="mist en">${esc(p)}</li>`).join("")}</ul>` : ""}
      <div class="row"><button class="btn" data-again>أعد المحادثة</button><button class="btn quiet" data-back>مواقف أخرى</button></div>
      <p class="tiny faint">تقدير آلي إرشادي للمستوى في هذه المحادثة فقط.</p></section>`;
  }

  async function send(textArg) {
    const ci = root.querySelector("#ci");
    const text = (textArg ?? ci?.value ?? "").trim();
    if (!text || busy) return;
    if (stopMic) { stopMic(); stopMic = null; }
    stopSpeaking();
    const c = chat;
    const mine = { role: "me", text };
    c.history.push(mine);
    c.turns++;
    busy = true; c.suggestions = []; c.hint = "";
    draw();
    try {
      const r = await chatTurn({ scenario: c.scenario, level: c.level, history: c.history });
      if (chat !== c) return;
      mine.correction = r.correction;
      recordAnswer("speaking", !r.correction);
      c.history.push({ role: "ai", text: r.reply });
      c.hint = r.hint; c.suggestions = r.suggestions;
      busy = false;
      draw();
      say(r.reply);
      if (r.done && c.turns >= 3) toast("حققت هدف الموقف! يمكنك إنهاء المحادثة للتقييم");
    } catch (e) {
      busy = false;
      c.history.pop(); c.turns--;
      draw();
      const ci2 = root.querySelector("#ci"); if (ci2) ci2.value = text;
      toast(aiError(e));
    }
  }

  async function end() {
    const c = chat;
    busy = true; draw();
    try {
      c.report = await chatReport({ scenario: c.scenario, level: c.level, history: c.history });
      update(s => { s.talks = [{ id: c.scenario.id, level: c.level, turns: c.turns, cefr: c.report.cefr, at: Date.now() }, ...s.talks].slice(0, 50); }, { silent: true });
      addXp(XP.talk);
    } catch (e) { c.report = { error: aiError(e), phrases: [] }; }
    busy = false; draw();
  }

  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.sc) return start(d.sc);
    if (d.back != null) { chat = null; stopSpeaking(); return pickList(); }
    if (d.again != null) return start(chat.scenario.id);
    if (d.say != null) { b.classList.add("on"); speak(chat.history[+d.say].text, { rate: st().rate, accent: st().accent, id: "talk", onEnd: () => b.classList.remove("on") }); return; }
    if (d.sug != null) { const ci = root.querySelector("#ci"); ci.value = chat.suggestions[+d.sug]; ci.focus(); return; }
    if (d.end != null) return end();
    if (d.mic != null) {
      if (stopMic) { stopMic(); stopMic = null; b.classList.remove("on"); return; }
      stopSpeaking();
      const ci = root.querySelector("#ci");
      const base = ci.value ? ci.value.trim() + " " : "";
      let fin = "";
      b.classList.add("on");
      stopMic = listen({
        onPartial: x => { ci.value = base + fin + x; },
        onFinal: x => { fin += x.trim() + " "; ci.value = base + fin; },
        onError: code => { if (code === "not_granted" || code === "not-allowed") toast("لم يُسمح بالميكروفون؛ اكتب ردك بدلًا من ذلك"); },
        onEnd: () => { b.classList.remove("on"); stopMic = null; }
      });
    }
  };
  const onSubmit = e => { e.preventDefault(); send(); };
  root.addEventListener("click", onClick);
  root.addEventListener("submit", onSubmit);
  // AI may become available a moment after load
  const offCaps = onCaps(name => { if (name === "sample" && !chat) pickList(); });
  if (chat) draw(); else pickList();
  return () => { offCaps(); root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); if (stopMic) stopMic(); stopSpeaking(); };
}
