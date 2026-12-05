#!/usr/bin/env node
/* Extracts content from the legacy compiled bundle (legacy/talaqa-v1.html):
 *   legacy/course.json         6 levels → units → lessons
 *   legacy/readings.json       graded reading library
 *   legacy/pronunciation.json  pronunciation lab topics
 * Each block is sliced from the bundle and evaluated in an isolated VM context
 * (no require, process or fs) together with the bundle's own data helpers.
 * Usage: node tools/extract-course.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "legacy/talaqa-v1.html"), "utf8");

function sliceBalanced(token) {
  const i = html.indexOf(token);
  if (i < 0) throw new Error(`not found: ${token}`);
  let k = i + token.length - 1, depth = 0, quote = null, escape = false;
  for (; k < html.length; k++) {
    const c = html[k];
    if (quote) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if ("[{(".includes(c)) depth++;
    else if ("]})".includes(c) && --depth === 0) return html.slice(i + token.length - 1, k + 1);
  }
  throw new Error(`unbalanced: ${token}`);
}

const hStart = html.indexOf("w=(t,A)=>({en:t,ar:A})");
const hEnd = html.indexOf("p8={id:\"A1\"", hStart);
const helpers = "const " + html.slice(hStart, hEnd).replace(/,$/, ";") +
  "\nconst yA=(t,A,a,i)=>({...L(t,A,a,i),skill:\"reading\"});\n";

const cEnd = html.indexOf("Ks=[p8,w8,v8,y8,B8,b8];", hStart) + "Ks=[p8,w8,v8,y8,B8,b8];".length;
const run = code => {
  const box = { out: null };
  vm.runInNewContext(code, box, { timeout: 5000 });
  return JSON.parse(box.out);
};

const course = run("const " + html.slice(hStart, cEnd) + "\nout = JSON.stringify(Ks);");
const readings = run(helpers + "out = JSON.stringify(" + sliceBalanced("Tj=[") + ");");
const pron = run(helpers + "out = JSON.stringify(" + sliceBalanced("jj=[") + ");");

fs.writeFileSync(path.join(root, "legacy/course.json"), JSON.stringify(course, null, 1));
fs.writeFileSync(path.join(root, "legacy/readings.json"), JSON.stringify(readings, null, 1));
fs.writeFileSync(path.join(root, "legacy/pronunciation.json"), JSON.stringify(pron, null, 1));
const lessons = course.reduce((a, l) => a + l.units.reduce((b, u) => b + u.lessons.length, 0), 0);
console.log(`course: ${course.length} levels, ${lessons} lessons; readings: ${readings.length}; pronunciation topics: ${pron.length}`);
