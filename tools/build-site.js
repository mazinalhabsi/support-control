#!/usr/bin/env node
// Copies the shared data and the placement engine into site/ so the app is self-contained.
// Run after changing legacy/*.json or placement/{engine,bank}.js:  node tools/build-site.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
  fs.copyFileSync(path.join(root, from), path.join(root, to));
  console.log(`${from} → ${to}`);
};
copy("legacy/course.json", "site/data/course.json");
copy("legacy/readings.json", "site/data/readings.json");
copy("legacy/pronunciation.json", "site/data/pronunciation.json");
copy("placement/engine.js", "site/lib/engine.js");
copy("placement/bank.js", "site/lib/bank.js");
