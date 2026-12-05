#!/usr/bin/env node
/* Extracts the curriculum data from the legacy compiled bundle into legacy/course.json.
 * The bundle defines helper constructors (w, B, L, …) and six level objects
 * assembled as `Ks=[p8,w8,v8,y8,B8,b8]`. We slice that self-contained block and
 * evaluate it in an isolated VM context (no access to require, process or fs).
 * Usage: node tools/extract-course.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "../legacy/talaqa-v1.html"), "utf8");
const start = html.indexOf("w=(t,A)=>({en:t,ar:A})");
const endMarker = "Ks=[p8,w8,v8,y8,B8,b8];";
const end = html.indexOf(endMarker, start);
if (start < 0 || end < 0) throw new Error("curriculum block not found: the bundle layout changed");
const code = "const " + html.slice(start, end + endMarker.length) + "\nresult = JSON.stringify(Ks);";
const sandbox = { result: null };
vm.runInNewContext(code, sandbox, { timeout: 5000 });
const course = JSON.parse(sandbox.result);
fs.writeFileSync(path.join(__dirname, "../legacy/course.json"), JSON.stringify(course, null, 1));
console.log(`legacy/course.json: ${course.length} levels, ${course.reduce((a, l) => a + l.units.reduce((b, u) => b + u.lessons.length, 0), 0)} lessons`);
