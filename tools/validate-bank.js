#!/usr/bin/env node
/* Lints the placement item bank. Exit code 1 on any error.
 * Usage: node tools/validate-bank.js
 */
"use strict";
const path = require("path");
const bank = require(path.join(__dirname, "../placement/bank.js"));
const course = require(path.join(__dirname, "../legacy/course.json"));

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const SKILLS = ["grammar", "vocab", "reading", "listening"];
const lessonIds = new Set(course.flatMap(l => l.units.flatMap(u => u.lessons.map(x => x.id))));

const errors = [];
const warn = [];
const ids = new Set();
const table = {};
let total = 0;

function checkItem(it, where) {
  if (ids.has(it.id)) errors.push(`${where}: duplicate id ${it.id}`);
  ids.add(it.id);
  if (!LEVELS.includes(it.lvl)) errors.push(`${it.id}: bad level ${it.lvl}`);
  if (!SKILLS.includes(it.skill)) errors.push(`${it.id}: bad skill ${it.skill}`);
  if (![-1, 0, 1].includes(it.d)) errors.push(`${it.id}: d must be -1/0/1`);
  if (!Array.isArray(it.opts) || it.opts.length !== 4) errors.push(`${it.id}: needs exactly 4 options`);
  else {
    const norm = it.opts.map(o => o.trim().toLowerCase());
    if (new Set(norm).size !== 4) errors.push(`${it.id}: duplicate options`);
    if (norm.some(o => !o)) errors.push(`${it.id}: empty option`);
    // the key must not be uniquely the longest by a wide margin (test-wise cue)
    const lens = it.opts.map(o => o.length);
    const others = Math.max(...lens.slice(1));
    if (lens[0] > others * 1.6 && lens[0] - others > 12) warn.push(`${it.id}: key much longer than distractors (length cue)`);
  }
  if (!it.stem || typeof it.stem !== "string") errors.push(`${it.id}: missing stem`);
  if ((it.skill === "grammar" || it.skill === "vocab") && !/___|\?|…|"|correct|connotation|formal|opening/i.test(it.stem))
    warn.push(`${it.id}: stem has no gap or question`);
  if (it.lesson && !lessonIds.has(it.lesson)) errors.push(`${it.id}: unknown lesson ${it.lesson}`);
  const k = `${it.lvl}|${it.skill}`;
  table[k] = (table[k] || 0) + 1;
  total++;
}

for (const u of bank.units) {
  if (u.items) {
    if (ids.has(u.id)) errors.push(`duplicate testlet id ${u.id}`);
    ids.add(u.id);
    if (u.skill === "reading" && !u.text) errors.push(`${u.id}: reading testlet without text`);
    if (u.skill === "listening" && !(u.script && u.script.length)) errors.push(`${u.id}: listening testlet without script`);
    u.items.forEach(it => checkItem(it, u.id));
  } else checkItem(u, u.id);
}

// key position cue: in source the key is always options[0]; the engine must shuffle.
console.log(`Item bank ${bank.version}: ${total} scored items in ${bank.units.length} units\n`);
console.log("level  " + SKILLS.map(s => s.padStart(10)).join("") + "     total");
for (const l of LEVELS) {
  const row = SKILLS.map(s => table[`${l}|${s}`] || 0);
  console.log(l.padEnd(7) + row.map(n => String(n).padStart(10)).join("") + String(row.reduce((a, b) => a + b, 0)).padStart(10));
  if (Math.min(...row) < 3) errors.push(`${l}: every skill needs >= 3 items`);
}
const mapped = [...ids].length;
const withLesson = bank.units.flatMap(u => u.items || [u]).filter(i => i.lesson).length;
console.log(`\nItems linked to an existing lesson: ${withLesson}`);
if (warn.length) console.log("\nWarnings:\n  " + warn.join("\n  "));
if (errors.length) {
  console.error("\nErrors:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log("\nOK: no errors");
