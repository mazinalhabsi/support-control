// Pronunciation lab: the sounds Arabic speakers find hardest. Ear training on minimal pairs,
// then production with speech recognition (or self-rating) and sentence shadowing.
import { esc, num, pct, icon, shuffle } from "../util.js";
import { C } from "../content.js";
import { get, update, addXp, markTask, recordAnswer } from "../store.js";
import { speak, stopSpeaking, canSpeak, canListen, listen } from "../caps.js";
import { backLink, compareSpeech, speechMarks, XP } from "./common.js";

export function render(root, ctx) {
  if (ctx.name === "pron-topic") return renderTopic(root, ctx);
  const s = get();
  root.innerHTML = `<h1>مختبر النطق</h1>
    <p class="lead">اثنا عشر موضوعًا تستهدف الأصوات التي تختلط على المتحدثين بالعربية: تدريب الأذن أولًا، ثم النطق، ثم جمل كاملة.</p>
    ${!canSpeak() ? `<div class="note">لا يتوفر صوت إنجليزي في هذا المتصفح، فلن تعمل تمارين الاستماع.</div>` : ""}
    <div class="grid2" style="margin-top:12px">${C.pron.map(t => {
      const d = s.pron[t.id];
      return `<a class="sheet" href="#pron-${t.id}" style="text-decoration:none;display:grid;gap:6px;padding:18px">
        <span class="row spread"><b class="en ipa" style="font-size:20px;color:var(--ink)">${esc(t.sounds.join("  "))}</b>${d ? `<span class="chip right num">${pct(d.best)}</span>` : ""}</span>
        <span><b>${esc(t.titleAr)}</b></span><span class="small faint en">${esc(t.title)}</span></a>`;
    }).join("")}</div>`;
}

