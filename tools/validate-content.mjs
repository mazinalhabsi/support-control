#!/usr/bin/env node
// Validates every lesson (legacy + Foundations + new), reading and can-do statement against the
// schema the app expects. Run: node tools/validate-content.mjs
import { readFileSync } from "fs";
import { FOUNDATIONS } from "../site/content/foundations.js";
import { EXTRA_LESSONS } from "../site/content/extra-lessons.js";
import { EXTRA_READINGS } from "../site/content/readings-extra.js";
import { CANDO } from "../site/content/cando.js";

const course = JSON.parse(readFileSync(new URL("../site/data/course.json", import.meta.url)));
const readings = JSON.parse(readFileSync(new URL("../site/data/readings.json", import.meta.url)));
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const norm = s => String(s).toLowerCase().replace(/[’']/g, "'").replace(/[.,!?;:"()]/g, " ").replace(/\s+/g, " ").trim();
const bi = (o, where, what) => { if (!o || typeof o.en !== "string" || typeof o.ar !== "string" || !o.en || !o.ar) err(where, `${what} needs {en, ar}`); };

function checkExercise(e, where, levelId) {
  switch (e.type) {
    case "mcq":
      if (!Array.isArray(e.options) || e.options.length < 2) err(where, "mcq needs 2+ options");
      if (!(e.answer >= 0 && e.answer < e.options.length)) err(where, "mcq answer out of range");
      if (new Set(e.options).size !== e.options.length) err(where, "mcq duplicate options");
      if (!e.prompt && !e.promptAr && !e.audio) err(where, "mcq without prompt or audio");
      break;
    case "gap":
      if (!e.sentence?.includes("___")) err(where, "gap without ___");
      if (!e.answers?.length) err(where, "gap without answers");
      break;
    case "fix": {
      const toks = e.sentence.split(/\s+/).map(t => norm(t));
      if (!norm(e.wrong).split(" ").some(w => toks.some(t => t === w || t.split(" ").includes(w)))) err(where, `fix: "${e.wrong}" not found in sentence`);
      if (!e.correct) err(where, "fix without correct");
      break;
    }
    case "order":
      if (!e.en || !e.ar) err(where, "order needs en + ar");
      if (e.en.split(/\s+/).length > 14) err(where, "order sentence too long for tokens");
      break;
    case "translate": if (!e.ar || !e.answers?.length) err(where, "translate needs ar + answers"); break;
    case "listen": if (!e.text) err(where, "listen needs text"); break;
    case "match":
      if (!Array.isArray(e.pairs) || e.pairs.length < 3) err(where, "match needs 3+ pairs");
      if (new Set(e.pairs.map(p => p[1])).size !== e.pairs.length) err(where, "match duplicate right side");
      break;
    case "tf": if (typeof e.answer !== "boolean" || !e.statement) err(where, "tf needs statement + boolean"); break;
    default: err(where, `unknown exercise type ${e.type}`);
  }
  if (e.explain) bi(e.explain, where, "explain");
}

function checkLesson(l, levelId) {
  const w = `${levelId}/${l.id}`;
  bi(l.title, w, "title");
  if (!l.objectives?.length) err(w, "no objectives");
  for (const v of l.vocab || []) if (!v.word || !v.ar) err(w, `vocab item incomplete: ${v.word}`);
  const words = (l.vocab || []).map(v => v.word);
  if (new Set(words).size !== words.length) err(w, "duplicate vocab words");
  for (const d of l.dialogue || []) if (!d.speaker || !d.en || !d.ar) err(w, "dialogue line incomplete");
  if (!l.grammar) err(w, "no grammar");
  else {
    bi(l.grammar.title, w, "grammar.title");
    bi(l.grammar.explanation, w, "grammar.explanation");
    for (const r of l.grammar.table?.rows || []) if (r.length !== l.grammar.table.headers.length) err(w, "grammar table row width");
  }
  if ((l.exercises || []).length < 8) err(w, `only ${(l.exercises || []).length} exercises`);
  (l.exercises || []).forEach((e, k) => checkExercise(e, `${w}#${k}`, levelId));
  if (!l.writing?.prompt || !l.writing.model) err(w, "writing task incomplete");
}

const ids = new Set();
const allLessons = [];
for (const U of FOUNDATIONS.units) for (const l of U.lessons) allLessons.push(["F", l]);
for (const L of course) for (const U of L.units) for (const l of U.lessons) allLessons.push([L.id, l]);
const known = new Set(allLessons.map(([, l]) => l.id));
for (const x of EXTRA_LESSONS) {
  if (!known.has(x.after)) err(x.lesson.id, `anchor ${x.after} not found (it must be a course lesson or an earlier extra lesson)`);
  known.add(x.lesson.id);
  allLessons.push([x.lesson.id.slice(0, 2).toUpperCase(), x.lesson]);
}
for (const [lv, l] of allLessons) { if (ids.has(l.id)) err(l.id, "duplicate lesson id"); ids.add(l.id); checkLesson(l, lv); }

const rids = new Set();
for (const r of [...readings, ...EXTRA_READINGS]) {
  if (rids.has(r.id)) err(r.id, "duplicate reading id");
  rids.add(r.id);
  if (!r.paragraphs?.length || !r.questions?.length) err(r.id, "reading incomplete");
  r.questions.forEach((q, k) => checkExercise(q, `${r.id}#q${k}`, r.level));
  for (const g of r.glossary || []) if (!r.paragraphs.join(" ").toLowerCase().includes(g.word.replace(/\s*\(.*?\)/g, "").toLowerCase())) err(r.id, `glossary word "${g.word}" not in text`);
}
const cids = new Set();
for (const [lv, list] of Object.entries(CANDO)) for (const c of list) {
  if (cids.has(c.id)) err(c.id, "duplicate can-do id");
  cids.add(c.id);
  if (!["listening", "reading", "speaking", "writing"].includes(c.skill)) err(c.id, "bad skill");
}

const nLessons = allLessons.length, nEx = allLessons.reduce((a, [, l]) => a + l.exercises.length, 0);
console.log(`${nLessons} lessons, ${nEx} exercises, ${rids.size} readings, ${cids.size} can-do statements`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("content OK");
