// Settings (profile, audio, display, data) and the mobile "more" menu.
import { esc, num, icon, toast, dialog } from "../util.js";
import { get, update, replace, fresh, cloud } from "../store.js";
import { caps, speak, canSpeak, canListen } from "../caps.js";

export function render(root, ctx) {
  if (ctx.name === "more") return renderMore(root);
  const draw = () => {
    const s = get();
    const p = s.profile || {};
    const st = s.settings;
    const yes = (v, a, b) => `<span class="${v ? "right" : "faint"}">${v ? a : b}</span>`;
    root.innerHTML = `<h1>الإعدادات</h1>
      <section class="sheet stack">
        <h2 style="margin:0">ملفك</h2>
        <label class="stack" style="gap:6px"><span class="small muted">الاسم (اختياري)</span><input class="field" id="nm" value="${esc(p.name || "")}" maxlength="40"></label>
        <div class="stack" style="gap:6px"><span class="small muted">هدفك اليومي</span><div class="row" style="gap:8px">${[5, 10, 15, 20, 30].map(m => `<button class="btn sm ${p.minutes === m ? "primary" : ""}" data-min="${m}">${num(m)} دقيقة</button>`).join("")}</div></div>
      </section>
      <section class="sheet stack" style="margin-top:16px">
        <h2 style="margin:0">الصوت والعرض</h2>
        <div class="stack" style="gap:6px"><span class="small muted">اللهجة (لصوت المتصفح)</span><div class="row" style="gap:8px">${[["en-GB", "بريطانية"], ["en-US", "أمريكية"]].map(([v, t]) => `<button class="btn sm ${st.accent === v ? "primary" : ""}" data-acc="${v}">${t}</button>`).join("")}</div></div>
        <label class="stack" style="gap:6px"><span class="small muted">سرعة النطق: <b class="num" id="rv">${num(st.rate)}</b></span><input type="range" id="rate" min="0.7" max="1.3" step="0.05" value="${st.rate}"></label>
        ${canSpeak() ? `<div><button class="btn sm" data-test>${icon("play")} جرّب الصوت</button></div>` : ""}
        ${[["showAr", "إظهار الترجمة العربية في الدروس"], ["ipa", "إظهار الرموز الصوتية (IPA)"], ["sound", "أصوات الصح والخطأ"]].map(([k, t]) => `<label class="row"><input type="checkbox" data-set="${k}" ${st[k] ? "checked" : ""} style="width:20px;height:20px"> ${t}</label>`).join("")}
      </section>
      <section class="sheet stack" style="margin-top:16px">
        <h2 style="margin:0">ميزات Claude في هذه الصفحة</h2>
        <div class="small">أصوات Claude: ${yes(caps.tts, "متاحة", "غير متاحة (يُستخدم صوت المتصفح)")}</div>
        <div class="small">المعلم الذكي (تصحيح الكتابة والمحادثة): ${yes(caps.sample, "متاح", "غير متاح هنا")}</div>
        <div class="small">التعرف على الكلام: ${yes(canListen(), "متاح", "غير متاح في هذا المتصفح")}</div>
        <div class="small">حفظ التقدّم في حسابك: ${yes(caps.db && caps.user, cloud() === "error" ? "تعذّرت المزامنة الأخيرة" : "مفعّل", "على هذا الجهاز فقط")}</div>
      </section>
      <section class="sheet stack" style="margin-top:16px">
        <h2 style="margin:0">بياناتك</h2>
        <p class="small muted" style="margin:0">يُحفظ تقدّمك على هذا الجهاز${caps.db && caps.user ? " وفي مساحتك الخاصة في Claude" : ""}. انسخه احتياطيًا لتنقله إلى جهاز آخر.</p>
        <div class="row"><button class="btn sm" data-export>نسخ تقدّمي</button><button class="btn sm" data-import>استيراد</button><button class="btn sm quiet" data-reset style="color:var(--bad)">مسح كل التقدّم</button></div>
        <div id="io"></div>
      </section>
      <p class="tiny faint" style="margin-top:16px">طلاقة ٢ · المنهج مبني على الإطار الأوروبي المرجعي للغات (CEFR) وقوائم English Profile. اختبارات المستوى تجريبية حتى تكتمل معايرتها.</p>`;
  };
  const onClick = async e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.min) { update(s => { s.profile = { ...(s.profile || {}), minutes: +d.min }; }); draw(); }
    else if (d.acc) { update(s => { s.settings.accent = d.acc; }); draw(); }
    else if (d.test != null) speak("Hello! This is how I sound. Is the speed comfortable for you?", { rate: get().settings.rate, accent: get().settings.accent, id: "t" });
    else if (d.export != null) {
      const json = JSON.stringify(get());
      try { await navigator.clipboard.writeText(json); toast("نُسخ تقدّمك؛ احفظه في ملاحظة آمنة"); }
      catch (err) { root.querySelector("#io").innerHTML = `<p class="small muted">انسخ النص التالي يدويًا:</p><textarea class="field en" rows="4" readonly>${esc(json)}</textarea>`; root.querySelector("#io textarea").select(); }
    } else if (d.import != null) {
      root.querySelector("#io").innerHTML = `<textarea class="field en" id="imp" rows="4" placeholder="الصق هنا نص التقدّم المنسوخ"></textarea><div class="row" style="margin-top:8px"><button class="btn sm primary" data-doimport>استيراد</button></div>`;
    } else if (d.doimport != null) {
      let data;
      try { data = JSON.parse(root.querySelector("#imp").value); } catch (err) { toast("النص غير صالح"); return; }
      if (!data || data.v !== 2 || typeof data.lessons !== "object" || typeof data.srs !== "object") { toast("هذا ليس ملف تقدّم من طلاقة ٢"); return; }
      dialog("استبدال التقدّم الحالي؟", `<p class="muted">سيحل التقدّم المستورد (${num(Object.keys(data.lessons).length)} درسًا) محل تقدّمك الحالي على هذا الجهاز.</p>`, [
        { label: "استبدل", cls: "primary", run: () => { replace(data); toast("تم الاستيراد"); ctx.go("today"); } },
        { label: "إلغاء" }
      ]);
    } else if (d.reset != null) {
      dialog("مسح كل التقدّم؟", `<p class="muted">ستُحذف الدروس والمراجعة ونتائج الاختبارات وكل ما كتبته. لا يمكن التراجع، فانسخ تقدّمك أولًا إن أردت.</p>`, [
        { label: "امسح نهائيًا", cls: "primary", run: () => { replace(fresh()); ctx.go("welcome"); } },
        { label: "إلغاء" }
      ]);
    }
  };
  const onChange = e => {
    const t = e.target;
    if (t.id === "nm") update(s => { s.profile = { ...(s.profile || {}), name: t.value.trim().slice(0, 40) }; }, { silent: true });
    else if (t.id === "rate") update(s => { s.settings.rate = +t.value; }, { silent: true });
    else if (t.dataset.set) update(s => { s.settings[t.dataset.set] = t.checked; }, { silent: true });
  };
  const onInput = e => { if (e.target.id === "rate") root.querySelector("#rv").textContent = num(+e.target.value); };
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  root.addEventListener("input", onInput);
  draw();
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("change", onChange); root.removeEventListener("input", onInput); };
}

function renderMore(root) {
  root.innerHTML = `<h1>المزيد</h1><div class="list">
    ${[["#talk", "talk", "شريك المحادثة"], ["#write", "write", "استوديو الكتابة"], ["#pron", "pron", "مختبر النطق"], ["#library", "library", "المكتبة"], ["#mistakes", "practice", "أخطائي"], ["#passport", "passport", "جواز اللغة"], ["#test-placement", "flag", "اختبار تحديد المستوى"], ["#preferences", "settings", "الإعدادات"]]
      .map(([h, i, t]) => `<a class="item" href="${h}"><span class="dot">${icon(i)}</span><span><b>${t}</b></span><span>${icon("fwd")}</span></a>`).join("")}
  </div>`;
}
