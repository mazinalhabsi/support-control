// Language passport: CEFR can-do statements with evidence from tests and learning activity.
// An honest learning record, explicitly not a certificate.
import { esc, num, pct, icon, lvVar, LV_AR, CEFR, SKILL_AR } from "../util.js";
import { C, measured, studyLevel, levelProgress } from "../content.js";
import { get, update } from "../store.js";
import { isMastered } from "../srs.js";
import { ladder, lvName, statTile } from "./common.js";

const SK_ICON = { listening: "play", reading: "library", speaking: "talk", writing: "write" };
let open = null;

export function render(root) {
  const draw = () => {
    const s = get();
    const m = measured(s);
    const here = studyLevel(s);
    if (!open) open = here === "F" ? "A1" : here;
    const words = Object.entries(s.srs).filter(([id, c]) => C.vocab.has(id) && isMastered(c)).length;
    const mastered = Object.values(s.lessons).filter(l => l.mastered).length;
    const exits = Object.entries(s.exits).filter(([, r]) => r.passed).sort((a, b) => CEFR.indexOf(a[0]) - CEFR.indexOf(b[0]));
    const list = C.cando[open] || [];
    const ticked = lv => (C.cando[lv] || []).filter(x => s.cando[x.id]).length;
    root.innerHTML = `<h1>جواز اللغة</h1>
      <p class="lead">سجلّك على الإطار الأوروبي المرجعي (CEFR): ما أثبتّه بالاختبارات، وما أنجزته، وما تقول إنك تستطيعه.</p>
      <section class="sheet stack">
        <div class="row" style="gap:20px">
          <div class="hero-code en" style="--lc:${m ? lvVar(m) : "var(--ink3)"}">${m || "—"}</div>
          <div class="grow"><h2 style="margin:0">${s.profile?.name ? esc(s.profile.name) : "متعلم طلاقة"}</h2>
            <p class="muted" style="margin:4px 0 0">${m ? `آخر مستوى مُثبت بالاختبار: <b>${LV_AR[m]}</b>` : "لم يُثبت مستوى بالاختبار بعد."} · تدرس الآن: <b class="en">${lvName(here)}</b></p></div>
        </div>
        ${ladder(s, { compact: true })}
        <div class="grid3">
          ${statTile(num(mastered), "درسًا أتقنته (٨٠٪ فأكثر)")}
          ${statTile(num(words), "كلمة راسخة في الذاكرة")}
          ${statTile(num(Object.keys(s.readings).length), "نصًا قرأته وأجبت عن أسئلته")}
          ${statTile(num(s.writings.length), "نصًا كتبته")}
          ${statTile(num(s.talks.length), "محادثة أكملتها")}
          ${statTile(num(s.streak.longest), "أطول سلسلة أيام")}
        </div>
      </section>

      <h2 style="margin-top:24px">أدلة الاختبارات</h2>
      <div class="list">
        ${s.placement ? `<div class="item"><span class="lv" style="--lc:${lvVar(s.placement.measuredLevel || s.placement.level)}">${s.placement.measuredLevel || s.placement.level}</span><span>اختبار تحديد المستوى<br><span class="small faint">${esc(s.placement.date)} · ثقة ${pct(s.placement.confidence || 0)}</span></span><a class="btn sm quiet" href="#test-placement">أعده</a></div>` : `<a class="item" href="#test-placement"><span class="dot">${icon("flag")}</span><span>اختبار تحديد المستوى<br><span class="small faint">لم تجرِه بعد</span></span><span>${icon("fwd")}</span></a>`}
        ${exits.map(([lv, r]) => `<div class="item"><span class="lv" style="--lc:${lvVar(lv)}">${lv}</span><span>اجتياز اختبار نهاية ${lv}<br><span class="small faint">${esc(r.date)}</span></span><span class="right">${icon("check")}</span></div>`).join("")}
      </div>

      <h2 style="margin-top:24px">أستطيع أن…</h2>
      <p class="small muted">عبارات الإطار الأوروبي لكل مستوى. علّم ما تستطيعه فعلًا؛ تقييمك الذاتي يكتمل مع نتائج الاختبارات ولا يحلّ محلها.</p>
      <div class="row" style="gap:8px;margin-bottom:12px">${CEFR.map(l => `<button class="btn sm" data-lv="${l}" style="${l === open ? `background:${lvVar(l)};border-color:${lvVar(l)};color:#fff` : ""}"><span class="en">${l}</span> <span class="num tiny">${num(ticked(l))}/${num((C.cando[l] || []).length)}</span></button>`).join("")}</div>
      <section class="sheet stack" style="--lc:${lvVar(open)}">
        <div class="row spread"><h3 style="margin:0">${LV_AR[open]} <span class="en faint">${open}</span></h3><span class="small faint">دروس المستوى: ${pct(levelProgress(open, s).ratio)}${s.exits[open]?.passed ? " · اختبار النهاية ✓" : ""}</span></div>
        ${["listening", "reading", "speaking", "writing"].map(sk => {
          const rows = list.filter(x => x.skill === sk);
          if (!rows.length) return "";
          return `<div><h3 class="row" style="gap:8px;margin:8px 0">${icon(SK_ICON[sk])} ${SKILL_AR[sk]}</h3><div class="list">${rows.map(x => `<label class="item" style="cursor:pointer;grid-template-columns:auto minmax(0,1fr)"><input type="checkbox" data-cd="${x.id}" ${s.cando[x.id] ? "checked" : ""} style="width:22px;height:22px;accent-color:var(--lc)"><span>${esc(x.ar)}<br><span class="small faint en">${esc(x.en)}</span></span></label>`).join("")}</div></div>`;
        }).join("")}
      </section>
      <div class="note small" style="margin-top:16px">هذا الجواز سجلّ تعلّم شخصي مبني على إطار CEFR، وليس شهادة معتمدة. اختبارات طلاقة تجريبية ولم تُعايَر بعد على عينة كبيرة. للاعتراف الرسمي بمستواك تحتاج اختبارًا معتمدًا مثل IELTS أو TOEFL أو Cambridge English أو Oxford Test of English.</div>`;
  };
  const onChange = e => {
    const id = e.target.dataset.cd;
    if (!id) return;
    update(s => { if (e.target.checked) s.cando[id] = Date.now(); else delete s.cando[id]; }, { silent: true });
    const y = window.scrollY; draw(); window.scrollTo({ top: y });
  };
  const onClick = e => { const b = e.target.closest("[data-lv]"); if (b) { open = b.dataset.lv; const y = window.scrollY; draw(); window.scrollTo({ top: y }); } };
  root.addEventListener("change", onChange);
  root.addEventListener("click", onClick);
  draw();
  return () => { root.removeEventListener("change", onChange); root.removeEventListener("click", onClick); };
}