function renderTopic(root, ctx) {
  const t = C.pron.find(x => x.id === ctx.arg);
  if (!t) { root.innerHTML = `<div class="sheet"><h2>الموضوع غير موجود</h2><a class="btn" href="#pron">المختبر</a></div>`; return; }
  const st = () => get().settings;
  let trial = null, stopMic = null;
  const quiz = !t.homophones && canSpeak();
  const say = (text, btn, rate = 1) => { btn && btn.classList.add("on"); speak(text, { rate: st().rate * rate, accent: st().accent, id: "pr", onEnd: () => btn && btn.classList.remove("on") }); };

  const draw = () => {
    root.innerHTML = `${backLink("#pron", "المختبر")}
      <h1><span class="ipa en">${esc(t.sounds.join(" "))}</span> ${esc(t.titleAr)}</h1>
      <section class="sheet stack">
        <p style="font-size:17px">${esc(t.how.ar)}</p>
        <details><summary class="small">بالإنجليزية</summary><p class="en small muted">${esc(t.how.en)}</p></details>
        <div class="note"><b>للمتحدث بالعربية:</b> ${esc(t.arabicNote)}</div>
      </section>
      ${quiz ? `<section class="sheet stack" style="margin-top:16px" id="ear">${earHtml()}</section>` : ""}
      <section class="sheet stack" style="margin-top:16px">
        <h2 style="margin:0">${t.homophones ? "كلمات تُنطق بالطريقة نفسها" : "الأزواج الصغرى"}</h2>
        <p class="small muted" style="margin:0">${t.homophones ? "الحرف الصامت لا يُنطق: الكلمتان في كل سطر متطابقتان في النطق." : canListen() ? "استمع للكلمتين، ثم اضغط الميكروفون وقل الكلمة؛ سنعرض ما سمعناه." : "استمع للكلمتين وكرّرهما بصوت عالٍ."}</p>
        <div class="list">${t.pairs.map((p, i) => `<div class="mist" style="grid-template-columns:1fr 1fr;display:grid;gap:10px">
          ${["a", "b"].map(k => `<div class="row" style="flex-wrap:nowrap;gap:8px">${canSpeak() ? `<button class="play sm" data-w="${i}${k}" aria-label="استمع">${icon("play")}</button>` : ""}<span class="en grow" style="font-size:18px">${esc(p[k])}</span>${canListen() ? `<button class="play sm" data-mic="${i}${k}" style="background:var(--ink)" aria-label="قلها">${icon("mic")}</button>` : ""}</div>`).join("")}
          <div id="heard${i}" class="small" style="grid-column:1/-1" aria-live="polite"></div></div>`).join("")}</div>
      </section>
      <section class="sheet stack" style="margin-top:16px">
        <h2 style="margin:0">التظليل: جمل كاملة</h2>
        <p class="small muted" style="margin:0">استمع، ثم قل الجملة فورًا مقلّدًا الإيقاع والنبر.</p>
        <div class="list">${t.sentences.map((x, i) => `<div class="mist"><div class="row" style="flex-wrap:nowrap;gap:8px">${canSpeak() ? `<button class="play sm" data-s="${i}" aria-label="استمع">${icon("play")}</button><button class="btn sm quiet" data-sslow="${i}">${icon("slow")}</button>` : ""}<span class="en grow" style="font-size:18px">${esc(x)}</span>${canListen() ? `<button class="play sm" data-smic="${i}" style="background:var(--ink)" aria-label="سجّل">${icon("mic")}</button>` : ""}</div><div id="sh${i}" class="small en" aria-live="polite"></div></div>`).join("")}</div>
      </section>`;
  };

  function earHtml() {
    if (!trial) return `<h2 style="margin:0">تدريب الأذن</h2><p class="muted" style="margin:0">ستسمع كلمة واحدة من كل زوج، واختر ما سمعته. عشر محاولات.</p><div><button class="btn primary" data-ear>${icon("play")} ابدأ</button></div>`;
    if (trial.i >= trial.list.length) {
      const sc = trial.ok / trial.list.length;
      return `<h2 style="margin:0">النتيجة: ${pct(sc)}</h2><p class="muted" style="margin:0">${sc >= 0.9 ? "أذنك تميّز هذين الصوتين جيدًا. انتقل إلى النطق." : "التمييز يأتي بالتكرار: أعد التدريب بعد الاستماع للأزواج أدناه عدة مرات."}</p><div><button class="btn" data-ear>أعد التدريب</button></div>`;
    }
    const cur = trial.list[trial.i];
    const p = t.pairs[cur.pair];
    return `<div class="row spread"><h2 style="margin:0">تدريب الأذن</h2><span class="chip num">${num(trial.i + 1)} / ${num(trial.list.length)}</span></div>
      <div class="row"><button class="play" data-replay aria-label="أعد الاستماع">${icon("play")}</button><span class="muted small">ماذا سمعت؟</span></div>
      <div class="tf">${["a", "b"].map((k, n) => `<button class="opt ${trial.ans ? (k === cur.k ? "good" : k === trial.ans ? "badc" : "") : ""}" data-pick="${k}" ${trial.ans ? "disabled" : ""}><kbd>${n + 1}</kbd><span style="font-size:20px">${esc(p[k])}</span></button>`).join("")}</div>
      ${trial.ans ? `<div class="row spread"><span class="${trial.ans === cur.k ? "right" : "wrong"}" style="text-decoration:none">${trial.ans === cur.k ? "صحيح" : `سمعت: ${esc(p[cur.k])}`}</span><button class="btn primary" data-next>التالي</button></div>` : ""}`;
  }
  const playTrial = () => { const cur = trial.list[trial.i]; say(t.pairs[cur.pair][cur.k], root.querySelector("[data-replay]")); };
  const redrawEar = () => { const ear = root.querySelector("#ear"); if (ear) ear.innerHTML = earHtml(); };

  function micFor(btn, target, out, single) {
    if (stopMic) { stopMic(); stopMic = null; btn.classList.remove("on"); return; }
    stopSpeaking();
    let heard = "";
    btn.classList.add("on");
    out.innerHTML = '<span class="faint">أستمع…</span>';
    stopMic = listen({
      onPartial: x => { out.textContent = heard + " " + x; },
      onFinal: x => { heard = (heard + " " + x).trim(); },
      onError: () => { out.innerHTML = '<span class="faint">تعذّر التسجيل.</span>'; },
      onEnd: () => {
        btn.classList.remove("on"); stopMic = null;
        if (!heard) { out.innerHTML = '<span class="faint">لم نسمع شيئًا، حاول مجددًا.</span>'; return; }
        const r = compareSpeech(heard, target);
        recordAnswer("speaking", r.score >= 0.75);
        out.innerHTML = single
          ? `<span dir="rtl">${r.score >= 1 ? '<span class="right">سمعناها صحيحة: </span>' : '<span class="wrong" style="text-decoration:none">سمعنا: </span>'}<b class="en">${esc(heard)}</b>${r.score >= 1 ? "" : ` — المطلوب <b class="en">${esc(target)}</b>`}</span>`
          : `${speechMarks(r, target)} <span class="faint" dir="rtl">· ${pct(r.score)}</span>`;
      }
    });
  }

  const onClick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.ear != null) {
      const list = shuffle(Array.from({ length: 10 }, (_, i) => ({ pair: i % t.pairs.length, k: Math.random() < 0.5 ? "a" : "b" })));
      trial = { list, i: 0, ok: 0, ans: null };
      redrawEar(); playTrial(); return;
    }
    if (d.replay != null) return playTrial();
    if (d.pick) {
      const cur = trial.list[trial.i];
      trial.ans = d.pick;
      if (d.pick === cur.k) trial.ok++;
      recordAnswer("listening", d.pick === cur.k);
      redrawEar();
      return;
    }
    if (d.next != null) {
      trial.i++; trial.ans = null;
      redrawEar();
      if (trial.i < trial.list.length) playTrial();
      else {
        const sc = trial.ok / trial.list.length;
        const first = !get().pron[t.id];
        update(s => { const p = s.pron[t.id]; s.pron[t.id] = { best: Math.max(p?.best || 0, sc), at: Date.now() }; }, { silent: true });
        markTask("pron");
        if (first) addXp(XP.pron);
      }
      return;
    }
    if (d.w) { const p = t.pairs[+d.w.slice(0, -1)]; return say(p[d.w.slice(-1)], b); }
    if (d.s != null) return say(t.sentences[+d.s], b);
    if (d.sslow != null) return say(t.sentences[+d.sslow], null, 0.72);
    if (d.mic) { const i = +d.mic.slice(0, -1); return micFor(b, t.pairs[i][d.mic.slice(-1)], root.querySelector("#heard" + i), true); }
    if (d.smic != null) return micFor(b, t.sentences[+d.smic], root.querySelector("#sh" + d.smic), false);
  };
  const onKey = e => {
    if (!trial || trial.i >= trial.list.length || e.ctrlKey || e.metaKey) return;
    if (!trial.ans && /^[12١٢]$/.test(e.key)) root.querySelector(`[data-pick="${"1١".includes(e.key) ? "a" : "b"}"]`)?.click();
    else if (trial.ans && e.key === "Enter") { e.preventDefault(); root.querySelector("[data-next]")?.click(); }
  };
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  draw();
  return () => { root.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); if (stopMic) stopMic(); stopSpeaking(); };
}
