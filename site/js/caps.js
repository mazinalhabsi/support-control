// Optional platform capabilities (inside Claude): Claude voices (tts), dictation, AI (sample),
// per-person cloud storage (db + user). Everything degrades to browser features or hides.

export const caps = { tts: null, dictation: null, sample: null, db: null, user: null };
const listeners = new Set();
export const onCaps = f => { listeners.add(f); return () => listeners.delete(f); };

export function initCaps() {
  const use = window.claude && window.claude.use;
  if (typeof use !== "function") return;
  for (const name of Object.keys(caps)) {
    Promise.resolve(window.claude.use(name)).then(ns => {
      caps[name] = ns || null;
      listeners.forEach(f => f(name));
    }).catch(() => {});
  }
}

// ---------------- speech output ----------------
const VOICE = { a: "airy", b: "rounded", n: "buttery" };
let speakingId = null, lineCb = null, lineHooked = false;
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

export const canSpeak = () => !!(caps.tts || synth);

function browserVoices(accent) {
  if (!synth) return [];
  const all = synth.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  const pref = all.filter(v => v.lang.replace("_", "-").toLowerCase() === accent.toLowerCase());
  return [...pref, ...all];
}

/**
 * Speak English text or dialogue lines.
 * lines: string | Array<{text, who: "a"|"b"|"n"}>
 * opts: {rate, accent, id, onEnd(ok), onLine(index)}
 */
export function speak(lines, opts = {}) {
  const list = typeof lines === "string" ? [{ text: lines, who: "n" }] : lines;
  const rate = Math.min(1.5, Math.max(0.7, opts.rate || 1));
  stopSpeaking();
  speakingId = opts.id || "x";
  const myId = speakingId;
  const done = ok => { if (speakingId === myId) speakingId = null; opts.onEnd && opts.onEnd(ok); };

  if (caps.tts) {
    const payload = list.map((l, i) => ({ text: l.text.slice(0, 2000), voice: VOICE[l.who] || VOICE.n, language: "en", rate, id: `${myId}:${i}` }));
    lineCb = opts.onLine ? ({ id }) => { const m = String(id || "").split(":"); if (m[0] === myId) opts.onLine(+m[1]); } : null;
    if (!lineHooked && typeof caps.tts.onLine === "function") { lineHooked = true; caps.tts.onLine(e => lineCb && lineCb(e)); }
    Promise.resolve(caps.tts.speak(payload)).then(() => done(true), err => {
      // only fall back to the browser voice when Claude voices are switched off for this viewer
      if (err && err.code === "not_granted") { caps.tts = null; fallback(); } else done(false);
    });
    return;
  }
  fallback();

  function fallback() {
    if (!synth) { done(false); return; }
    synth.cancel();
    const voices = browserVoices(opts.accent || "en-GB");
    const a = voices[0] || null;
    const b = voices.find(v => v !== a && v.lang === (a && a.lang)) || voices.find(v => v !== a) || a;
    const parts = [];
    list.forEach((l, li) => { for (const s of l.text.match(/[^.!?]+[.!?]*/g) || [l.text]) parts.push({ who: l.who, text: s.trim(), line: li }); });
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.text);
      const v = p.who === "b" ? b : a;
      if (v) u.voice = v;
      u.lang = (v && v.lang) || opts.accent || "en-GB";
      u.rate = rate;
      if (p.who === "b" && b === a) u.pitch = 0.82;
      if (opts.onLine && (i === 0 || parts[i - 1].line !== p.line)) u.onstart = () => { if (speakingId === myId) opts.onLine(p.line); };
      if (i === parts.length - 1) { u.onend = () => done(true); u.onerror = () => done(false); }
      synth.speak(u);
    });
  }
}
export function stopSpeaking() {
  speakingId = null;
  try { caps.tts && caps.tts.stop(); } catch (e) { /* not speaking */ }
  try { synth && synth.cancel(); } catch (e) { /* ignore */ }
}
export const isSpeaking = id => speakingId === id;

// ---------------- speech input ----------------
const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const canListen = () => !!(caps.dictation || SR);

/** Must be called synchronously from a click. Returns a stop() function. */
export function listen({ onPartial, onFinal, onEnd, onError }) {
  if (caps.dictation) {
    const d = caps.dictation;
    const offs = [];
    try {
      offs.push(d.onPartial && d.onPartial(e => onPartial && onPartial(e.text)));
      offs.push(d.onFinal && d.onFinal(e => onFinal && onFinal(e.text)));
      offs.push(d.onState && d.onState(e => { if (e.state === "idle") { offs.forEach(o => typeof o === "function" && o()); onEnd && onEnd(e.reason); } }));
    } catch (e) { /* older runtime */ }
    Promise.resolve(d.start()).catch(err => { onError && onError(err && err.code); onEnd && onEnd("error"); });
    return () => Promise.resolve(d.stop()).catch(() => {});
  }
  if (SR) {
    const r = new SR();
    r.lang = "en-GB";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = e => {
      let fin = "", part = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) fin += e.results[i][0].transcript; else part += e.results[i][0].transcript;
      }
      if (part) onPartial && onPartial(part);
      if (fin) onFinal && onFinal(fin);
    };
    r.onerror = e => onError && onError(e.error);
    r.onend = () => onEnd && onEnd("stopped");
    try { r.start(); } catch (e) { onError && onError("start-failed"); }
    return () => { try { r.stop(); } catch (e) { /* ignore */ } };
  }
  onError && onError("unsupported");
  return () => {};
}

// ---------------- AI (Claude) ----------------
export const aiReady = () => !!caps.sample;

export async function ask(prompt, { json = false, tier = "quick", onText, signal } = {}) {
  if (!caps.sample) throw { code: "unavailable" };
  const opts = { modelTier: tier, signal, cache: false };
  if (onText) opts.onText = onText;
  if (json && typeof caps.sample.json === "function") return caps.sample.json(prompt, opts);
  const res = await caps.sample(prompt, opts);
  if (!json) return res.text;
  const m = String(res.text).match(/\{[\s\S]*\}/);
  if (!m) throw { code: "bad_json", text: res.text };
  return JSON.parse(m[0]);
}
