// Shared helpers: escaping, Arabic number formatting, dates, randomness, answer matching, icons.

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** Escape Arabic text that contains English or IPA, isolating each Latin run so slashes,
 *  brackets and punctuation keep their order inside right-to-left text. */
export function mix(s) {
  const str = String(s ?? "");
  const re = /["“‘(]?[A-Za-z\/ɪʊəʌɒθðʃʒŋɜɔæ][^\u0600-\u06FF«»،؛؟]*[A-Za-z0-9\/.!?)\]ːɪʊəʌɒθðʃʒŋɜɔæ'’"]|[A-Za-z]/g;
  let out = "", last = 0, m;
  while ((m = re.exec(str))) {
    let t = m[0];
    // A closing bracket with no opening one in the run, and sentence punctuation at its end, belong to
    // the surrounding Arabic sentence (e.g. "(a في apple)."): leave them outside the LTR isolate.
    // Quoted English keeps its own punctuation.
    if (!/^["“‘]/.test(t)) {
      let depth = 0;
      for (let i = 0; i < t.length; i++) {
        if (t[i] === "(") depth++;
        else if (t[i] === ")") { if (!depth) { t = t.slice(0, i); break; } depth--; }
      }
      t = t.replace(/[\s.,!?]+$/, "") || t;
    }
    out += esc(str.slice(last, m.index)) + `<bdi dir="ltr">${esc(t)}</bdi>`;
    last = re.lastIndex = m.index + t.length;
  }
  return out + esc(str.slice(last));
}
const nf = new Intl.NumberFormat("ar-EG");
const pf = new Intl.NumberFormat("ar-EG", { style: "percent", maximumFractionDigits: 0 });
export const num = n => nf.format(n);
export const pct = x => pf.format(x);

export const LEVELS = ["F", "A1", "A2", "B1", "B2", "C1", "C2"];
export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const LV_AR = { F: "الأساس", A1: "المبتدئ", A2: "الأساسي", B1: "المتوسط", B2: "فوق المتوسط", C1: "المتقدم", C2: "الإتقان" };
export const SKILL_AR = { grammar: "القواعد", vocabulary: "المفردات", vocab: "المفردات", listening: "الاستماع", reading: "القراءة", writing: "الكتابة", speaking: "التحدث" };
export const lvVar = l => `var(--${l})`;
export const lvChip = l => `<span class="lv" style="--lc:${lvVar(l)}">${l === "F" ? "Pre-A1" : l}</span>`;

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(y, m - 1, d);
  t.setDate(t.getDate() + n);
  return dayKey(t);
}
export function lastDays(n, end = dayKey()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}
const AR_DAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
export function dayName(key) {
  const [y, m, d] = key.split("-").map(Number);
  return AR_DAYS[new Date(y, m - 1, d).getDay()];
}

export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, r = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = (arr, n, r) => shuffle(arr, r).slice(0, n);

// ---------- answer matching ----------
const CONTR = [
  [/\bi'm\b/g, "i am"], [/\byou're\b/g, "you are"], [/\bwe're\b/g, "we are"], [/\bthey're\b/g, "they are"],
  [/\bhe's\b/g, "he is"], [/\bshe's\b/g, "she is"], [/\bit's\b/g, "it is"], [/\bthat's\b/g, "that is"],
  [/\bthere's\b/g, "there is"], [/\bwhat's\b/g, "what is"], [/\bwhere's\b/g, "where is"], [/\bwho's\b/g, "who is"],
  [/\bi've\b/g, "i have"], [/\byou've\b/g, "you have"], [/\bwe've\b/g, "we have"], [/\bthey've\b/g, "they have"],
  [/\bi'll\b/g, "i will"], [/\byou'll\b/g, "you will"], [/\bhe'll\b/g, "he will"], [/\bshe'll\b/g, "she will"],
  [/\bwe'll\b/g, "we will"], [/\bthey'll\b/g, "they will"], [/\bit'll\b/g, "it will"],
  [/\bi'd\b/g, "i would"], [/\byou'd\b/g, "you would"], [/\bwe'd\b/g, "we would"], [/\bthey'd\b/g, "they would"], [/\bhe'd\b/g, "he would"], [/\bshe'd\b/g, "she would"],
  [/\bcan't\b/g, "cannot"], [/\bcan not\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bshan't\b/g, "shall not"],
  [/\b(\w+)n't\b/g, "$1 not"]
];
export function norm(s) {
  let t = String(s ?? "").toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"')
    .replace(/[،؟]/g, m => (m === "،" ? "," : "?"))
    .replace(/\s+/g, " ").trim();
  for (const [re, to] of CONTR) t = t.replace(re, to);
  return t.replace(/[.,!?;:"()\-—–…]/g, " ").replace(/\s+/g, " ").trim();
}
export function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
/** Compare a typed answer with accepted answers. Returns {ok, close, best}. */
export function matchText(input, answers) {
  const a = norm(input);
  if (!a) return { ok: false, close: false, best: answers[0] };
  let best = answers[0], bestD = Infinity;
  for (const ans of answers) {
    const d = lev(a, norm(ans));
    if (d < bestD) { bestD = d; best = ans; }
  }
  if (bestD === 0) return { ok: true, close: false, best };
  const len = norm(best).length;
  // one slip per ~12 characters counts as a spelling slip, not a wrong answer
  const tolerance = len >= 6 ? Math.max(1, Math.floor(len / 12)) : 0;
  return { ok: bestD <= tolerance, close: bestD <= tolerance, best };
}
export const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;

// ---------- icons (stroke, 24 grid) ----------
const P = {
  today: '<path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  course: '<path d="M4 20V10l8-6 8 6v10"/><path d="M9 20v-6h6v6"/>',
  review: '<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v11"/>',
  practice: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  library: '<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2z"/><path d="M20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>',
  write: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  pron: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>',
  passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8.5 17h7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  fwd: '<path d="M15 6l-6 6 6 6"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1.5 1 2 2 2 3 1-2 1-4 1-7z"/>',
  slow: '<path d="M3 15h12a3 3 0 0 0 0-6c-1 0-2 .5-2.5 1.3"/><circle cx="17" cy="9" r="0"/><path d="M5 15v3M11 15v3"/>'
};
export const icon = (name, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;

export function toast(text) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}


// --------------- dialog helper (no browser alert/confirm) ---------------
export function dialog(title, bodyHtml, actions) {
  const d = document.getElementById("dlg");
  document.getElementById("dlgT").textContent = title;
  document.getElementById("dlgB").innerHTML = bodyHtml;
  const box = document.getElementById("dlgA");
  box.innerHTML = "";
  for (const a of actions) {
    const b = document.createElement("button");
    b.className = "btn " + (a.cls || "");
    b.textContent = a.label;
    b.onclick = () => { if (a.run && a.run() === false) return; d.hidden = true; };
    box.appendChild(b);
  }
  d.hidden = false;
  box.querySelector("button")?.focus();
  d.onkeydown = e => { if (e.key === "Escape") d.hidden = true; };
}
