// Loads the curriculum (legacy content + new lessons), builds indexes and the
// mastery rules that decide what is open, what is next and what level is measured.

import { LEVELS, CEFR } from "./util.js";
import { FOUNDATIONS } from "../content/foundations.js";
import { EXTRA_LESSONS } from "../content/extra-lessons.js";
import { EXTRA_READINGS } from "../content/readings-extra.js";
import { CANDO } from "../content/cando.js";
import { LEVEL_NOTES } from "../content/level-notes.js";

export const C = { levels: [], lessons: [], byId: new Map(), units: new Map(), vocab: new Map(), readings: [], pron: [], cando: CANDO, ready: false };

export async function loadContent() {
  // The single-file build (tools/build-single.mjs) embeds the data in <script id="tq-data">.
  const tag = document.getElementById("tq-data");
  const embedded = tag ? JSON.parse(tag.textContent) : {};
  const [course, readings, pron] = await Promise.all(
    ["data/course.json", "data/readings.json", "data/pronunciation.json"].map(u => embedded[u] || fetch(u).then(r => {
      if (!r.ok) throw new Error(u + " " + r.status);
      return r.json();
    }))
  );
  // insert new lessons after the lesson they follow
  for (const add of EXTRA_LESSONS) {
    for (const L of course) for (const U of L.units) {
      const i = U.lessons.findIndex(l => l.id === add.after);
      if (i >= 0) { U.lessons.splice(i + 1, 0, { ...add.lesson, isNew: true }); }
    }
  }
  for (const L of course) {
    const note = LEVEL_NOTES[L.id];
    if (note) L.note = note;
  }
  C.levels = [FOUNDATIONS, ...course];
  C.lessons = [];
  for (const L of C.levels) for (const U of L.units) {
    U.level = L.id;
    C.units.set(U.id, { unit: U, level: L });
    U.lessons.forEach((lesson, k) => {
      const entry = { lesson, unit: U, level: L, index: C.lessons.length, inUnit: k };
      C.lessons.push(entry);
      C.byId.set(lesson.id, entry);
      for (const v of lesson.vocab || []) {
        v.id = `${lesson.id}:${v.word}`;
        C.vocab.set(v.id, { item: v, lessonId: lesson.id, level: L.id });
      }
    });
  }
  C.readings = [...readings, ...EXTRA_READINGS].sort((a, b) => CEFR.indexOf(a.level) - CEFR.indexOf(b.level));
  C.pron = pron;
  C.ready = true;
}

export const level = id => C.levels.find(l => l.id === id);
export const levelLessons = id => C.lessons.filter(e => e.level.id === id);

// ---------------- mastery rules ----------------
const li = l => LEVELS.indexOf(l);

/** Highest CEFR level the learner has demonstrated (placement or exit test), or null. */
export function measured(s) {
  let best = -1;
  if (s.placement?.mastered) best = Math.max(best, li(s.placement.mastered));
  for (const [lv, r] of Object.entries(s.exits)) if (r.passed) best = Math.max(best, li(lv));
  return best < 0 ? null : LEVELS[best];
}

/** The level the learner should be studying now. */
export function studyLevel(s) {
  const m = measured(s);
  let idx = m ? li(m) + 1 : -1;
  if (s.placement) idx = Math.max(idx, li(s.placement.level));
  if (idx < 0) idx = li(s.profile?.startLevel || "A1");
  // move on automatically when every lesson of the level is done and its exit test passed
  return LEVELS[Math.min(idx, LEVELS.length - 1)];
}

export function levelOpen(id, s) {
  if (id === "F" || id === "A1") return true;
  const i = li(id);
  if (i <= li(studyLevel(s))) return true;
  if (s.exits[LEVELS[i - 1]]?.passed) return true;
  return false;
}

export function lessonOpen(entry, s) {
  if (!levelOpen(entry.level.id, s)) return false;
  if (s.lessons[entry.lesson.id]) return true;
  const units = entry.level.units;
  const ui = units.indexOf(entry.unit);
  if (s.placement?.level === entry.level.id && ui <= (s.placement.startUnit || 0)) return entry.inUnit === 0 || !!s.lessons[entry.unit.lessons[entry.inUnit - 1].id];
  if (s.checks[entry.unit.id]?.passedAt) return true;
  const prev = C.lessons[entry.index - 1];
  if (!prev || prev.level.id !== entry.level.id) return true; // first lesson of a level
  return !!s.lessons[prev.lesson.id];
}

export function nextLesson(s) {
  const start = li(studyLevel(s));
  const order = C.lessons.filter(e => li(e.level.id) >= start).concat(C.lessons.filter(e => li(e.level.id) < start));
  return order.find(e => !s.lessons[e.lesson.id] && lessonOpen(e, s)) || null;
}

export function levelProgress(id, s) {
  const ls = levelLessons(id);
  const done = ls.filter(e => s.lessons[e.lesson.id]).length;
  const mastered = ls.filter(e => s.lessons[e.lesson.id]?.mastered).length;
  return { total: ls.length, done, mastered, ratio: ls.length ? done / ls.length : 0 };
}

export function unitReady(U, s) {
  return U.lessons.every(l => s.lessons[l.id]);
}
