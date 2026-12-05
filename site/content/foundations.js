// Foundations (Pre-A1): for learners starting from zero. Letters and their sounds, decoding
// short words, the sounds Arabic does not have, and the first sentences. Same lesson schema as
// the main course. Arabic notes target the specific transfer problems of Arabic speakers.

const V = (word, ar, ipa, example, exampleAr, extra = {}) => ({ id: "", word, ar, ipa, example, exampleAr, ...extra });
const L = (word, name, ar, example, exampleAr) => V(word, ar, name, example, exampleAr, { big: true, say: `${word[0]}. ${word[0]} is for ${example.split(" ")[0].replace(/[^A-Za-z]/g, "").toLowerCase()}.` });
const hear = (audio, options, explain) => ({ type: "mcq", audio, promptAr: "استمع واختر ما سمعته", options, answer: 0, skill: "listening", ...(explain ? { explain } : {}) });
const ask = (prompt, options, explain, skill = "vocabulary") => ({ type: "mcq", prompt, options, answer: 0, skill, ...(explain ? { explain } : {}) });
const askAr = (promptAr, options, explain, skill = "vocabulary") => ({ type: "mcq", prompt: "", promptAr, options, answer: 0, skill, ...(explain ? { explain } : {}) });
const ex = (en, ar) => ({ en, ar });

