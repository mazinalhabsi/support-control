// Talaqa v2 — boot, navigation and hash router.
import { icon, esc, num, toast } from "./util.js";
import { initCaps, stopSpeaking } from "./caps.js";
import { get, subscribe } from "./store.js";
import { loadContent } from "./content.js";
import { dueCount } from "./views/review.js";

const NAV = [
  { r: "today", t: "اليوم", i: "today", tab: true },
  { r: "course", t: "المنهج", i: "course", tab: true },
  { r: "review", t: "المراجعة", i: "review", tab: true },
  { r: "practice", t: "التدريب", i: "practice", tab: true },
  { sep: true },
  { r: "talk", t: "محادثة", i: "talk" },
  { r: "write", t: "الكتابة", i: "write" },
  { r: "pron", t: "النطق", i: "pron" },
  { r: "library", t: "المكتبة", i: "library" },
  { sep: true },
  { r: "passport", t: "جواز اللغة", i: "passport" },
  { r: "preferences", t: "الإعدادات", i: "settings" },
  { r: "more", t: "المزيد", i: "more", tabOnly: true }
];
// which nav entry lights up for each route
const OWNER = {
  lesson: "course", check: "course", exit: "course", "test-placement": "course",
  reading: "library", "pron-topic": "pron", mistakes: "practice", more: "more"
};

const VIEWS = {
  today: () => import("./views/today.js"),
  course: () => import("./views/course.js"),
  lesson: () => import("./views/lesson.js"),
  check: () => import("./views/lesson.js"),
  review: () => import("./views/review.js"),
  practice: () => import("./views/review.js"),
  mistakes: () => import("./views/review.js"),
  library: () => import("./views/library.js"),
  reading: () => import("./views/library.js"),
  write: () => import("./views/write.js"),
  talk: () => import("./views/talk.js"),
  pron: () => import("./views/pron.js"),
  "pron-topic": () => import("./views/pron.js"),
  passport: () => import("./views/passport.js"),
  preferences: () => import("./views/settings.js"),
  more: () => import("./views/settings.js"),
  "test-placement": () => import("./views/tests.js"),
  exit: () => import("./views/tests.js"),
  welcome: () => import("./views/welcome.js")
};

const app = document.getElementById("app");
let cleanup = null, current = null, live = false;

function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#/, "")) || "today";
  const m = h.match(/^(lesson|check|exit|reading|pron)-(.+)$/);
  if (m) return { name: m[1] === "pron" ? "pron-topic" : m[1], arg: m[2] };
  return { name: VIEWS[h] ? h : "today", arg: null };
}

export function go(hash) {
  if (location.hash === "#" + hash) route();
  else location.hash = hash;
}

function renderNav(active) {
  const due = dueCount();
  const link = (n, tab) => `<a href="#${n.r}" ${active === n.r ? 'aria-current="page"' : ""}>${icon(n.i)}<span>${n.t}${n.r === "review" && due ? ` <span class="chip num" style="padding:0 7px;font-size:11px">${num(due)}</span>` : ""}</span></a>`;
  document.getElementById("rail").innerHTML = `<div class="brand"><b class="en">Talaqa</b> طلاقة</div>` +
    NAV.filter(n => !n.tabOnly).map(n => n.sep ? '<div class="sep"></div>' : link(n)).join("");
  document.getElementById("tabs").innerHTML = NAV.filter(n => n.tab || n.tabOnly).map(n => link(n, true)).join("");
}

async function route(soft = false) {
  const st = get();
  let { name, arg } = parse();
  if (!st.profile && name !== "welcome" && name !== "test-placement") { location.replace("#welcome"); return; }
  if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
  stopSpeaking();
  current = { name, arg };
  const owner = OWNER[name] || name;
  renderNav(owner);
  document.body.dataset.route = name;
  try {
    const mod = await VIEWS[name]();
    if (current.name !== name || current.arg !== arg) return; // navigated away while loading
    const out = mod.render(app, { name, arg, go, refresh: () => route(true) });
    cleanup = typeof out === "function" ? out : out && out.cleanup;
    live = !!(out && out.live);
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="sheet"><h2>حدث خطأ غير متوقع</h2><p class="muted">${esc(e.message || e)}</p><a class="btn" href="#today">العودة إلى اليوم</a></div>`;
  }
  if (!soft) { window.scrollTo({ top: 0 }); app.focus({ preventScroll: true }); }
}

async function boot() {
  initCaps();
  try { await loadContent(); }
  catch (e) {
    app.innerHTML = `<div class="sheet"><h2>تعذّر تحميل المنهج</h2><p class="muted">${esc(e.message || e)}</p></div>`;
    return;
  }
  window.addEventListener("hashchange", route);
  subscribe(() => {
    renderNav(OWNER[current?.name] || current?.name);
    if (live) route(true);
  });
  if (get().migratedFrom === "v1" && !get().migrationShown) toast("نقلنا تقدّمك من النسخة السابقة");
  route();
}
boot();
