// Shared view pieces: the journey ladder, page headers, XP goals, speaking checker.
import { esc, num, pct, LEVELS, LV_AR, lvVar, icon, norm, lev } from "../util.js";
import { C, levelProgress, studyLevel, measured } from "../content.js";
import { get } from "../store.js";

export const XP = { answer: 2, lesson: 20, mastery: 10, card: 1, reading: 15, writing: 20, talk: 20, pron: 10, check: 25, test: 30 };
export const goalXp = s => (s.profile?.minutes || 15) * 6;
export const lvName = id => (id === "F" ? "Pre-A1" : id);
/** Cross-view hand-off (e.g. the ladder on Today selects a level on the course map). */
export const nav = { level: null };

export function header(title, sub, extra = "") {
  return `<header style="margin-bottom:18px"><h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ""}${extra}</header>`;
}

/** The picture: seven rungs, filled by real progress; the study level is lit. */
export function ladder(s = get(), { compact = false } = {}) {
  const here = studyLevel(s);
  const m = measured(s);
  const mi = m ? LEVELS.indexOf(m) : -1;
  return `<div class="ladder" role="img" aria-label="رحلتك من الأساس إلى C2" ${compact ? 'style="height:170px"' : ""}>${LEVELS.map((l, i) => {
    const p = levelProgress(l, s);
    const passed = i <= mi || (l === "F" && p.ratio === 1);
    const fill = passed ? 1 : p.ratio;
    const h = 34 + i * 11;
    return `<a class="rung ${l === here ? "here" : ""} ${passed ? "done" : ""}" href="#course" data-lv="${l}" style="--lc:${lvVar(l)}" aria-label="${LV_AR[l]}: ${pct(fill)}">
      <div class="tube" style="height:${h}%"><div class="fill" style="height:${(fill * 100).toFixed(1)}%"></div><span class="mark"></span></div>
      <b>${lvName(l)}</b><small>${LV_AR[l]}</small></a>`;
  }).join("")}</div>`;
}

export function ring(p, label, lc = "var(--ok)") {
  return `<div class="ring" style="--p:${Math.round(Math.min(1, p) * 100)};--lc:${lc}"><span>${label}</span></div>`;
}

/** Items for the exercise runner from a lesson's exercises. */
export function lessonItems(entry, idxs) {
  const L = entry.lesson;
  const list = idxs || L.exercises.map((_, k) => k);
  return list.map(k => ({ ex: L.exercises[k], key: `${L.id}#${k}`, ref: { lessonId: L.id, grammarTitle: L.grammar?.title?.ar || "" }, level: entry.level.id }));
}

/** Word-level comparison of what was said with the target sentence. */
export function compareSpeech(said, target) {
  const T = norm(target).split(" ").filter(Boolean);
  const S = norm(said).split(" ").filter(Boolean);
  const used = new Set();
  const marks = T.map(w => {
    let k = S.findIndex((x, j) => !used.has(j) && (x === w || (w.length > 3 && lev(x, w) <= 1)));
    if (k >= 0) { used.add(k); return { w, ok: true }; }
    return { w, ok: false };
  });
  const score = T.length ? marks.filter(m => m.ok).length / T.length : 0;
  return { marks, score };
}
export function speechMarks(res, original) {
  const words = original.split(/\s+/);
  // map normalised marks back onto the visible words when counts agree
  if (words.length === res.marks.length) return words.map((w, i) => `<span class="${res.marks[i].ok ? "right" : "wrong"}" style="text-decoration:none">${esc(w)}</span>`).join(" ");
  return res.marks.map(m => `<span class="${m.ok ? "right" : "wrong"}" style="text-decoration:none">${esc(m.w)}</span>`).join(" ");
}

export function backLink(href, label) {
  return `<a class="btn quiet sm" href="${href}" style="margin-inline-start:-10px">${icon("back")} ${label}</a>`;
}

export function statTile(value, label) {
  return `<div class="stat"><b class="num">${value}</b><span>${label}</span></div>`;
}

export { num, pct };
