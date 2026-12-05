// FSRS-4.5 spaced repetition (default parameters, desired retention 0.9).
// Card: { s: stability (days), d: difficulty 1–10, due: ms, last: ms, reps, lapses }
// Grades: 1 again · 2 hard · 3 good · 4 easy

const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5, FACTOR = 19 / 81, DAY = 864e5, RELEARN = 10 * 60 * 1000;
const clampD = d => Math.min(10, Math.max(1, d));
const initD = g => clampD(W[4] - (g - 3) * W[5]);

export const newCard = (now = Date.now()) => ({ s: 0, d: 0, due: now, last: 0, reps: 0, lapses: 0 });

export function retrievability(c, now = Date.now()) {
  if (!c.last || !c.s) return 0;
  const t = Math.max(0, (now - c.last) / DAY);
  return Math.pow(1 + FACTOR * t / c.s, DECAY);
}

export function schedule(c, g, now = Date.now()) {
  let s, d;
  if (!c.reps) {
    s = W[g - 1];
    d = initD(g);
  } else {
    const r = retrievability(c, now);
    if (g === 1) {
      s = W[11] * Math.pow(c.d, -W[12]) * (Math.pow(c.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
      s = Math.min(s, c.s);
    } else {
      const hard = g === 2 ? W[15] : 1, easy = g === 4 ? W[16] : 1;
      s = c.s * (Math.exp(W[8]) * (11 - c.d) * Math.pow(c.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy + 1);
    }
    d = clampD(W[7] * initD(3) + (1 - W[7]) * (c.d - W[6] * (g - 3)));
  }
  const interval = g === 1 ? RELEARN : Math.max(1, Math.round(s)) * DAY;
  return { s, d, due: now + interval, last: now, reps: c.reps + 1, lapses: c.lapses + (g === 1 ? 1 : 0) };
}

/** Days until the next review for each grade (for button labels). */
export function preview(c, now = Date.now()) {
  return [1, 2, 3, 4].map(g => {
    const n = schedule(c, g, now);
    return (n.due - now) / DAY;
  });
}

export const isDue = (c, now = Date.now()) => c.due <= now;
export const isMastered = c => c.s >= 21;
