/* Talaqa placement test v2 — interface. Depends on curriculum.js, bank.js, engine.js. */
{
  const E = window.TQ_ENGINE, BANK = window.TQ_BANK, CUR = window.TQ_CURRICULUM;
  const app = document.getElementById("app");
  const LEVELS = E.LEVELS;
  const LV_AR = { A1: "المبتدئ", A2: "الأساسي", B1: "المتوسط", B2: "فوق المتوسط", C1: "المتقدم", C2: "الإتقان" };
  const SKILL_AR = { grammar: "القواعد", vocab: "المفردات", reading: "القراءة", listening: "الاستماع" };
  const SELF_AR = {
    zero: ["لا أعرف شيئًا تقريبًا", "أعرف بعض الكلمات المتفرقة فقط"],
    basic: ["أفهم جملًا بسيطة", "أعرّف بنفسي وأسأل أسئلة قصيرة"],
    everyday: ["أتدبّر مواقفي اليومية", "التسوق والسفر والحديث البسيط عن الماضي والمستقبل"],
    confident: ["أتحدث بثقة في معظم المواضيع", "أتابع الأخبار والأفلام بجهد معقول"],
    advanced: ["أستخدمها في العمل أو الدراسة الجامعية", "أقرأ نصوصًا متخصصة وأكتب تقارير"]
  };
  const RATE = { A1: 0.85, A2: 0.9, B1: 0.95, B2: 1, C1: 1, C2: 1.02 };
  const STORE_RESULT = "talaqa-placement-v2", STORE_PILOT = "talaqa-placement-pilot-v2";

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = new Intl.NumberFormat("ar-EG");
  const pf = new Intl.NumberFormat("ar-EG", { style: "percent", maximumFractionDigits: 0 });
  const num = n => nf.format(n), pct = x => pf.format(x);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  // ---------- state ----------
  let S = { screen: "intro", self: null, listening: null, seed: null, answers: [] };
  let session = null, unit = null, idx = 0, selected = null, t0 = 0, plays = 0, audioState = "idle";

  // ---------- speech ----------
  const synth = window.speechSynthesis || null;
  const enVoices = () => (synth ? synth.getVoices().filter(v => /^en[-_]/i.test(v.lang)) : []);
  function pickVoices() {
    const vs = enVoices();
    const gb = vs.filter(v => /GB/i.test(v.lang)), us = vs.filter(v => /US/i.test(v.lang));
    const pool = [...gb, ...us, ...vs];
    const a = pool[0] || null;
    const b = pool.find(v => v !== a && v.lang === (a && a.lang)) || pool.find(v => v !== a) || a;
    return { a, b };
  }
  function speak(script, rate, done) {
    if (!synth) { done && done(false); return; }
    synth.cancel();
    const { a, b } = pickVoices();
    const parts = [];
    for (const [who, text] of script) {
      // one utterance per sentence: avoids the Chrome cut-off on long utterances
      for (const s of text.match(/[^.!?]+[.!?]*/g) || [text]) parts.push([who, s.trim()]);
    }
    parts.forEach(([who, text], i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = (a && a.lang) || "en-GB";
      const v = who === "b" ? b : a;
      if (v) u.voice = v;
      u.rate = rate;
      u.pitch = who === "b" && b === a ? 0.8 : who === "a" && b === a ? 1.15 : 1;
      if (i === parts.length - 1) { u.onend = () => done && done(true); u.onerror = () => done && done(false); }
      synth.speak(u);
    });
  }
  if (synth && synth.addEventListener) synth.addEventListener("voiceschanged", () => { if (S.screen === "intro") renderIntro(); });

  // ---------- session helpers ----------
  const prior = id => (E.SELF.find(s => s.id === id) || E.SELF[2]).theta;
  function newSession(seed) {
    return new E.Session(BANK, { seed, priorMean: prior(S.self), listening: S.listening !== false });
  }
  function rebuild(d) {
    S = { screen: "test", self: d.self, listening: d.listening, seed: d.seed, answers: d.answers || [] };
    session = newSession(d.seed);
    unit = session.next(); idx = 0;
    for (const a of S.answers) {
      if (!unit) break;
      session.answer(unit.items[idx], a.c, a.ms);
      if (++idx >= unit.items.length) { unit = session.next(); idx = 0; plays = 0; }
    }
    if (unit) { renderTest(); t0 = performance.now(); }
    else { S.screen = "result"; renderResult(session.result()); }
  }

  // ---------- intro ----------
  function ladder() {
    return `<div class="ladder" aria-hidden="true">${LEVELS.map((l, i) => `<i style="--c:var(--${l});height:${30 + i * 14}%"></i>`).join("")}</div>`;
  }
  function audioBlock() {
    if (!synth) return `<div class="audio-check"><span class="st">متصفحك لا يدعم الصوت، لذلك سيُستبعد قسم الاستماع من هذا الاختبار.</span></div>`;
    if (S.listening === true) return `<div class="audio-check"><span class="st">الصوت يعمل. قسم الاستماع مفعّل.</span><button class="btn quiet" data-act="audio">أعد التجربة</button></div>`;
    if (S.listening === false) return `<div class="audio-check"><span class="st">سيُستبعد قسم الاستماع، وستظهر ملاحظة بذلك في النتيجة.</span><button class="btn quiet" data-act="audio">جرّب الصوت مجددًا</button></div>`;
    if (audioState === "playing") return `<div class="audio-check"><span class="st">هل تسمع جملة إنجليزية الآن؟</span><button class="btn" data-act="heard">نعم، أسمعها</button><button class="btn quiet" data-act="noaudio">لا أسمع شيئًا</button></div>`;
    return `<div class="audio-check"><button class="btn" data-act="audio">جرّب الصوت</button><span class="st">يتضمن الاختبار أسئلة استماع؛ تأكد أن الصوت يعمل.</span></div>`;
  }
  function renderIntro() {
    S.screen = "intro";
    const last = store.get(STORE_RESULT);
    app.innerHTML = `
      <div class="brand"><b>Talaqa</b> طلاقة</div>
      ${ladder()}
      <h1>اختبار تحديد المستوى</h1>
      <p class="lead">يقيس القواعد والمفردات والقراءة والاستماع، وتتغير صعوبة كل سؤال حسب إجاباتك السابقة، فلا يرى متعلّمان الاختبار نفسه.</p>
      <div class="facts"><span><b>${num(15)}</b> دقيقة تقريبًا</span><span><b>${num(14)}–${num(34)}</b> سؤالًا</span><span><b>${num(4)}</b> مهارات</span><span><b class="en">A1–C2</b> وفق الإطار الأوروبي</span></div>
      <section class="sheet">
        <h2>كيف تصف إنجليزيتك الآن؟</h2>
        <p class="note">إجابتك تحدد نقطة البداية فقط؛ النتيجة تُبنى على إجاباتك في الاختبار.</p>
        <div class="choices" role="group" aria-label="التقدير الذاتي">
          ${E.SELF.map(s => `<button class="choice" data-self="${s.id}" aria-pressed="${S.self === s.id}"><span class="dot"></span><b>${SELF_AR[s.id][0]}</b><small>${SELF_AR[s.id][1]}</small></button>`).join("")}
        </div>
        ${audioBlock()}
      </section>
      <section class="sheet">
        <h2>قبل أن تبدأ</h2>
        <ul class="list">
          <li><span class="lvchip" style="--c:var(--B1)">١</span><span>لا تخمّن. اختر «لا أعرف» إن لم تكن متأكدًا؛ التخمين يرفع نتيجتك فوق مستواك الحقيقي.</span></li>
          <li><span class="lvchip" style="--c:var(--B2)">٢</span><span>لا يظهر التصحيح أثناء الاختبار، والأسئلة الصعبة دليل على أن الاختبار يقترب من حدود مستواك.</span></li>
          <li><span class="lvchip" style="--c:var(--C1)">٣</span><span>يمكنك الاستماع إلى كل مقطع مرتين فقط.</span></li>
        </ul>
        <div class="actions">
          <button class="btn primary" data-act="start" ${S.self ? "" : "disabled"}>ابدأ الاختبار</button>
          ${last ? `<span class="note">آخر نتيجة: <b class="en">${esc(last.level)}</b> بتاريخ ${esc(last.date)}</span>` : ""}
        </div>
      </section>`;
  }

  // ---------- test ----------
  function renderTest() {
    S.screen = "test";
    const it = unit.items[idx];
    const n = session.responses.length + 1;
    const multi = unit.items.length > 1;
    let media = "";
    if (unit.skill === "reading") {
      media = `<div class="passage en"><h3>${esc(unit.title || "")}</h3>${esc(unit.text)}</div>`;
    } else if (unit.skill === "listening") {
      const left = Math.max(0, 2 - plays);
      media = `<div class="play"><button class="btn" data-act="play" ${left ? "" : "disabled"}>${audioState === "speaking" ? "يُشغَّل الآن…" : plays ? "استمع مرة أخرى" : "▶ استمع"}</button><span class="note">مرات الاستماع المتبقية: ${num(left)}</span></div>`;
    }
    app.innerHTML = `
      <div class="top">
        <div class="bar" aria-hidden="true"><i style="width:${(session.progress() * 100).toFixed(1)}%"></i></div>
        <button class="btn quiet" data-act="quit" aria-label="إيقاف الاختبار">إيقاف</button>
        <div class="meta"><span class="chip">${SKILL_AR[unit.skill]}</span><span>السؤال ${num(n)}</span>${multi ? `<span>· ${num(idx + 1)} من ${num(unit.items.length)} ${unit.skill === "listening" ? "عن المقطع نفسه" : "عن النص نفسه"}</span>` : ""}</div>
      </div>
      <section class="sheet">
        ${media}
        <div class="stem en" id="stem" tabindex="-1">${esc(it.stem)}</div>
        <div class="opts" role="group" aria-labelledby="stem">
          ${it.shown.map((o, i) => `<button class="opt" data-opt="${i}" aria-pressed="${selected === i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("")}
          <button class="opt dk" data-opt="-1" aria-pressed="${selected === -1}"><kbd>؟</kbd><span>لا أعرف</span></button>
        </div>
        <div class="actions">
          <span class="note">المفاتيح ١–٤ للاختيار، و Enter للمتابعة</span>
          <button class="btn primary" data-act="next" ${selected === null ? "disabled" : ""}>التالي</button>
        </div>
      </section>`;
  }
  // update the selection in place so a scrolled reading passage keeps its position
  function choose(i) {
    selected = i;
    for (const o of app.querySelectorAll(".opt")) o.setAttribute("aria-pressed", String(+o.dataset.opt === i));
    const nx = app.querySelector('[data-act="next"]');
    if (nx) nx.disabled = false;
  }
  function submit() {
    if (selected === null) return;
    const it = unit.items[idx];
    const ms = Math.round(performance.now() - t0);
    session.answer(it, selected, ms);
    S.answers.push({ c: selected, ms });
    selected = null;
    if (++idx >= unit.items.length) {
      if (synth) synth.cancel();
      unit = session.next(); idx = 0; plays = 0; audioState = "idle";
    }
    if (!unit) finish();
    else { renderTest(); t0 = performance.now(); document.getElementById("stem")?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }
  }

  // ---------- result ----------
  function startLesson(r) {
    const lvl = CUR[r.level];
    if (!lvl) return null;
    const k = r.within < 0.5 ? 0 : Math.min(lvl.units.length - 1, Math.floor(r.within * lvl.units.length * 0.75));
    return { unit: lvl.units[k], lesson: lvl.units[k].lessons[0], k };
  }
  function lessonTitle(id) {
    for (const l of LEVELS) for (const u of CUR[l].units) for (const x of u.lessons) if (x.id === id) return x.title.ar;
    return id;
  }
  const pos = th => Math.max(0, Math.min(100, ((th + 3.25) / 7) * 100));

  function finish() {
    S.screen = "result";
    if (synth) synth.cancel();
    const r = session.result();
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    store.set(STORE_RESULT, { level: r.level, theta: +r.theta.toFixed(3), se: +r.se.toFixed(3), probs: r.probs, date, engine: r.engine });
    const pilot = store.get(STORE_PILOT) || [];
    pilot.push(session.log());
    store.set(STORE_PILOT, pilot.slice(-200));
    renderResult(r);
  }

  function renderResult(r) {
    const lc = `var(--${r.level})`;
    const max = Math.max(...Object.values(r.probs));
    const st = startLesson(r);
    const sk = Object.entries(r.skills).filter(([, v]) => v);
    const ranked = sk.slice().sort((a, b) => a[1].theta - b[1].theta);
    const weak = ranked[0], strong = ranked[ranked.length - 1];
    const gap = weak && strong && LEVELS.indexOf(strong[1].level) - LEVELS.indexOf(weak[1].level) >= 1;
    const borderline = r.confidence < 0.6;
    const lower = LEVELS[Math.min(LEVELS.indexOf(r.level), LEVELS.indexOf(r.runnerUp[0]))];
    const flags = [];
    if (borderline) flags.push(`نتيجتك على الحدّ بين <b class="en">${r.level}</b> و<b class="en">${esc(r.runnerUp[0])}</b>. ننصح بالبدء من <b class="en">${lower}</b> مع مراجعة سريعة، والانتقال متى وجدت الدروس سهلة.`);
    if (r.rapidShare > 0.2) flags.push(`أجبت عن ${pct(r.rapidShare)} من الأسئلة في أقل من ثانية ونصف؛ قد لا تعكس النتيجة مستواك الحقيقي. يُفضَّل إعادة الاختبار بتأنٍّ.`);
    if (!r.listening) flags.push("لم يُقَس الاستماع في هذا الاختبار. كثير من المتعلمين العرب يكون استماعهم أضعف من قواعدهم، فقد يكون مستواك في الاستماع أدنى من النتيجة المعروضة.");
    if (r.stop === "max" && r.confidence < 0.75) flags.push("انتهى الاختبار عند الحد الأقصى للأسئلة قبل الوصول إلى دقة عالية؛ تعامل مع النتيجة بوصفها تقديرًا أوليًا.");

    app.innerHTML = `
      <div class="brand"><b>Talaqa</b> طلاقة · نتيجة تحديد المستوى</div>
      <section class="sheet" style="--lc:${lc}">
        <div class="hero">
          <div class="code en">${r.level}</div>
          <div>
            <h1>ابدأ من المستوى ${LV_AR[r.level]}</h1>
            <p class="sub">${r.mastered ? `أتقنت مستوى <b class="en">${r.mastered}</b>. ` : "لم يظهر بعد إتقان لمستوى A1، والبداية من الصفر هي الأنسب. "}${esc(CUR[r.level].description.ar)}</p>
          </div>
        </div>
        <div class="chart" role="img" aria-label="احتمال كل مستوى">
          ${LEVELS.map(l => `<div class="col ${l === r.level ? "on" : ""}" style="--c:var(--${l})"><span style="bottom:calc(${(r.probs[l] / max) * 100}% + 4px)">${r.probs[l] >= 0.01 ? pct(r.probs[l]) : ""}</span><i style="height:${Math.max(2, (r.probs[l] / max) * 100)}%"></i></div>`).join("")}
        </div>
        <div class="axis">${LEVELS.map(l => `<span class="en" style="--c:var(--${l})">${l}</span>`).join("")}</div>
        <p class="cap">احتمال أن يكون كل مستوى هو المناسب لك، بعد ${num(r.n)} سؤالًا أجبت عن ${num(r.correct)} منها إجابة صحيحة. ثقة التقدير في <span class="en">${r.level}</span>: ${pct(r.confidence)}.</p>
        ${flags.map(f => `<div class="flag">${f}</div>`).join("")}
      </section>

      <section class="sheet">
        <h2>ملف المهارات</h2>
        <p class="note">${gap ? `أقوى مهاراتك: <b>${SKILL_AR[strong[0]]}</b>. تحتاج تركيزًا أكبر على: <b>${SKILL_AR[weak[0]]}</b>.` : "مهاراتك متقاربة في المستوى."} تقدير كل مهارة مبني على عدد أقل من الأسئلة، فهو تقريبي.</p>
        <div class="skills">
          ${sk.map(([s, v]) => `<div class="sk" style="--c:var(--${v.level})"><div>${SKILL_AR[s]}<small>${num(v.correct)} من ${num(v.n)}${v.reliable ? "" : " · تقريبي"}</small></div><div class="trackw"><div class="track"></div><b style="right:${pos(v.theta).toFixed(1)}%"></b></div><div class="lv en">${v.level}</div></div>`).join("")}
          <div class="ticks" aria-hidden="true"><span></span><div>${LEVELS.map(l => `<span style="right:${pos(E.CENTRE[l]).toFixed(1)}%;font-family:var(--disp)">${l}</span>`).join("")}</div><span></span></div>
        </div>
      </section>

      <section class="sheet">
        <h2>من أين تبدأ في طلاقة</h2>
        ${st ? `<ul class="list"><li><span class="lvchip en" style="--c:var(--${r.level})">${r.level}</span><span>الوحدة ${num(st.k + 1)}: <b>${esc(st.unit.title.ar)}</b> · الدرس الأول: ${esc(st.lesson.title.ar)}</span></li></ul>` : ""}
        ${r.review.length ? `<h2 style="margin-top:20px">دروس ننصح بمراجعتها</h2><p class="note">أخطأت في أسئلة من مستواك أو أدنى تتناول هذه النقاط.</p><ul class="list">${r.review.slice(0, 6).map(x => `<li><span class="lvchip en" style="--c:var(--${x.lvl})">${x.lvl}</span><span>${esc(lessonTitle(x.lesson))}</span></li>`).join("")}</ul>` : ""}
        <details>
          <summary>عن دقة هذه النتيجة</summary>
          <p class="note" style="margin-top:10px">هذه نسخة تجريبية من الاختبار. صعوبة الأسئلة مقدّرة من خبير ولم تُعايَر بعد على متعلمين حقيقيين، لذلك النتيجة توجيهية لاختيار نقطة البداية وليست شهادة مستوى. القيمة الفنية: θ = <span class="en">${r.theta.toFixed(2)}</span>، الخطأ المعياري = <span class="en">${r.se.toFixed(2)}</span>، أسئلة «لا أعرف»: ${num(r.dontKnow)}.</p>
        </details>
        <div class="actions">
          <button class="btn primary" data-act="again">أعد الاختبار</button>
          <span class="row"><button class="btn" data-act="copy">انسخ بيانات الاختبار</button><span class="note" id="copied"></span></span>
        </div>
      </section>`;
  }

  // ---------- events ----------
  app.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.self) { S.self = b.dataset.self; renderIntro(); return; }
    if (b.dataset.opt !== undefined) { choose(+b.dataset.opt); return; }
    const act = b.dataset.act;
    if (act === "audio") {
      if (!enVoices().length && synth && synth.getVoices().length) { S.listening = false; renderIntro(); return; }
      audioState = "playing"; S.listening = null; renderIntro();
      speak([["n", "Hello! If you can hear this sentence, the listening section will work."]], 1, ok => { if (!ok && S.listening === null) { S.listening = false; audioState = "idle"; renderIntro(); } });
    } else if (act === "heard") { S.listening = true; audioState = "idle"; renderIntro(); }
    else if (act === "noaudio") { S.listening = false; audioState = "idle"; if (synth) synth.cancel(); renderIntro(); }
    else if (act === "start") {
      // no speech engine, or voices loaded but none of them English: drop listening
      if (!synth || (S.listening === null && synth.getVoices().length && !enVoices().length)) S.listening = false;
      session = newSession(undefined);
      S.seed = session.seed; S.answers = [];
      unit = session.next(); idx = 0; selected = null; plays = 0; audioState = "idle";
      renderTest(); t0 = performance.now();
    } else if (act === "play") {
      if (plays >= 2 || audioState === "speaking") return;
      plays++; audioState = "speaking"; renderTest();
      speak(unit.script, RATE[unit.lvl] || 1, () => { audioState = "idle"; if (S.screen === "test") renderTest(); });
    } else if (act === "next") submit();
    else if (act === "quit") document.getElementById("quit").hidden = false;
    else if (act === "again") { S = { screen: "intro", self: S.self, listening: S.listening, seed: null, answers: [] }; renderIntro(); window.scrollTo({ top: 0 }); }
    else if (act === "copy") {
      const out = document.getElementById("copied");
      navigator.clipboard.writeText(JSON.stringify(session.log())).then(
        () => { out.textContent = "نُسخت البيانات (بلا اسم أو معلومات شخصية)."; },
        () => { out.textContent = "تعذّر النسخ في هذا المتصفح."; });
    }
  });
  document.getElementById("quitYes").addEventListener("click", () => {
    document.getElementById("quit").hidden = true;
    if (synth) synth.cancel();
    S = { screen: "intro", self: S.self, listening: S.listening, seed: null, answers: [] };
    renderIntro();
  });
  document.getElementById("quitNo").addEventListener("click", () => { document.getElementById("quit").hidden = true; });
  document.addEventListener("keydown", e => {
    if (S.screen !== "test" || !document.getElementById("quit").hidden) return;
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, "١": 0, "٢": 1, "٣": 2, "٤": 3, "0": -1, "?": -1, "؟": -1 };
    if (e.key in map && !e.ctrlKey && !e.metaKey) choose(map[e.key]);
    else if (e.key === "Enter" && selected !== null && !(e.target.closest && e.target.closest("button"))) { e.preventDefault(); submit(); }
  });

  // ---------- boot (keeps an in-progress test across live reloads) ----------
  window.claude?.hot?.snapshot?.(() => ({ screen: S.screen, self: S.self, listening: S.listening, seed: S.seed, answers: S.answers }));
  function start(data) {
    if (data && data.screen && data.screen !== "intro" && data.seed != null) rebuild(data);
    else { if (data && data.self) S.self = data.self; if (data && data.listening != null) S.listening = data.listening; renderIntro(); }
  }
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