export const FOUNDATIONS = {
  id: "F",
  title: { en: "Foundations", ar: "الأساس" },
  description: {
    en: "Start from zero: the alphabet and its sounds, reading short words, the sounds Arabic does not have, numbers and your first sentences.",
    ar: "ابدأ من الصفر: الحروف وأصواتها، قراءة الكلمات القصيرة، الأصوات غير الموجودة في العربية، الأرقام، وأول جملك."
  },
  units: [
    {
      id: "f-u1", level: "F", title: { en: "Letters and sounds", ar: "الحروف وأصواتها" },
      lessons: [
        {
          id: "f-u1-l1",
          title: { en: "The alphabet: A to M", ar: "الحروف من A إلى M" },
          objectives: [ex("Recognise the letters A–M, capital and small", "تتعرّف على الحروف من A إلى M بشكليها الكبير والصغير"), ex("Say the name of each letter", "تنطق اسم كل حرف"), ex("Know the usual sound of each letter in a word", "تعرف الصوت المعتاد لكل حرف داخل الكلمة")],
          vocab: [
            L("A a", "/eɪ/", "اسمه «إيه»، وصوته في الكلمات القصيرة /æ/ بين الفتحة والكسرة", "apple", "تفاحة"),
            L("B b", "/biː/", "اسمه «بي»، وصوته /b/ مثل الباء", "bag", "حقيبة"),
            L("C c", "/siː/", "اسمه «سي»، وصوته غالبًا /k/ مثل الكاف، وقبل e و i يُنطق /s/", "cat", "قطة"),
            L("D d", "/diː/", "اسمه «دي»، وصوته /d/ مثل الدال", "dog", "كلب"),
            L("E e", "/iː/", "اسمه «إي»، وصوته في الكلمات القصيرة /e/ مثل «إِ» المفتوحة قليلًا", "egg", "بيضة"),
            L("F f", "/ef/", "اسمه «إف»، وصوته /f/ مثل الفاء", "fish", "سمكة"),
            L("G g", "/dʒiː/", "اسمه «جي»، لكن صوته غالبًا /g/ مثل الجيم المصرية", "girl", "بنت"),
            L("H h", "/eɪtʃ/", "اسمه «إيتش»، وصوته /h/ مثل الهاء الخفيفة", "hat", "قبعة"),
            L("I i", "/aɪ/", "اسمه «آي»، وصوته في الكلمات القصيرة /ɪ/ كسرة قصيرة", "ink", "حبر"),
            L("J j", "/dʒeɪ/", "اسمه «جيه»، وصوته /dʒ/ مثل الجيم الفصحى", "jam", "مربّى"),
            L("K k", "/keɪ/", "اسمه «كيه»، وصوته /k/ مثل الكاف", "key", "مفتاح"),
            L("L l", "/el/", "اسمه «إل»، وصوته /l/ مثل اللام", "lemon", "ليمون"),
            L("M m", "/em/", "اسمه «إم»، وصوته /m/ مثل الميم", "man", "رجل")
          ],
          dialogue: [],
          grammar: {
            title: { en: "English letters: two shapes, a name and a sound", ar: "الحرف الإنجليزي: شكلان واسم وصوت" },
            explanation: {
              en: "English is written from left to right. Every letter has a capital shape (A) and a small shape (a). A letter also has a name (A = \"ay\") and a sound inside words (a in apple). You need the sound to read words.",
              ar: "تُكتب الإنجليزية من اليسار إلى اليمين. لكل حرف شكل كبير (A) وشكل صغير (a)، وله اسم (A تُسمّى «إيه») وصوت داخل الكلمات (a في apple). لقراءة الكلمات تحتاج الصوت لا الاسم."
            },
            table: { headers: ["Capital", "Small", "Name", "Sound", "Word"], rows: [["A", "a", "ay", "/æ/", "apple"], ["C", "c", "see", "/k/", "cat"], ["E", "e", "ee", "/e/", "egg"], ["G", "g", "jee", "/g/", "girl"], ["I", "i", "eye", "/ɪ/", "ink"]] },
            rules: [
              ex("Read and write from left to right.", "اقرأ واكتب من اليسار إلى اليمين."),
              ex("Capital letters start names and sentences: Ali, Muscat.", "الحرف الكبير يبدأ الأسماء والجمل: Ali و Muscat."),
              ex("Letter names and letter sounds are different: G is \"jee\", but girl starts with /g/.", "اسم الحرف غير صوته: G اسمه «جي» لكن girl تبدأ بصوت /g/.")
            ],
            examples: [ex("A is for apple.", "حرف A كما في apple (تفاحة)."), ex("C is for cat.", "حرف C كما في cat (قطة)."), ex("G is for girl.", "حرف G كما في girl (بنت).")],
            arabicNote: "أكثر ما يربك المتعلم العربي: الخلط بين أسماء E (إي) و I (آي)، وبين G (جي) و J (جيه). احفظ اسم كل حرف بمثال: E = egg و I = ink و G = girl و J = jam.",
            mistakes: [
              { wrong: "i am omar", right: "I am Omar", why: "الضمير I وأسماء الناس تُكتب دائمًا بحرف كبير." },
              { wrong: "gem → /g/em", right: "girl → /g/irl", why: "G قبل e أو i قد تُنطق /dʒ/، لكنها في أغلب الكلمات القصيرة /g/." }
            ]
          },
          exercises: [
            hear("The letter E.", ["E", "I", "A"], ex("E is \"ee\"; I is \"eye\".", "اسم E «إي»، واسم I «آي».")),
            hear("The letter G.", ["G", "J", "Z"], ex("G is \"jee\"; J is \"jay\".", "اسم G «جي»، واسم J «جيه».")),
            hear("The letter A.", ["A", "E", "I"]),
            hear("The letter H.", ["H", "A", "K"]),
            { type: "match", pairs: [["A", "a"], ["B", "b"], ["D", "d"], ["G", "g"], ["M", "m"]], rightLtr: true },
            askAr("أي كلمة تبدأ بصوت /k/ (كاف)؟", ["cat", "girl", "man"], ex("C usually sounds /k/: cat.", "C غالبًا تُنطق كافًا: cat.")),
            askAr("أي حرف هو الشكل الكبير لـ b؟", ["B", "D", "P"], ex("b and d are mirror images: b → B, d → D.", "b و d متعاكسان: b كبيرها B، و d كبيرها D.")),
            { type: "match", pairs: [["apple", "تفاحة"], ["fish", "سمكة"], ["key", "مفتاح"], ["dog", "كلب"], ["hat", "قبعة"]] },
            hear("dog", ["dog", "bog", "fog"]),
            { type: "tf", statement: "English is written from left to right.", answer: true, explain: ex("Yes: left to right, the opposite of Arabic.", "نعم: من اليسار إلى اليمين، عكس العربية.") }
          ],
          speaking: ["A, B, C, D, E, F, G.", "H, I, J, K, L, M.", "apple, bag, cat, dog."],
          writing: { prompt: { en: "Copy the capital and small letters from A to M, then write three words you learned.", ar: "انسخ الحروف من A إلى M بالشكلين الكبير والصغير، ثم اكتب ثلاث كلمات تعلمتها." }, model: "Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm. apple, cat, fish", checklist: [ex("Left to right", "من اليسار إلى اليمين"), ex("Capital and small", "الكبير والصغير")], minWords: 3 }
        },
        {
          id: "f-u1-l2",
          title: { en: "The alphabet: N to Z", ar: "الحروف من N إلى Z" },
          objectives: [ex("Recognise the letters N–Z, capital and small", "تتعرّف على الحروف من N إلى Z بشكليها"), ex("Say the whole alphabet", "تنطق الأبجدية كاملة"), ex("Tell P from B and V from F", "تميّز P من B و V من F")],
          vocab: [
            L("N n", "/en/", "اسمه «إن»، وصوته /n/ مثل النون", "nose", "أنف"),
            L("O o", "/əʊ/", "اسمه «أو»، وصوته في الكلمات القصيرة /ɒ/ قريب من «أُ» المفتوحة", "orange", "برتقال"),
            L("P p", "/piː/", "اسمه «بي» مع نفخة هواء؛ صوت غير موجود في العربية الفصحى", "pen", "قلم"),
            L("Q q", "/kjuː/", "اسمه «كيو»، ويأتي دائمًا تقريبًا مع u: qu = /kw/", "queen", "ملكة"),
            L("R r", "/ɑː/", "اسمه «آر»، وصوته /r/ بلا تكرار، أخف من الراء العربية", "red", "أحمر"),
            L("S s", "/es/", "اسمه «إس»، وصوته /s/ مثل السين", "sun", "شمس"),
            L("T t", "/tiː/", "اسمه «تي»، وصوته /t/ مثل التاء", "tea", "شاي"),
            L("U u", "/juː/", "اسمه «يو»، وصوته في الكلمات القصيرة /ʌ/ قريب من الفتحة", "umbrella", "مظلة"),
            L("V v", "/viː/", "اسمه «في»، وصوته /v/: فاء مهتزة، غير موجود في العربية", "van", "شاحنة صغيرة"),
            L("W w", "/ˈdʌbəljuː/", "اسمه «دَبِليو»، وصوته /w/ مثل الواو", "water", "ماء"),
            L("X x", "/eks/", "اسمه «إكس»، وصوته /ks/ في آخر الكلمة", "box", "صندوق"),
            L("Y y", "/waɪ/", "اسمه «واي»، وصوته في أول الكلمة /j/ مثل الياء", "yes", "نعم"),
            L("Z z", "/zed/", "اسمه «زِد» (بريطاني) أو «زي» (أمريكي)، وصوته /z/ مثل الزاي", "zoo", "حديقة حيوان")
          ],
          dialogue: [],
          grammar: {
            title: { en: "P and V: two sounds Arabic does not have", ar: "P و V: صوتان لا يوجدان في العربية" },
            explanation: {
              en: "/p/ is like /b/ but without voice and with a puff of air. /v/ is like /f/ but with voice: your throat vibrates. Put your hand on your throat: it vibrates for b and v, not for p and f.",
              ar: "/p/ مثل الباء لكن بلا اهتزاز في الحنجرة ومع نفخة هواء. و/v/ مثل الفاء لكن مع اهتزاز الحنجرة. ضع يدك على حنجرتك: تهتز مع b و v ولا تهتز مع p و f."
            },
            table: { headers: ["Sound", "Voice?", "Air puff?", "Words"], rows: [["/p/", "no", "yes", "pen, park, apple"], ["/b/", "yes", "no", "bag, bed, baby"], ["/f/", "no", "—", "fan, fish, five"], ["/v/", "yes", "—", "van, very, seven"]] },
            rules: [ex("Say p with a puff of air: hold paper in front of your mouth; it should move.", "انطق p مع نفخة هواء: ضع ورقة أمام فمك، يجب أن تتحرك."), ex("Say v with your top teeth on your bottom lip, and let your throat vibrate.", "انطق v وأسنانك العليا على شفتك السفلى، ودع حنجرتك تهتز.")],
            examples: [ex("pen — Ben", "قلم — اسم Ben"), ex("fan — van", "مروحة — شاحنة صغيرة"), ex("a big park", "حديقة كبيرة")],
            arabicNote: "لأن العربية تكتب «بارك» و«فيديو» بالباء والفاء، يميل المتعلم إلى نطق park «بارك» وvideo «فيديو». تدرّب على الفرق من البداية: سيوفر عليك تصحيحًا طويلًا لاحقًا.",
            mistakes: [{ wrong: "beople", right: "people", why: "p تحتاج نفخة هواء بلا اهتزاز." }, { wrong: "ferry good", right: "very good", why: "v مهتزة، و f غير مهتزة." }]
          },
          exercises: [
            hear("pen", ["pen", "Ben", "den"], ex("pen starts with /p/: a puff of air.", "pen تبدأ بـ /p/ مع نفخة هواء.")),
            hear("van", ["van", "fan", "ban"], ex("van starts with /v/: the throat vibrates.", "van تبدأ بـ /v/ مع اهتزاز.")),
            hear("park", ["park", "bark", "dark"]),
            hear("The letter Y.", ["Y", "W", "I"]),
            hear("The letter R.", ["R", "A", "O"]),
            { type: "match", pairs: [["Q", "q"], ["R", "r"], ["T", "t"], ["Y", "y"], ["Z", "z"]], rightLtr: true },
            { type: "match", pairs: [["sun", "شمس"], ["water", "ماء"], ["red", "أحمر"], ["box", "صندوق"], ["yes", "نعم"]] },
            askAr("أي صوت تهتز معه الحنجرة؟", ["/v/", "/f/", "/p/"], ex("v, b, z, d, g are voiced.", "v و b و z و d و g أصوات مجهورة تهتز معها الحنجرة."), "grammar"),
            askAr("ما الحرف الذي يأتي بعد Q في الأبجدية؟", ["R", "P", "S"]),
            { type: "tf", statement: "The letter Q is usually followed by U: queen, question.", answer: true }
          ],
          speaking: ["N, O, P, Q, R, S, T.", "U, V, W, X, Y, Z.", "pen, van, very, people."],
          writing: { prompt: { en: "Copy the letters N to Z, capital and small. Then write: pen, van, sun, yes.", ar: "انسخ الحروف من N إلى Z بالشكلين، ثم اكتب: pen و van و sun و yes." }, model: "Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz. pen, van, sun, yes", checklist: [ex("Capital and small", "الكبير والصغير")], minWords: 4 }
        },
        {
          id: "f-u1-l3",
          title: { en: "Spell your name", ar: "تهجئة اسمك" },
          objectives: [ex("Spell your name in English letters", "تتهجّى اسمك بالحروف الإنجليزية"), ex("Ask “How do you spell that?”", "تسأل: كيف تتهجّى ذلك؟"), ex("Use capital letters for names", "تستخدم الحرف الكبير للأسماء")],
          vocab: [
            V("name", "اسم", "/neɪm/", "My name is Sara.", "اسمي سارة."),
            V("spell", "يتهجّى", "/spel/", "How do you spell your name?", "كيف تتهجّى اسمك؟"),
            V("letter", "حرف", "/ˈletə/", "A is a letter.", "A حرف."),
            V("capital letter", "حرف كبير", "/ˌkæpɪtl ˈletə/", "Names start with a capital letter.", "الأسماء تبدأ بحرف كبير."),
            V("first name", "الاسم الأول", "/ˈfɜːst neɪm/", "My first name is Ali.", "اسمي الأول علي."),
            V("surname", "اسم العائلة", "/ˈsɜːneɪm/", "My surname is Al-Harthy.", "اسم عائلتي الحارثي."),
            V("please", "من فضلك", "/pliːz/", "Spell it, please.", "تهجّه من فضلك."),
            V("thank you", "شكرًا", "/ˈθæŋk juː/", "Thank you!", "شكرًا!")
          ],
          dialogue: [
            { speaker: "Receptionist", en: "Hello. What's your name, please?", ar: "مرحبًا. ما اسمك من فضلك؟" },
            { speaker: "Omar", en: "Omar.", ar: "عمر." },
            { speaker: "Receptionist", en: "How do you spell that?", ar: "كيف تتهجّاه؟" },
            { speaker: "Omar", en: "O-M-A-R.", ar: "O-M-A-R." },
            { speaker: "Receptionist", en: "And your surname?", ar: "واسم عائلتك؟" },
            { speaker: "Omar", en: "Said. S-A-I-D.", ar: "سعيد. S-A-I-D." },
            { speaker: "Receptionist", en: "Thank you, Omar.", ar: "شكرًا يا عمر." }
          ],
          grammar: {
            title: { en: "Writing Arabic names in English letters", ar: "كتابة الأسماء العربية بالحروف الإنجليزية" },
            explanation: {
              en: "There is no single official way to write Arabic names in English. Choose one spelling and always use it, the same as in your passport. Names always start with a capital letter.",
              ar: "لا توجد طريقة رسمية واحدة لكتابة الأسماء العربية بالإنجليزية. اختر تهجئة واحدة والتزم بها، ويُفضّل أن تطابق جواز سفرك. الأسماء تبدأ دائمًا بحرف كبير."
            },
            table: { headers: ["Arabic sound", "Common spelling", "Example"], rows: [["خ", "kh", "Khalid"], ["ش", "sh", "Shaima"], ["ث", "th", "Haitham"], ["ع", "a / ' (often not written)", "Ali, Abdullah"], ["ح", "h", "Hamad"], ["ق", "q", "Qasim"]] },
            rules: [ex("To spell, say the letter names: O-M-A-R.", "للتهجئة قل أسماء الحروف: O-M-A-R."), ex("Double letters: say \"double\": A-double-L.", "الحرف المكرر: قل double، مثل A-double-L في Allah.")],
            examples: [ex("My name is Fatma. F-A-T-M-A.", "اسمي فاطمة. F-A-T-M-A."), ex("How do you spell that?", "كيف تتهجّى ذلك؟")],
            arabicNote: "حين يسألك أحد عن اسمك في مطار أو فندق، تهجئته بأسماء الحروف أسرع طريقة لتجنّب الأخطاء. احفظ تهجئة اسمك كما في الجواز.",
            mistakes: [{ wrong: "my name is sara", right: "My name is Sara.", why: "أول الجملة والأسماء بحرف كبير، والجملة تنتهي بنقطة." }]
          },
          exercises: [
            hear("O-M-A-R", ["OMAR", "UMAR", "AMAR"]),
            hear("S-A-R-A", ["SARA", "ZARA", "SERA"]),
            hear("K-H-A-L-I-D", ["KHALID", "HALID", "KALID"]),
            { type: "order", en: "How do you spell your name?", ar: "كيف تتهجّى اسمك؟" },
            { type: "order", en: "My name is Ali.", ar: "اسمي علي." },
            { type: "fix", sentence: "my name is Sara.", wrong: "my", correct: "My name is Sara.", explain: ex("A sentence starts with a capital letter.", "الجملة تبدأ بحرف كبير.") },
            { type: "gap", sentence: "What's your ___?", answers: ["name"], ar: "ما اسمك؟", hint: "n…" },
            { type: "translate", ar: "شكرًا.", answers: ["Thank you.", "Thanks."] },
            { type: "listen", text: "How do you spell that?", ar: "كيف تتهجّى ذلك؟" },
            askAr("كيف تكتب «خالد» غالبًا بالإنجليزية؟", ["Khalid", "Halid", "Xalid"], ex("خ is usually written kh.", "حرف الخاء يُكتب عادة kh."))
          ],
          speaking: ["My name is …", "How do you spell that?", "Thank you."],
          writing: { prompt: { en: "Write your first name and surname, then spell them with dashes.", ar: "اكتب اسمك الأول واسم عائلتك، ثم تهجّهما بشَرطات." }, model: "My name is Omar Said. O-M-A-R S-A-I-D.", checklist: [ex("Capital letters for names", "حرف كبير للأسماء"), ex("Full stop at the end", "نقطة في النهاية")], minWords: 4 }
        }
      ]
    },
    {
      id: "f-u2", level: "F", title: { en: "Reading short words", ar: "قراءة الكلمات القصيرة" },
      lessons: [
        {
          id: "f-u2-l1",
          title: { en: "Short vowels: a, e, i, o, u", ar: "الحركات القصيرة: a, e, i, o, u" },
          objectives: [ex("Read three-letter words like cat, bed, sit", "تقرأ كلمات من ثلاثة حروف مثل cat و bed و sit"), ex("Hear the difference between the five short vowels", "تسمع الفرق بين الحركات القصيرة الخمس")],
          vocab: [
            V("cat", "قطة", "/kæt/", "The cat is black.", "القطة سوداء."),
            V("bed", "سرير", "/bed/", "The bed is big.", "السرير كبير."),
            V("sit", "يجلس", "/sɪt/", "Sit down, please.", "اجلس من فضلك."),
            V("hot", "حار", "/hɒt/", "The tea is hot.", "الشاي حار."),
            V("cup", "كوب", "/kʌp/", "A cup of tea.", "كوب شاي."),
            V("map", "خريطة", "/mæp/", "Look at the map.", "انظر إلى الخريطة."),
            V("ten", "عشرة", "/ten/", "I have ten pens.", "لدي عشرة أقلام."),
            V("big", "كبير", "/bɪɡ/", "A big house.", "بيت كبير."),
            V("box", "صندوق", "/bɒks/", "The box is red.", "الصندوق أحمر."),
            V("bus", "حافلة", "/bʌs/", "I go by bus.", "أذهب بالحافلة.")
          ],
          dialogue: [],
          grammar: {
            title: { en: "Five short vowel sounds", ar: "خمسة أصوات للحركات القصيرة" },
            explanation: {
              en: "In a short word with one vowel between two consonants (c-a-t), the vowel is usually short. English has five short vowel letters with five different sounds, while Arabic has three short vowels (fatha, kasra, damma).",
              ar: "في الكلمة القصيرة التي فيها حرف علّة واحد بين ساكنين (c-a-t) يكون الصوت قصيرًا غالبًا. للإنجليزية خمسة أصوات قصيرة، بينما للعربية ثلاث حركات فقط (الفتحة والكسرة والضمة)، لذلك تحتاج أذنك تدريبًا على الفروق."
            },
            table: { headers: ["Letter", "Sound", "Close to", "Words"], rows: [["a", "/æ/", "فتحة ممالة نحو الكسر", "cat, map, bag"], ["e", "/e/", "كسرة مفتوحة", "bed, ten, red"], ["i", "/ɪ/", "كسرة قصيرة", "sit, big, fish"], ["o", "/ɒ/", "ضمة مفتوحة", "hot, box, dog"], ["u", "/ʌ/", "فتحة قصيرة", "cup, bus, sun"]] },
            rules: [ex("Blend the sounds: c-a-t → cat.", "ادمج الأصوات: c-a-t ← cat."), ex("The letter u in cup sounds close to Arabic fatha, not damma.", "حرف u في cup يُنطق قريبًا من الفتحة لا الضمة.")],
            examples: [ex("a hot cup", "كوب ساخن"), ex("a big red bus", "حافلة حمراء كبيرة"), ex("The cat is on the bed.", "القطة على السرير.")],
            arabicNote: "يخلط كثير من العرب بين e و i (pen و pin)، وينطقون u في bus ضمة «بُص». قل bus بفتحة قصيرة: «بَص».",
            mistakes: [{ wrong: "pin (for pen)", right: "pen /pen/", why: "e أوسع من i: افتح فمك قليلًا." }, { wrong: "bus /bʊs/", right: "bus /bʌs/", why: "u هنا قريبة من الفتحة." }]
          },
          exercises: [
            hear("bed", ["bed", "bid", "bad"]),
            hear("cup", ["cup", "cap", "cop"]),
            hear("sit", ["sit", "set", "sat"]),
            hear("hot", ["hot", "hat", "hut"]),
            hear("ten", ["ten", "tin", "tan"]),
            { type: "match", pairs: [["cat", "قطة"], ["bed", "سرير"], ["cup", "كوب"], ["bus", "حافلة"], ["box", "صندوق"]] },
            askAr("أي كلمة فيها صوت u القريب من الفتحة؟", ["sun", "sit", "set"], ex("u in sun, cup, bus = /ʌ/.", "u في sun و cup و bus تُنطق /ʌ/ قريبة من الفتحة.")),
            { type: "gap", sentence: "The tea is ___.", answers: ["hot"], ar: "الشاي حار.", hint: "h_t" },
            { type: "order", en: "The cat is on the bed.", ar: "القطة على السرير." },
            { type: "listen", text: "a big red bus", ar: "حافلة حمراء كبيرة" }
          ],
          speaking: ["cat, bed, sit, hot, cup.", "The cat is on the bed.", "A big red bus."],
          writing: { prompt: { en: "Write five short words, one for each vowel: a, e, i, o, u.", ar: "اكتب خمس كلمات قصيرة، كلمة لكل حرف علّة: a و e و i و o و u." }, model: "cat, bed, sit, hot, cup", checklist: [ex("One word for each vowel", "كلمة لكل حرف علّة")], minWords: 5 }
        },
        {
          id: "f-u2-l2",
          title: { en: "Letter pairs: sh, ch, th, ng, ck", ar: "الحروف المزدوجة: sh و ch و th و ng و ck" },
          objectives: [ex("Read two letters that make one sound", "تقرأ حرفين يصنعان صوتًا واحدًا"), ex("Say th, sh and ch correctly", "تنطق th و sh و ch نطقًا صحيحًا")],
          vocab: [
            V("ship", "سفينة", "/ʃɪp/", "A big ship.", "سفينة كبيرة.", { tip: "sh = ش" }),
            V("fish", "سمكة", "/fɪʃ/", "I like fish.", "أحب السمك."),
            V("chair", "كرسي", "/tʃeə/", "Sit on the chair.", "اجلس على الكرسي.", { tip: "ch = تش" }),
            V("lunch", "غداء", "/lʌntʃ/", "Lunch is ready.", "الغداء جاهز."),
            V("think", "يفكّر", "/θɪŋk/", "I think so.", "أظن ذلك.", { tip: "th هنا = ث" }),
            V("this", "هذا", "/ðɪs/", "This is my bag.", "هذه حقيبتي.", { tip: "th هنا = ذ" }),
            V("sing", "يغنّي", "/sɪŋ/", "Birds sing.", "الطيور تغرّد.", { tip: "ng صوت أنفي واحد: لا تنطق g" }),
            V("back", "ظهر / خلف", "/bæk/", "Come back!", "ارجع!", { tip: "ck = k" }),
            V("phone", "هاتف", "/fəʊn/", "My phone is new.", "هاتفي جديد.", { tip: "ph = f" }),
            V("when", "متى", "/wen/", "When is lunch?", "متى الغداء؟", { tip: "wh = w" })
          ],
          dialogue: [],
          grammar: {
            title: { en: "Two letters, one sound", ar: "حرفان وصوت واحد" },
            explanation: {
              en: "Some pairs of letters make one sound. Learn them as one unit: sh, ch, th, ph, wh, ck, ng.",
              ar: "بعض أزواج الحروف تصنع صوتًا واحدًا، فاحفظها وحدة واحدة: sh و ch و th و ph و wh و ck و ng."
            },
            table: { headers: ["Letters", "Sound", "Arabic", "Words"], rows: [["sh", "/ʃ/", "ش", "ship, fish"], ["ch", "/tʃ/", "تش", "chair, lunch"], ["th", "/θ/", "ث", "think, three"], ["th", "/ð/", "ذ", "this, mother"], ["ph", "/f/", "ف", "phone, photo"], ["wh", "/w/", "و", "when, what"], ["ck", "/k/", "ك", "back, black"], ["ng", "/ŋ/", "ن أنفية", "sing, long"]] },
            rules: [ex("th: put your tongue between your teeth. Not /s/, /z/, /t/ or /d/.", "th: ضع لسانك بين أسنانك. ليست س ولا ز ولا ت ولا د."), ex("ng at the end: do not add a /g/ sound: sing, not sin-g.", "ng في آخر الكلمة: لا تضف صوت g: sing وليس «سينج».")],
            examples: [ex("Think of a fish.", "فكّر في سمكة."), ex("This chair is black.", "هذا الكرسي أسود."), ex("When is lunch?", "متى الغداء؟")],
            arabicNote: "عندك الثاء والذال في العربية الفصحى، فاستخدمهما: think تبدأ بثاء، وthis تبدأ بذال. الخطأ الشائع هو نطقها «سِنك» و«زِس» تأثرًا باللهجات.",
            mistakes: [{ wrong: "sink (for think)", right: "think /θɪŋk/", why: "th = ث، واللسان بين الأسنان." }, { wrong: "sin-g", right: "sing /sɪŋ/", why: "ng صوت أنفي واحد." }]
          },
          exercises: [
            hear("ship", ["ship", "chip", "sip"]),
            hear("chair", ["chair", "share", "hair"]),
            hear("think", ["think", "sink", "tink"]),
            hear("this", ["this", "zis", "dis"]),
            hear("sing", ["sing", "sin", "sink"]),
            { type: "match", pairs: [["sh", "ش"], ["ch", "تش"], ["ph", "ف"], ["ck", "ك"], ["wh", "و"]] },
            askAr("في أي كلمة تُنطق th مثل الذال؟", ["this", "think", "three"], ex("this, that, mother: /ð/.", "this و that و mother بالذال.")),
            { type: "gap", sentence: "My ___ is new.", answers: ["phone"], ar: "هاتفي جديد.", hint: "ph…" },
            { type: "order", en: "This chair is black.", ar: "هذا الكرسي أسود." },
            { type: "listen", text: "Think of a fish.", ar: "فكّر في سمكة." }
          ],
          speaking: ["ship, chair, think, this, sing.", "This chair is black.", "I think the fish is big."],
          writing: { prompt: { en: "Write one word for each: sh, ch, th, ph, ck.", ar: "اكتب كلمة واحدة لكل من: sh و ch و th و ph و ck." }, model: "fish, chair, think, phone, back", checklist: [ex("Five words", "خمس كلمات")], minWords: 5 }
        },
        {
          id: "f-u2-l3",
          title: { en: "Magic e: cap or cape?", ar: "حرف e الصامت: cap أم cape؟" },
          objectives: [ex("Read long vowels with a silent e at the end", "تقرأ الحركات الطويلة مع e الصامتة في آخر الكلمة"), ex("Tell cap from cape, kit from kite", "تميّز cap من cape و kit من kite")],
          vocab: [
            V("cake", "كعكة", "/keɪk/", "A chocolate cake.", "كعكة شوكولاتة."),
            V("name", "اسم", "/neɪm/", "What's your name?", "ما اسمك؟"),
            V("five", "خمسة", "/faɪv/", "Five days.", "خمسة أيام."),
            V("time", "وقت", "/taɪm/", "What time is it?", "كم الساعة؟"),
            V("home", "بيت / المنزل", "/həʊm/", "I'm at home.", "أنا في البيت."),
            V("phone", "هاتف", "/fəʊn/", "Call me on the phone.", "اتصل بي على الهاتف."),
            V("cute", "لطيف", "/kjuːt/", "A cute cat.", "قطة لطيفة."),
            V("these", "هؤلاء / هذه", "/ðiːz/", "These are my books.", "هذه كتبي.")
          ],
          dialogue: [],
          grammar: {
            title: { en: "Silent e makes the vowel say its name", ar: "e الصامتة تجعل الحرف يُنطق باسمه" },
            explanation: {
              en: "When a word ends in vowel + consonant + e, the e is silent and the first vowel says its letter name: cap → cape, kit → kite, hop → hope, cut → cute.",
              ar: "حين تنتهي الكلمة بحرف علّة + ساكن + e، لا تُنطق e، ويُنطق حرف العلّة الأول باسمه: cap ← cape، و kit ← kite، و hop ← hope، و cut ← cute."
            },
            table: { headers: ["Short", "Long (+e)", "Vowel sound"], rows: [["cap", "cape", "/eɪ/"], ["kit", "kite", "/aɪ/"], ["hop", "hope", "/əʊ/"], ["cut", "cute", "/juː/"], ["pet", "Pete", "/iː/"]] },
            rules: [ex("Do not pronounce the final e.", "لا تنطق e الأخيرة."), ex("Many common words follow this pattern: make, like, home, use.", "كثير من الكلمات الشائعة تتبع هذا النمط: make و like و home و use.")],
            examples: [ex("I like cake.", "أحب الكعك."), ex("Five o'clock is a good time.", "الساعة الخامسة وقت مناسب."), ex("I hope you are at home.", "أتمنى أنك في البيت.")],
            arabicNote: "لا تنطق e الأخيرة أبدًا: like تُنطق «لايك» لا «لايكي». هذه قاعدة تفتح لك قراءة مئات الكلمات.",
            mistakes: [{ wrong: "ma-ke /mæki/", right: "make /meɪk/", why: "e الأخيرة صامتة، و a تُنطق باسمها." }]
          },
          exercises: [
            hear("cape", ["cape", "cap", "cup"]),
            hear("kite", ["kite", "kit", "cat"]),
            hear("hope", ["hope", "hop", "hip"]),
            hear("cute", ["cute", "cut", "cat"]),
            askAr("كيف تُنطق a في كلمة name؟", ["/eɪ/ مثل اسم الحرف A", "/æ/ مثل cat", "لا تُنطق"], ex("Silent e makes a say its name.", "e الصامتة تجعل a تُنطق باسمها."), "grammar"),
            askAr("أي كلمة فيها e صامتة؟", ["home", "hot", "ten"]),
            { type: "match", pairs: [["cake", "كعكة"], ["five", "خمسة"], ["time", "وقت"], ["home", "بيت"], ["cute", "لطيف"]] },
            { type: "gap", sentence: "I like ___.", answers: ["cake"], ar: "أحب الكعك.", hint: "c _ k e" },
            { type: "order", en: "What time is it?", ar: "كم الساعة؟" },
            { type: "listen", text: "I hope you are at home.", ar: "أتمنى أنك في البيت." }
          ],
          speaking: ["cap, cape. kit, kite.", "hop, hope. cut, cute.", "I like cake."],
          writing: { prompt: { en: "Add a magic e and write the new word: cap, kit, hop, cut.", ar: "أضف e الصامتة واكتب الكلمة الجديدة: cap و kit و hop و cut." }, model: "cape, kite, hope, cute", checklist: [ex("Four new words", "أربع كلمات جديدة")], minWords: 4 }
        }
      ]
    },
    {
      id: "f-u3", level: "F", title: { en: "First words and sentences", ar: "أول الكلمات والجمل" },
      lessons: [
        {
          id: "f-u3-l1",
          title: { en: "Numbers 0–20", ar: "الأرقام من ٠ إلى ٢٠" },
          objectives: [ex("Say and write numbers 0–20", "تنطق الأرقام من ٠ إلى ٢٠ وتكتبها"), ex("Tell 13 from 30", "تميّز 13 من 30"), ex("Read Western digits", "تقرأ الأرقام الغربية")],
          vocab: [
            V("one", "واحد · 1", "/wʌn/", "One cup.", "كوب واحد."),
            V("two", "اثنان · 2", "/tuː/", "Two books.", "كتابان."),
            V("three", "ثلاثة · 3", "/θriː/", "Three days.", "ثلاثة أيام."),
            V("four", "أربعة · 4", "/fɔː/", "Four cars.", "أربع سيارات."),
            V("five", "خمسة · 5", "/faɪv/", "Five minutes.", "خمس دقائق."),
            V("eight", "ثمانية · 8", "/eɪt/", "Eight o'clock.", "الساعة الثامنة."),
            V("ten", "عشرة · 10", "/ten/", "Ten rials.", "عشرة ريالات."),
            V("twelve", "اثنا عشر · 12", "/twelv/", "Twelve months.", "اثنا عشر شهرًا."),
            V("thirteen", "ثلاثة عشر · 13", "/ˌθɜːˈtiːn/", "I'm thirteen.", "عمري ثلاثة عشر عامًا.", { tip: "النبر في الآخر: thir-TEEN" }),
            V("twenty", "عشرون · 20", "/ˈtwenti/", "Twenty students.", "عشرون طالبًا.")
          ],
          dialogue: [
            { speaker: "Seller", en: "That's fifteen rials, please.", ar: "خمسة عشر ريالًا من فضلك." },
            { speaker: "Huda", en: "Sorry, fifteen or fifty?", ar: "عفوًا، خمسة عشر أم خمسون؟" },
            { speaker: "Seller", en: "Fifteen. One, five.", ar: "خمسة عشر. واحد، خمسة." },
            { speaker: "Huda", en: "OK. Here you are.", ar: "حسنًا. تفضّل." }
          ],
          grammar: {
            title: { en: "Western digits and the -teen / -ty trap", ar: "الأرقام الغربية وفخّ ‎-teen و ‎-ty" },
            explanation: {
              en: "English uses Western digits (0 1 2 3 4 5 6 7 8 9), written left to right. Numbers 13–19 end in -teen with stress at the end (thirTEEN). Tens end in -ty with stress at the start (THIRty).",
              ar: "تستخدم الإنجليزية الأرقام الغربية (0 1 2 3 4 5 6 7 8 9) وتُكتب من اليسار. الأرقام من 13 إلى 19 تنتهي بـ ‎-teen والنبر في آخرها (thirTEEN)، والعشرات تنتهي بـ ‎-ty والنبر في أولها (THIRty)."
            },
            table: { headers: ["Digit", "Word", "Digit", "Word"], rows: [["0", "zero", "11", "eleven"], ["6", "six", "13", "thirteen"], ["7", "seven", "15", "fifteen"], ["9", "nine", "30", "thirty"], ["10", "ten", "50", "fifty"]] },
            rules: [ex("13–19: stress -TEEN: fifTEEN.", "من 13 إلى 19: النبر على TEEN."), ex("20, 30, 40…: stress the first part: FIFty.", "20 و 30 و 40: النبر على المقطع الأول.")],
            examples: [ex("My phone number is zero nine one five…", "رقم هاتفي صفر تسعة واحد خمسة…"), ex("Fifteen, not fifty.", "خمسة عشر، لا خمسون.")],
            arabicNote: "الأرقام الهندية (٣ ٥ ٧) التي تستخدمها في العربية ليست الأرقام الإنجليزية: 3 و 5 و 7. وفي العربية نقول «خمسة وعشرين» فنبدأ بالآحاد، أما الإنجليزية فتبدأ بالعشرات: twenty-five.",
            mistakes: [{ wrong: "five and twenty", right: "twenty-five", why: "الإنجليزية تبدأ بالعشرات." }]
          },
          exercises: [
            hear("thirteen", ["13", "30", "3"], ex("-teen: stress at the end.", "‎-teen: النبر في الآخر.")),
            hear("fifty", ["50", "15", "5"], ex("-ty: stress at the start.", "‎-ty: النبر في البداية.")),
            hear("eight", ["8", "18", "80"]),
            hear("twelve", ["12", "20", "2"]),
            { type: "match", pairs: [["3", "three"], ["7", "seven"], ["11", "eleven"], ["15", "fifteen"], ["20", "twenty"]], rightLtr: true },
            { type: "match", pairs: [["٣", "3"], ["٥", "5"], ["٧", "7"], ["٢", "2"], ["٩", "9"]], rightLtr: true },
            askAr("كيف تقول ٢٥ بالإنجليزية؟", ["twenty-five", "five-twenty", "fifty-two"], ex("Tens first: twenty-five.", "العشرات أولًا: twenty-five.")),
            { type: "gap", sentence: "One, two, three, ___, five.", answers: ["four"], ar: "واحد، اثنان، ثلاثة، أربعة، خمسة." },
            { type: "listen", text: "Fifteen, not fifty.", ar: "خمسة عشر، لا خمسون." },
            { type: "translate", ar: "عشرة ريالات.", answers: ["Ten rials.", "10 rials."] }
          ],
          speaking: ["One, two, three, four, five.", "Thirteen, thirty. Fifteen, fifty.", "My phone number is …"],
          writing: { prompt: { en: "Write the numbers 1 to 10 in words.", ar: "اكتب الأرقام من 1 إلى 10 بالحروف." }, model: "one, two, three, four, five, six, seven, eight, nine, ten", checklist: [ex("Spelling", "الإملاء")], minWords: 10 }
        },
        {
          id: "f-u3-l2",
          title: { en: "Sight words: the, a, is, I, you", ar: "الكلمات الأكثر تكرارًا" },
          objectives: [ex("Read the 20 most common English words at a glance", "تقرأ أكثر عشرين كلمة شيوعًا بنظرة واحدة"), ex("Know words that do not follow the rules", "تعرف كلمات لا تتبع قواعد القراءة")],
          vocab: [
            V("the", "الـ (أداة التعريف)", "/ðə/", "the book", "الكتاب"),
            V("a", "أداة نكرة (واحد)", "/ə/", "a book", "كتاب"),
            V("is", "يكون (هو/هي)", "/ɪz/", "It is big.", "إنه كبير."),
            V("I", "أنا", "/aɪ/", "I am Huda.", "أنا هدى."),
            V("you", "أنت / أنتم", "/juː/", "You are kind.", "أنت لطيف."),
            V("and", "و", "/ænd/", "tea and coffee", "شاي وقهوة"),
            V("to", "إلى", "/tuː/", "Go to school.", "اذهب إلى المدرسة."),
            V("my", "ـي (ملكيتي)", "/maɪ/", "my bag", "حقيبتي"),
            V("have", "يملك / لدي", "/hæv/", "I have a car.", "لدي سيارة."),
            V("what", "ماذا / ما", "/wɒt/", "What is this?", "ما هذا؟"),
            V("where", "أين", "/weə/", "Where is the bank?", "أين البنك؟"),
            V("one", "واحد", "/wʌn/", "one day", "يوم واحد", { tip: "تُنطق «وَن» رغم كتابتها" })
          ],
          dialogue: [
            { speaker: "Ali", en: "What is this?", ar: "ما هذا؟" },
            { speaker: "Mona", en: "It is a phone.", ar: "إنه هاتف." },
            { speaker: "Ali", en: "Is it your phone?", ar: "هل هو هاتفك؟" },
            { speaker: "Mona", en: "Yes, it is my phone.", ar: "نعم، إنه هاتفي." }
          ],
          grammar: {
            title: { en: "the and a", ar: "the و a" },
            explanation: {
              en: "a means one, any: a book. the means a specific one we both know: the book on the table. a is like Arabic tanween (كتابٌ); the is like al- (الكتاب).",
              ar: "a تعني واحدًا غير محدد: a book (كتابٌ). و the تعني شيئًا محددًا نعرفه: the book (الكتاب). تذكّر: a تشبه التنوين، و the تشبه «الـ»."
            },
            table: { headers: ["English", "Arabic"], rows: [["a book", "كتابٌ"], ["the book", "الكتاب"], ["an apple", "تفاحةٌ"], ["the apple", "التفاحة"]] },
            rules: [ex("Use an before a vowel sound: an apple, an egg.", "استخدم an قبل صوت متحرك: an apple و an egg."), ex("Some words are not read by the rules: the, one, two, you, what. Learn them by sight.", "بعض الكلمات لا تُقرأ بالقواعد: the و one و two و you و what، فاحفظ شكلها.")],
            examples: [ex("I have a cat. The cat is black.", "لدي قطة. القطة سوداء."), ex("What is this? It is an egg.", "ما هذا؟ إنها بيضة.")],
            arabicNote: "في العربية نقول «أنا طالب» بلا أداة، أما الإنجليزية فتحتاج a: I am a student. تعوّد على a من أول يوم.",
            mistakes: [{ wrong: "I am student.", right: "I am a student.", why: "المفرد المعدود يحتاج a." }, { wrong: "a apple", right: "an apple", why: "an قبل الصوت المتحرك." }]
          },
          exercises: [
            hear("the", ["the", "a", "to"]),
            hear("where", ["where", "what", "when"]),
            askAr("اختر الصحيح: ___ apple", ["an", "a", "the a"], ex("an before a vowel sound.", "an قبل الصوت المتحرك."), "grammar"),
            askAr("أي جملة صحيحة؟", ["I am a student.", "I am student.", "I student."], ex("I am + a + job.", "I am ثم a ثم المهنة."), "grammar"),
            { type: "fix", sentence: "It is a egg.", wrong: "a", correct: "It is an egg.", explain: ex("an before a vowel sound.", "an قبل الصوت المتحرك.") },
            { type: "gap", sentence: "___ is this? It is a pen.", answers: ["What"], ar: "ما هذا؟ إنه قلم." },
            { type: "order", en: "Is it your phone?", ar: "هل هو هاتفك؟" },
            { type: "match", pairs: [["I", "أنا"], ["you", "أنت"], ["and", "و"], ["where", "أين"], ["my", "ـي"]] },
            { type: "translate", ar: "لدي قطة.", answers: ["I have a cat.", "I've got a cat."] },
            { type: "listen", text: "Where is the bank?", ar: "أين البنك؟" }
          ],
          speaking: ["What is this?", "It is my phone.", "I have a cat and a dog."],
          writing: { prompt: { en: "Write three sentences with I have, It is and This is.", ar: "اكتب ثلاث جمل تستخدم فيها I have و It is و This is." }, model: "I have a bag. It is black. This is my phone.", checklist: [ex("a / an before nouns", "a أو an قبل الأسماء"), ex("Capital I", "I كبيرة")], minWords: 9 }
        },
        {
          id: "f-u3-l3",
          title: { en: "My first sentences", ar: "أول جملي" },
          objectives: [ex("Greet people and say who you are", "تحيّي الناس وتقول من أنت"), ex("Make sentences with I am / It is / This is", "تكوّن جملًا بـ I am و It is و This is"), ex("Write a sentence with a capital and a full stop", "تكتب جملة بحرف كبير ونقطة")],
          vocab: [
            V("hello", "مرحبًا", "/həˈləʊ/", "Hello, Sara!", "مرحبًا يا سارة!"),
            V("goodbye", "مع السلامة", "/ɡʊdˈbaɪ/", "Goodbye, see you!", "مع السلامة، أراك لاحقًا!"),
            V("yes", "نعم", "/jes/", "Yes, I am.", "نعم."),
            V("no", "لا", "/nəʊ/", "No, it isn't.", "لا، ليس كذلك."),
            V("student", "طالب", "/ˈstjuːdnt/", "I am a student.", "أنا طالب."),
            V("teacher", "معلم", "/ˈtiːtʃə/", "She is a teacher.", "هي معلمة."),
            V("from", "من", "/frɒm/", "I'm from Oman.", "أنا من عُمان."),
            V("good", "جيد", "/ɡʊd/", "Good morning!", "صباح الخير!")
          ],
          dialogue: [
            { speaker: "Laila", en: "Hello! I am Laila.", ar: "مرحبًا! أنا ليلى." },
            { speaker: "Yusuf", en: "Hello, Laila. I am Yusuf.", ar: "مرحبًا يا ليلى. أنا يوسف." },
            { speaker: "Laila", en: "Are you a student?", ar: "هل أنت طالب؟" },
            { speaker: "Yusuf", en: "Yes, I am. I am from Oman.", ar: "نعم. أنا من عُمان." },
            { speaker: "Laila", en: "Nice to meet you. Goodbye!", ar: "تشرّفت بمعرفتك. مع السلامة!" }
          ],
          grammar: {
            title: { en: "Every sentence needs a verb: I am, it is", ar: "كل جملة تحتاج فعلًا: I am و it is" },
            explanation: {
              en: "In Arabic we can say «أنا طالب» with no verb. In English the verb be is necessary: I am a student. It is big. This is my bag.",
              ar: "في العربية نقول «أنا طالب» بلا فعل. أما في الإنجليزية فلا بد من فعل الكينونة: I am a student و It is big و This is my bag."
            },
            table: { headers: ["Subject", "be", "Rest"], rows: [["I", "am", "a student."], ["You", "are", "my friend."], ["It", "is", "big."], ["This", "is", "my bag."]] },
            rules: [ex("Start with a capital letter and end with a full stop.", "ابدأ بحرف كبير وانتهِ بنقطة."), ex("In speech: I'm, it's, you're.", "في الكلام نختصر: I'm و it's و you're.")],
            examples: [ex("I am Laila.", "أنا ليلى."), ex("It is a good day.", "إنه يوم جيد."), ex("This is my teacher.", "هذا معلمي.")],
            arabicNote: "أهم عادة تبنيها الآن: لا تحذف am / is / are. «I happy» و«She teacher» من أكثر أخطاء العرب شيوعًا حتى في المستويات المتقدمة.",
            mistakes: [{ wrong: "I student.", right: "I am a student.", why: "لا بد من am، والمهنة تحتاج a." }, { wrong: "It big.", right: "It is big.", why: "الصفة تحتاج is قبلها." }]
          },
          exercises: [
            askAr("أكمل: I ___ a student.", ["am", "is", "are"], ex("I → am.", "مع I نستخدم am."), "grammar"),
            askAr("أكمل: It ___ big.", ["is", "am", "are"], null, "grammar"),
            { type: "fix", sentence: "I happy today.", wrong: "happy", correct: "I am happy today.", explain: ex("The verb am is missing.", "الفعل am محذوف.") },
            { type: "gap", sentence: "This ___ my bag.", answers: ["is"], ar: "هذه حقيبتي." },
            { type: "order", en: "I am from Oman.", ar: "أنا من عُمان." },
            { type: "order", en: "Are you a student?", ar: "هل أنت طالب؟" },
            { type: "translate", ar: "أنا معلم.", answers: ["I am a teacher.", "I'm a teacher."] },
            { type: "match", pairs: [["hello", "مرحبًا"], ["goodbye", "مع السلامة"], ["yes", "نعم"], ["no", "لا"], ["good", "جيد"]] },
            hear("Nice to meet you.", ["Nice to meet you.", "Nice to see you.", "Nice to meet Sue."]),
            { type: "listen", text: "Hello! I am Laila.", ar: "مرحبًا! أنا ليلى." }
          ],
          speaking: ["Hello! I am …", "I am from …", "Nice to meet you."],
          writing: { prompt: { en: "Introduce yourself in three sentences: your name, where you are from, and your job or study.", ar: "عرّف بنفسك في ثلاث جمل: اسمك، ومن أين أنت، وعملك أو دراستك." }, model: "Hello! I am Huda. I am from Sohar. I am a student.", checklist: [ex("am in every sentence", "am في كل جملة"), ex("Capital letters", "حروف كبيرة"), ex("Full stops", "نقاط")], minWords: 10 }
        }
      ]
    }
  ]
};
