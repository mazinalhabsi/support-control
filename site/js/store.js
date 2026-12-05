// Learner state: persisted in localStorage, mirrored to the viewer's private cloud
// document when the `db` capability is available. Migrates progress from Talaqa v1.

import { dayKey, addDays } from "./util.js";
import { newCard, schedule } from "./srs.js";
import { caps, onCaps } from "./caps.js";

const KEY = "talaqa-v2";
const V1 = "talaqa-progress-v1";
const SKILLS = ["grammar", "vocabulary", "listening", "reading", "writing", "speaking"];

export function fresh() {
  return {
    v: 2,
    profile: null, // {name, goal, minutes, startLevel, startMode, createdAt}
    settings: { accent: "en-GB", rate: 0.95, showAr: true, ipa: true, sound: true },
    lessons: {}, // id → {best, attempts, completedAt, mastered}
    checks: {}, // unitId → {best, passedAt}
    exits: {}, // level → {theta, se, passed, date}
    placement: null, // {level, mastered, theta, se, probs, date}
    srs: {}, // vocab id → card
    mistakes: {}, // key → {count, lastAt, ref}
    skills: Object.fromEntries(SKILLS.map(s => [s, { c: 0, t: 0 }])),
    xpByDay: {}, totalXp: 0,
    streak: { current: 0, longest: 0, lastDay: null },
    reviewsByDay: {},
    readings: {}, pron: {},
    writings: [], talks: [],
    cando: {},
    doneToday: {}, // dayKey → {task: true}
    updatedAt: Date.now()
  };
}

function migrateV1() {
  try {
    const raw = JSON.parse(localStorage.getItem(V1));
    const s = raw && (raw.state || raw);
    if (!s || typeof s !== "object" || !s.lessons) return null;
    const st = fresh();
    if (s.profile) st.profile = {
      name: s.profile.name || "", goal: s.profile.goal || "general",
      minutes: { 20: 5, 40: 10, 80: 20, 120: 30 }[s.profile.dailyGoal] || 15,
      startLevel: s.profile.startLevel || "A1", startMode: "migrated", createdAt: s.profile.createdAt || Date.now()
    };
    for (const [id, v] of Object.entries(s.lessons || {})) {
      st.lessons[id] = { best: v.bestScore || 0, attempts: v.attempts || 1, completedAt: v.completedAt || Date.now(), mastered: (v.bestScore || 0) >= 0.8 };
    }
    for (const id of Object.keys(s.srs || {})) st.srs[id] = newCard();
    st.xpByDay = s.xpByDay || {};
    st.totalXp = s.totalXp || 0;
    if (s.streak) st.streak = s.streak;
    if (s.settings) Object.assign(st.settings, { accent: s.settings.accent || "en-GB", rate: s.settings.rate || 0.95 });
    st.migratedFrom = "v1";
    return st;
  } catch (e) { return null; }
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 2) return { ...fresh(), ...s, settings: { ...fresh().settings, ...s.settings } };
  } catch (e) { /* storage unavailable */ }
  return migrateV1() || fresh();
}

let state = load();
const subs = new Set();
export const get = () => state;
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };

let saveTimer = null;
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* quota or disabled */ }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(cloudSave, 4000);
}
export function update(fn, { silent = false } = {}) {
  fn(state);
  state.updatedAt = Date.now();
  persist();
  if (!silent) subs.forEach(f => f());
}
export function replace(next) {
  state = { ...fresh(), ...next, v: 2 };
  persist();
  subs.forEach(f => f());
}

// ---------------- cloud mirror (private per viewer) ----------------
let cloudDoc = null, writing = false, cloudStatus = "off";
export const cloud = () => cloudStatus;
async function cloudSave() {
  if (!cloudDoc || writing) return;
  writing = true;
  try { await cloudDoc.set({ json: JSON.stringify(state), updatedAt: state.updatedAt }); cloudStatus = "synced"; }
  catch (e) { cloudStatus = "error"; }
  writing = false;
}
onCaps(async name => {
  if (name !== "db" && name !== "user") return;
  if (!caps.db || !caps.user || cloudDoc) return;
  try {
    const id = await caps.user.id();
    if (!id) return;
    cloudDoc = caps.db.collection("data/users/" + id).doc("talaqa");
    const timer = new Promise(r => setTimeout(() => r(null), 10000));
    const snap = await Promise.race([cloudDoc.get(), timer]);
    const data = snap && (typeof snap.data === "function" ? snap.data() : snap);
    if (data && data.json && data.updatedAt > state.updatedAt) {
      const remote = JSON.parse(data.json);
      if (remote && remote.v === 2) { state = { ...fresh(), ...remote }; persist(); subs.forEach(f => f()); }
    } else cloudSave();
    cloudStatus = "synced";
  } catch (e) { cloudStatus = "error"; }
});

// ---------------- actions ----------------
export function addXp(n) {
  if (n <= 0) return;
  update(s => {
    const d = dayKey();
    s.totalXp += n;
    s.xpByDay[d] = (s.xpByDay[d] || 0) + n;
    if (s.streak.lastDay !== d) {
      const cur = s.streak.lastDay === addDays(d, -1) ? s.streak.current + 1 : 1;
      s.streak = { current: cur, longest: Math.max(s.streak.longest, cur), lastDay: d };
    }
  });
}
export function streakNow(s = state) {
  const d = dayKey();
  return s.streak.lastDay === d || s.streak.lastDay === addDays(d, -1) ? s.streak.current : 0;
}
export function recordAnswer(skill, ok, key, ref) {
  update(s => {
    const k = SKILLS.includes(skill) ? skill : "grammar";
    s.skills[k] = { c: s.skills[k].c + (ok ? 1 : 0), t: s.skills[k].t + 1 };
    if (!key || !ref) return; // only lesson exercises are kept as "my mistakes"
    if (ok) {
      if (s.mistakes[key]) { s.mistakes[key].count -= 1; if (s.mistakes[key].count <= 0) delete s.mistakes[key]; }
    } else s.mistakes[key] = { count: (s.mistakes[key]?.count || 0) + 1, lastAt: Date.now(), ref };
  }, { silent: true });
}
export function completeLesson(id, score, vocabIds) {
  update(s => {
    const prev = s.lessons[id];
    s.lessons[id] = {
      best: Math.max(prev?.best || 0, score), attempts: (prev?.attempts || 0) + 1,
      completedAt: prev?.completedAt || Date.now(), mastered: (prev?.mastered || false) || score >= 0.8
    };
    for (const v of vocabIds) if (!s.srs[v]) s.srs[v] = newCard();
  });
}
export function passCheck(unitId, score, lessonIds) {
  update(s => {
    const prev = s.checks[unitId];
    s.checks[unitId] = { best: Math.max(prev?.best || 0, score), passedAt: score >= 0.8 ? (prev?.passedAt || Date.now()) : prev?.passedAt || null };
    if (score >= 0.8) for (const id of lessonIds) if (!s.lessons[id]) s.lessons[id] = { best: score, attempts: 0, completedAt: Date.now(), mastered: true, testedOut: true };
  });
}
export function reviewCard(id, grade) {
  update(s => {
    s.srs[id] = schedule(s.srs[id] || newCard(), grade);
    const d = dayKey();
    s.reviewsByDay[d] = (s.reviewsByDay[d] || 0) + 1;
  }, { silent: true });
}
export function markTask(task) {
  update(s => {
    const d = dayKey();
    s.doneToday = { [d]: { ...(s.doneToday[d] || {}), [task]: true } };
  }, { silent: true });
}
export const doneToday = task => !!(state.doneToday[dayKey()] || {})[task];
