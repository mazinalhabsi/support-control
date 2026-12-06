#!/usr/bin/env node
// Builds dist/talaqa.html: the whole Talaqa v2 app (site/) in ONE self-contained HTML file.
// CSS, the test engine, the item bank, every ES module and the curriculum data are inlined, so the
// file opens from any static host, from a file share, or straight from disk (file://).
// Only the web fonts still come from Google Fonts; without internet the system fonts are used.
//
//   node tools/build-single.mjs [out.html]
//
// The modules are joined without a third-party bundler. This works because the code base keeps to a
// small subset of module syntax, which the script checks and refuses to build otherwise:
//   import { a, b as c } from "./x.js";      (one line, relative path)
//   import("./views/x.js")                   (literal path)
//   export const | function | async function | class name
//   export { a, b };
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, join, posix, relative } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = join(root, "site");
const out = process.argv[2] || join(root, "dist", "talaqa.html");
const read = p => readFileSync(join(site, p), "utf8");
const fail = msg => { console.error("build-single: " + msg); process.exit(1); };

// Text that would end or confuse an inline <script> or <style> element.
function inlineSafe(text, where) {
  if (/<\/(script|style)/i.test(text) || text.includes("<!--")) fail(`${where} contains "</script", "</style" or "<!--"`);
  return text;
}

// ---------------- modules ----------------
const IMPORT = /^import \{([^}]*)\} from "([^"]+)";[ \t]*$/gm;
const DYNAMIC = /\bimport\("([^"]+)"\)/g;
const EXPORT_DECL = /^export (const|function|async function|class) ([A-Za-z_$][\w$]*)/gm;
const EXPORT_LIST = /^export \{([^}]*)\};[ \t]*$/gm;

const modules = new Map(); // path -> { deps, code }
const resolve = (from, spec) => {
  if (!spec.startsWith(".")) fail(`${from}: only relative imports are supported ("${spec}")`);
  return posix.normalize(posix.join(posix.dirname(from), spec));
};

function load(path) {
  if (modules.has(path)) return;
  let src = read(path);
  const deps = new Set();
  const names = [];
  src = src.replace(IMPORT, (_, list, spec) => {
    const dep = resolve(path, spec);
    deps.add(dep);
    const binds = list.split(",").map(s => s.trim()).filter(Boolean)
      .map(b => { const [a, as] = b.split(/\s+as\s+/); return as ? `${a}: ${as}` : a; });
    return `const { ${binds.join(", ")} } = __m[${JSON.stringify(dep)}];`;
  });
  src = src.replace(DYNAMIC, (_, spec) => {
    const dep = resolve(path, spec);
    deps.add(dep);
    return `Promise.resolve(__m[${JSON.stringify(dep)}])`;
  });
  src = src.replace(EXPORT_DECL, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
  src = src.replace(EXPORT_LIST, (_, list) => { names.push(...list.split(",").map(s => s.trim()).filter(Boolean)); return ""; });
  // anything module-like left over is syntax this script does not understand
  const left = src.match(/^\s*(import\s|export\s)|\bimport\.meta\b|\bimport\s*\(/m);
  if (left) fail(`${path}: unsupported module syntax near "${left[0].trim()}"`);
  modules.set(path, { deps, names, code: src });
  for (const d of deps) load(d);
}
load("js/main.js");

// dependency order (every module runs after the modules it imports)
const order = [], state = new Map();
function visit(p, chain = []) {
  if (state.get(p) === "done") return;
  if (state.get(p) === "busy") fail(`circular import: ${[...chain, p].join(" -> ")}`);
  state.set(p, "busy");
  for (const d of modules.get(p).deps) visit(d, [...chain, p]);
  state.set(p, "done");
  order.push(p);
}
visit("js/main.js");

const bundle = order.map(p => {
  const m = modules.get(p);
  return `// ---- ${p} ----\n__m[${JSON.stringify(p)}] = (() => {\n${m.code.trimEnd()}\nreturn { ${m.names.join(", ")} };\n})();`;
}).join("\n\n");

// ---------------- data ----------------
const data = {};
for (const f of ["data/course.json", "data/readings.json", "data/pronunciation.json"]) data[f] = JSON.parse(read(f));
// "<" only occurs inside JSON strings, where < is the same character
const dataJson = JSON.stringify(data).replace(/</g, "\\u003c");

// ---------------- page ----------------
let html = read("index.html");
const swap = (from, to) => {
  if (!html.includes(from)) fail(`index.html no longer contains ${from}`);
  html = html.replace(from, () => to);
};
swap(`<link rel="stylesheet" href="css/app.css">`, `<style>\n${inlineSafe(read("css/app.css"), "css/app.css")}\n</style>`);
swap(`<script src="lib/engine.js"></script>`, `<script>\n${inlineSafe(read("lib/engine.js"), "lib/engine.js")}\n</script>`);
swap(`<script src="lib/bank.js"></script>`, `<script>\n${inlineSafe(read("lib/bank.js"), "lib/bank.js")}\n</script>`);
swap(`<script type="module" src="js/main.js"></script>`,
  `<script type="application/json" id="tq-data">${dataJson}</script>\n` +
  `<script type="module">\n// Talaqa v2, single-file build of site/ (tools/build-single.mjs). Edit site/, not this file.\n` +
  `const __m = Object.create(null);\n\n${inlineSafe(bundle, "the module bundle")}\n</script>`);
if (/<script[^>]*\ssrc=|<link[^>]*\shref="(?!https?:)/.test(html)) fail("index.html still loads a local file");

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
const kb = n => (n / 1024).toFixed(0) + " KB";
console.log(`${relative(root, out)}: ${order.length} modules, ${kb(Buffer.byteLength(html))}`);
