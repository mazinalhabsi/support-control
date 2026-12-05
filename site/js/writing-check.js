// Explainable, offline checker for errors typical of Arabic-speaking writers of English.
// Every rule names the error, shows the fix and explains the Arabic interference behind it.
// It flags likely problems; it is not a full grammar checker.

const R = (id, re, title, why, fix) => ({ id, re, title, why, fix });

const JOBS = "teacher|doctor|engineer|student|nurse|pilot|driver|farmer|manager|lawyer|accountant|programmer|designer|soldier|policeman|chef|dentist|pharmacist";
const COMPAR = "better|bigger|easier|cheaper|faster|older|younger|smaller|larger|happier|higher|longer|shorter|stronger|worse|richer|busier|nicer|hotter|colder|safer";
const BASEV = "go|do|have|want|like|live|work|play|make|need|study|watch|come|eat|drink|know|think|say|get|take|teach|speak|read|write|love|hate|try|use|help|leave|start|finish|visit";
const MODAL = "does|did|do|can|could|will|would|should|must|may|might|to|let|lets|make|makes|made|help|helps|see|saw|hear|heard|watch|watched";

export const RULES = [
  R("cap-i", /(^|[^A-Za-z'])i(?=[\s'’,.!?]|$)/g, "الضمير I يُكتب كبيرًا", "في الإنجليزية الضمير «أنا» يُكتب دائمًا بحرف كبير، حتى في وسط الجملة.", m => m.replace(/i$/, "I")),
  R("cap-start", /(?:^|[.!?]\s+)([a-z])/g, "ابدأ الجملة بحرف كبير", "العربية لا تعرف الحروف الكبيرة، لكن كل جملة إنجليزية تبدأ بحرف كبير.", null),
  R("ar-punct", /[،؛؟]/g, "علامة ترقيم عربية", "استخدم الفاصلة , وعلامة الاستفهام ? الإنجليزيتين بدل «،» و«؟».", null),
  R("space-punct", /\s+[,.!?;:](?!\d)/g, "مسافة قبل علامة الترقيم", "في الإنجليزية لا توضع مسافة قبل الفاصلة أو النقطة أو علامة الاستفهام.", m => m.trim()),
  R("since-period", /\bsince\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a few|many|several)\s+(years?|months?|weeks?|days?|hours?)\b/gi, "since مع مدة زمنية", "«منذ» العربية لها مقابلان: for للمدة (for 5 years) وsince لنقطة البداية (since 2020).", m => m.replace(/^since/i, "for")),
  R("be-agree", /\b(am|is|are|was|were)\s+(agree|disagree)\b/gi, "agree فعل وليس صفة", "نقول «أنا موافق» بالعربية، لكن agree فعل: I agree، وليس I am agree.", m => m.replace(/^(am|is|are|was|were)\s+/i, "")),
  R("more-er", new RegExp(`\\bmore\\s+(${COMPAR})\\b`, "gi"), "مقارنة مضاعفة", "الصفة القصيرة تأخذ -er وحدها: better وليس more better.", m => m.replace(/^more\s+/i, "")),
  R("most-best", /\bmost\s+(best|biggest|easiest|worst|largest|smallest)\b/gi, "تفضيل مضاعف", "الصفة التي تنتهي بـ -est لا تحتاج most.", m => m.replace(/^most\s+/i, "")),
  R("discuss-about", /\bdiscuss(es|ed|ing)?\s+about\b/gi, "discuss about", "discuss فعل متعدٍّ بنفسه: discuss the plan، بخلاف «ناقش حول».", m => m.replace(/\s+about$/i, "")),
  R("explain-me", /\bexplain(s|ed|ing)?\s+(me|him|her|us|them)\b/gi, "explain me", "نقول explain it to me، لأن explain لا تأخذ الشخص مفعولًا مباشرًا.", m => m.replace(/\s+(me|him|her|us|them)$/i, " to $1")),
  R("despite-of", /\bdespite\s+of\b/gi, "despite of", "إما despite وحدها أو in spite of.", () => "despite"),
  R("married-with", /\bmarried\s+with\b/gi, "married with", "الصحيح married to أو got married.", () => "married to"),
  R("listen-music", /\blisten(s|ed|ing)?\s+(music|the|my|to\s+to)\b/gi, "listen to", "listen تحتاج to قبل ما نستمع إليه: listen to music.", null),
  R("go-home", /\b(go|goes|went|going|come|comes|came|coming)\s+to\s+home\b/gi, "go to home", "home هنا ظرف لا يحتاج to: go home.", m => m.replace(/\s+to\s+home$/i, " home")),
  R("in-night", /\bin\s+night\b/gi, "in night", "نقول at night، وin the morning / in the evening.", () => "at night"),
  R("uncount", /\b(informations|advices|furnitures|equipments|homeworks|knowledges|luggages|traffics|staffs)\b/gi, "اسم غير معدود جُمع", "هذه الأسماء غير معدودة في الإنجليزية ولا تأخذ s: information, advice, homework.", m => m.replace(/s$/i, "")),
  R("third-s", new RegExp(`(?<!\\b(?:${MODAL})\\s)\\b(he|she|it)\\s+(${BASEV})\\b`, "gi"), "نسيت s مع he / she / it", "في المضارع البسيط يأخذ الفعل s مع he/she/it: she works، he goes.", null),
  R("missing-be", /\b(I|you|he|she|it|we|they)\s+(happy|sad|tired|hungry|busy|ready|sick|late|angry|from|married|interested|very)\b/g, "فعل be محذوف", "الجملة الاسمية العربية لا تحتاج فعلًا («أنا متعب»)، أما الإنجليزية فلا بد فيها من am/is/are: I am tired.", null),
  R("job-article", new RegExp(`\\b(am|is|are|was|were)\\s+(${JOBS})\\b`, "gi"), "المهنة تحتاج a / an", "نقول «أنا مهندس» بالعربية، لكن الإنجليزية تحتاج أداة: I am an engineer.", null),
  R("a-vowel", /\ba\s+(apple|hour|honest|egg|orange|umbrella|idea|elephant|engineer|English|old|interesting|important|island|office|uncle|answer|example)\b/gi, "a قبل صوت متحرك", "قبل الصوت المتحرك نستخدم an: an hour, an idea.", m => m.replace(/^a\s/i, "an ")),
  R("an-cons", /\ban\s+(university|european|one|uniform|book|car|house|man|woman|cat|dog|big|small|good|new|friend|job)\b/gi, "an قبل صوت ساكن", "قبل الصوت الساكن نستخدم a، حتى لو بدأت الكلمة بحرف متحرك يُنطق ساكنًا: a university.", m => m.replace(/^an\s/i, "a ")),
  R("double-subj", /\b(my|the|our|his|her|your)\s+(father|mother|brother|sister|friend|teacher|boss|manager|son|daughter|wife|husband|family|country)\s+(he|she|they|it)\b/gi, "فاعل مكرر", "في العربية يجوز «أبي هو يعمل»، أما الإنجليزية فتكتفي بفاعل واحد: My father works.", m => m.replace(/\s+(he|she|they|it)$/i, "")),
  R("do-mistake", /\b(do|does|did|doing|done)\s+(a\s+|many\s+|some\s+|the\s+)?mistakes?\b/gi, "do a mistake", "التلازم الصحيح make a mistake.", null),
  R("make-homework", /\b(make|makes|made|making)\s+(my|your|his|her|our|their|the)?\s*homework\b/gi, "make homework", "التلازم الصحيح do homework.", null),
  R("double-neg", /\b(don't|doesn't|didn't|can't|won't|never|not)\s+(\w+\s+){0,2}(nothing|nobody|nowhere|never)\b/gi, "نفي مزدوج", "الإنجليزية الفصيحة تستخدم نفيًا واحدًا: I don't know anything.", null),
  R("opinion-think", /\bin my opinion,?\s+i think\b/gi, "تكرار الرأي", "In my opinion وI think بالمعنى نفسه؛ اكتفِ بواحدة.", null),
  R("repeat-word", /\b(\w+)\s+\1\b/gi, "كلمة مكررة", "تكررت الكلمة نفسها مرتين متتاليتين.", m => m.split(/\s+/)[0]),
  R("generic-the", /\bthe\s+(life|nature|society|education|money|happiness|love|technology|health)\s+(is|are|was|has|can)\b/gi, "the مع الاسم العام", "حين نتحدث عن الشيء عمومًا لا نستخدم the: Life is short، بخلاف «الحياة قصيرة».", m => m.replace(/^the\s+/i, "")),
  R("peoples", /\bpeoples\b/gi, "peoples", "people جمع بذاته (ناس). peoples تعني «شعوب» فقط.", () => "people")
];

export function checkWriting(text) {
  const found = [];
  for (const r of RULES) {
    r.re.lastIndex = 0;
    let m, n = 0;
    while ((m = r.re.exec(text)) && n < 3) {
      const raw = m[0];
      if (r.id === "cap-start" && /^\s*$/.test(raw)) continue;
      if (r.id === "repeat-word" && /^(that|had|very|bye|ha)$/i.test(m[1])) continue;
      const snippet = raw.trim();
      found.push({ id: r.id, title: r.title, why: r.why, match: snippet, fix: r.fix ? r.fix(snippet) : null });
      n++;
      if (m.index === r.re.lastIndex) r.re.lastIndex++;
    }
  }
  const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.trim());
  for (const s of sentences) {
    const w = s.trim().split(/\s+/).length;
    if (w > 38) found.push({ id: "long", title: "جملة طويلة جدًا", why: "الجمل التي تتجاوز ٣٥ كلمة تُربك القارئ؛ قسّمها أو استخدم أدوات ربط أوضح.", match: s.trim().slice(0, 60) + "…", fix: null, info: true });
    const ands = (s.match(/\band\b/gi) || []).length;
    if (ands >= 4) found.push({ id: "and-chain", title: "سلسلة من and", why: "تكرار and يشبه أسلوب «و… و…» العربي؛ نوّع الربط: then, after that, because, however.", match: s.trim().slice(0, 60) + "…", fix: null, info: true });
  }
  return found;
}

/** Lexical variety and sentence statistics shown beside the checker results. */
export function textStats(text) {
  const ws = (text.toLowerCase().match(/[a-z']+/g) || []);
  const uniq = new Set(ws);
  const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length || (ws.length ? 1 : 0);
  return { words: ws.length, unique: uniq.size, variety: ws.length ? uniq.size / ws.length : 0, avgSentence: sentences ? ws.length / sentences : 0 };
}
