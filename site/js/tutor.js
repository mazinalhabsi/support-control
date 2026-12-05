// AI tutor prompts (Claude, via the `sample` capability). Every answer is JSON we validate,
// so a malformed reply never reaches the screen as raw text.
import { ask } from "./caps.js";

const LEVEL_TALK = {
  F: "absolute beginner: use only very short sentences and the most common 300 words",
  A1: "A1 beginner: short simple sentences, present tense, very common words",
  A2: "A2 elementary: simple sentences, common past and future forms, everyday words",
  B1: "B1 intermediate: clear natural English, everyday idioms only if very common",
  B2: "B2 upper-intermediate: natural fluent English with some idiomatic expressions",
  C1: "C1 advanced: rich, precise, idiomatic English",
  C2: "C2 mastery: fully natural, nuanced English, varied register"
};
const str = (v, max = 600) => (typeof v === "string" ? v.slice(0, max) : "");
const clamp5 = v => Math.max(0, Math.min(5, Math.round(Number(v) || 0)));

export async function writingFeedback(text, { level = "A2", task = "" } = {}) {
  const prompt = `You are a certified examiner and English teacher for Arabic-speaking learners. Assess this learner text.
Target level: ${level}. Task: ${JSON.stringify(task || "free writing")}.
Learner text:
"""${text.slice(0, 4000)}"""
Return ONLY JSON with this shape:
{"cefr":"A1|A2|B1|B2|C1|C2","summary_ar":"two sentences in Modern Standard Arabic on the overall quality","scores":{"task":0-5,"grammar":0-5,"vocabulary":0-5,"organisation":0-5},"corrections":[{"wrong":"exact words from the text","right":"corrected words","why_ar":"one short Arabic sentence; name the rule and any Arabic interference"}],"improved":"the whole text rewritten at one level above ${level}, keeping the learner's ideas","next_step_ar":"one concrete thing to practise next, in Arabic"}
List at most 8 corrections, most important first. Quote "wrong" exactly as it appears in the text.`;
  const j = await ask(prompt, { json: true, tier: "default" });
  return {
    cefr: /^(A1|A2|B1|B2|C1|C2)$/.test(j.cefr) ? j.cefr : null,
    summary: str(j.summary_ar),
    scores: Object.fromEntries(["task", "grammar", "vocabulary", "organisation"].map(k => [k, clamp5(j.scores?.[k])])),
    corrections: (Array.isArray(j.corrections) ? j.corrections : []).slice(0, 8).map(c => ({ wrong: str(c.wrong, 200), right: str(c.right, 200), why: str(c.why_ar, 300) })).filter(c => c.wrong && c.right),
    improved: str(j.improved, 4000),
    next: str(j.next_step_ar)
  };
}

/** One turn of a role-play. history: [{role:"ai"|"me", text}] */
export async function chatTurn({ scenario, level, history }) {
  const convo = history.slice(-14).map(m => `${m.role === "me" ? "LEARNER" : "YOU"}: ${m.text}`).join("\n");
  const prompt = `You are a friendly conversation partner helping an Arabic-speaking learner practise spoken English.
Role-play: ${scenario.role}. Situation: ${scenario.situation}. The learner's goal: ${scenario.goal}.
Speak at this level: ${LEVEL_TALK[level] || LEVEL_TALK.B1}. Stay in role. Keep each reply to 1–3 sentences and end with a question or prompt that moves the conversation on, unless the goal has clearly been reached.
Conversation so far:
${convo}
Return ONLY JSON:
{"reply":"your next line in English","correction":null or {"wrong":"the learner's exact words that contain the most important error","right":"corrected version","why_ar":"one short explanation in Arabic"},"hint_ar":"one short Arabic hint on what the learner could say next","suggestions":["two short example replies the learner could use"],"goal_reached":true|false}
Only correct real errors that matter (grammar, wrong word, Arabic interference); ignore missing punctuation and capitals, which come from speech recognition.`;
  const j = await ask(prompt, { json: true, tier: "quick" });
  const c = j.correction && typeof j.correction === "object" && j.correction.wrong && j.correction.right
    ? { wrong: str(j.correction.wrong, 200), right: str(j.correction.right, 200), why: str(j.correction.why_ar, 300) } : null;
  return {
    reply: str(j.reply, 800) || "Could you say that again, please?",
    correction: c,
    hint: str(j.hint_ar, 300),
    suggestions: (Array.isArray(j.suggestions) ? j.suggestions : []).slice(0, 3).map(x => str(x, 160)).filter(Boolean),
    done: j.goal_reached === true
  };
}

export async function chatReport({ scenario, level, history }) {
  const mine = history.filter(m => m.role === "me").map(m => m.text).join("\n");
  const prompt = `An Arabic-speaking learner (target level ${level}) just finished this role-play: ${scenario.situation}.
Their lines:
"""${mine.slice(0, 3000)}"""
Return ONLY JSON:
{"cefr":"A1|A2|B1|B2|C1|C2","strengths_ar":"one or two sentences in Arabic","work_on_ar":"one or two sentences in Arabic naming specific errors","phrases":["three useful English phrases for this situation, at their level"]}`;
  const j = await ask(prompt, { json: true, tier: "quick" });
  return {
    cefr: /^(A1|A2|B1|B2|C1|C2)$/.test(j.cefr) ? j.cefr : null,
    strengths: str(j.strengths_ar), workOn: str(j.work_on_ar),
    phrases: (Array.isArray(j.phrases) ? j.phrases : []).slice(0, 4).map(x => str(x, 200)).filter(Boolean)
  };
}

export const aiError = e => (e && e.code === "rate_limited" ? "المعلم الذكي مشغول الآن، حاول بعد دقيقة." : e && e.code === "unavailable" ? "المعلم الذكي غير متاح هنا." : "تعذّر الاتصال بالمعلم الذكي، حاول مجددًا.");
