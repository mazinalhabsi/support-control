#!/usr/bin/env node
/* Reproduces the content statistics quoted in docs/01-evaluation.md.
 * Usage: node tools/audit-course.js
 */
"use strict";
const path = require("path");
const course = require(path.join(__dirname, "../legacy/course.json"));

const rows = [];
let mcq = 0, mcqNoExplain = 0, threeOpt = 0;
for (const L of course) {
  const lessons = L.units.flatMap(u => u.lessons);
  const ex = lessons.flatMap(l => l.exercises);
  const dialogueWords = lessons.reduce((a, l) => a + l.dialogue.reduce((b, d) => b + d.en.split(/\s+/).length, 0), 0);
  for (const e of ex) if (e.type === "mcq") {
    mcq++;
    if (!e.explain) mcqNoExplain++;
    if (e.options.length === 3) threeOpt++;
  }
  rows.push({
    level: L.id, claimedHours: L.hours, units: L.units.length, lessons: lessons.length,
    words: lessons.reduce((a, l) => a + l.vocab.length, 0), exercises: ex.length, dialogueWords
  });
}
console.table(rows);
const tot = k => rows.reduce((a, r) => a + r[k], 0);
console.log(`Total: ${tot("lessons")} lessons, ${tot("words")} words, ${tot("exercises")} exercises`);
console.log(`Multiple-choice: ${mcq}; without explanation: ${mcqNoExplain}; with only 3 options: ${threeOpt}`);
console.log(`Estimated study time at ~30 min/lesson: ${(tot("lessons") * 0.5).toFixed(0)} h (claimed for C2: ${rows.at(-1).claimedHours} h)`);
