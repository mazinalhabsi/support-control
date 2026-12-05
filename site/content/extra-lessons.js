// Lessons that fill gaps found in the curriculum audit (docs/01-evaluation.md): grammar points
// listed in the English Profile / CEFR inventories for A1–B1 that the original course skipped.
// Each entry is inserted right after the lesson named in `after`.

const V = (word, ar, ipa, example, exampleAr) => ({ id: "", word, ar, ipa, example, exampleAr });
const D = (speaker, en, ar) => ({ speaker, en, ar });
const E = (en, ar) => ({ en, ar });
const M = (wrong, right, why) => ({ wrong, right, why });
const mcq = (prompt, options, explain, skill = "grammar") => ({ type: "mcq", prompt, options, answer: 0, explain, skill });
const gap = (sentence, answers, ar, explain, hint) => ({ type: "gap", sentence, answers, ar, explain, ...(hint ? { hint } : {}) });
const fix = (sentence, wrong, correct, explain) => ({ type: "fix", sentence, wrong, correct, explain });
const order = (en, ar) => ({ type: "order", en, ar });
const tr = (ar, answers) => ({ type: "translate", ar, answers });
const listen = (text, ar) => ({ type: "listen", text, ar });
const match = pairs => ({ type: "match", pairs });

export const EXTRA_LESSONS = [
  // ------------------------------------------------------------------ A1
  {
    after: "a1-u2-l2",
    lesson: {
      id: "a1-x-objpro",
      title: { en: "Call me! Object pronouns", ar: "اتصل بي! ضمائر المفعول" },
      objectives: [E("Use me, you, him, her, it, us, them after verbs", "تستخدم me و him و her و them بعد الأفعال"), E("Use object pronouns after prepositions: with me, for her", "تستخدمها بعد حروف الجر: with me و for her")],
      vocab: [V("call", "يتصل بـ", "/kɔːl/", "Call me tonight.", "اتصل بي الليلة."), V("help", "يساعد", "/help/", "Can you help us?", "هل تستطيع مساعدتنا؟"), V("visit", "يزور", "/ˈvɪzɪt/", "We visit them on Fridays.", "نزورهم أيام الجمعة."), V("love", "يحب", "/lʌv/", "I love you, Mum.", "أحبك يا أمي."), V("know", "يعرف", "/nəʊ/", "Do you know him?", "هل تعرفه؟"), V("with", "مع", "/wɪð/", "Come with me.", "تعال معي."), V("for", "لـ / من أجل", "/fɔː/", "This is for her.", "هذا لها."), V("ask", "يسأل", "/ɑːsk/", "Ask them.", "اسألهم.")],
      dialogue: [D("Noor", "Do you know the new teacher?", "هل تعرف المعلم الجديد؟"), D("Saif", "Yes, I know him. He's very nice.", "نعم، أعرفه. إنه لطيف جدًا."), D("Noor", "Can you introduce me to him?", "هل يمكنك أن تعرّفني عليه؟"), D("Saif", "Sure. Come with me after class.", "بالتأكيد. تعالي معي بعد الحصة."), D("Noor", "Thanks! And the books? Where are they?", "شكرًا! والكتب؟ أين هي؟"), D("Saif", "I have them. I can give them to you now.", "هي معي. أستطيع أن أعطيك إياها الآن.")],
      grammar: {
        title: E("Object pronouns", "ضمائر المفعول"),
        explanation: E("Subject pronouns (I, he, she…) come before the verb. Object pronouns (me, him, her…) come after the verb or after a preposition. In Arabic these are attached endings: يعرفني، أعرفه، معها.", "ضمائر الفاعل (I و he و she) تأتي قبل الفعل. أما ضمائر المفعول (me و him و her) فتأتي بعد الفعل أو بعد حرف الجر. في العربية هي ضمائر متصلة: يعرفني، أعرفه، معها؛ وفي الإنجليزية كلمات منفصلة."),
        table: { headers: ["Subject", "Object", "Example"], rows: [["I", "me", "Call me."], ["you", "you", "I love you."], ["he", "him", "I know him."], ["she", "her", "This is for her."], ["it", "it", "I like it."], ["we", "us", "Help us!"], ["they", "them", "Ask them."]] },
        rules: [E("After a verb: I see him (not I see he).", "بعد الفعل: I see him وليس I see he."), E("After a preposition: with me, for them, to her.", "بعد حرف الجر: with me و for them و to her."), E("Don't repeat the object: The book, I like it. → I like the book.", "لا تكرر المفعول: I like the book وليس The book, I like it.")],
        examples: [E("Can you help me?", "هل تستطيع مساعدتي؟"), E("We visit them every week.", "نزورهم كل أسبوع."), E("Sara is here. Talk to her.", "سارة هنا. تحدّث إليها.")],
        arabicNote: "لأن العربية تلصق الضمير بالفعل («أعرفه»)، ينساه بعض المتعلمين: «I know» بدل I know him، أو يكررونه: «The car, I like it». اكتب الضمير كلمة مستقلة مرة واحدة فقط.",
        mistakes: [M("I know he.", "I know him.", "بعد الفعل نستخدم him."), M("Come with I.", "Come with me.", "بعد with نستخدم me."), M("This is for she.", "This is for her.", "بعد for نستخدم her.")]
      },
      exercises: [
        mcq("I don't know ___. Who is he?", ["him", "he", "his"], E("After a verb: him.", "بعد الفعل: him.")),
        mcq("Can you help ___? We're lost.", ["us", "we", "our"], E("After help: us.", "بعد help: us.")),
        mcq("These flowers are for ___ — my mum.", ["her", "she", "hers"], E("After a preposition: her.", "بعد حرف الجر: her.")),
        mcq("Where are my keys? I can't find ___.", ["them", "they", "it"], E("keys = plural → them.", "keys جمع → them.")),
        gap("Please call ___ tomorrow. My number is 9123 4567.", ["me"], "اتصل بي غدًا من فضلك.", E("I → me after a verb.", "I تصبح me بعد الفعل."), "m_"),
        gap("Ahmed is new. Say hello to ___.", ["him"], "أحمد جديد. سلّم عليه.", E("Ahmed = he → him.", "أحمد = he → him.")),
        fix("Come with I to the shop.", "I", "Come with me to the shop.", E("After with: me.", "بعد with نستخدم me.")),
        order("Do you know her brother?", "هل تعرف أخاها؟"),
        tr("أحبهم كثيرًا.", ["I love them very much.", "I love them a lot.", "I really love them."]),
        listen("Can you give it to them?", "هل يمكنك أن تعطيه لهم؟")
      ],
      speaking: ["Can you help me, please?", "I know him. He's my neighbour.", "Come with us!"],
      writing: { prompt: E("Write about three people you love and what you do with them.", "اكتب عن ثلاثة أشخاص تحبهم وما تفعله معهم."), model: "I love my grandmother. I visit her every Friday. My brothers are funny. I play football with them. My friend Ali helps me with English.", checklist: [E("Use him / her / them", "استخدم him و her و them"), E("Use with / for + pronoun", "استخدم with أو for + ضمير")], minWords: 25 }
    }
  },
  {
    after: "a1-u3-l2",
    lesson: {
      id: "a1-x-prep",
      title: { en: "In, on, under: prepositions of place", ar: "في، على، تحت: حروف الجر للمكان" },
      objectives: [E("Say where things are: in, on, under, next to, between, behind, in front of", "تصف أماكن الأشياء"), E("Ask and answer “Where is…?”", "تسأل وتجيب: أين…؟")],
      vocab: [V("in", "في / داخل", "/ɪn/", "The phone is in my bag.", "الهاتف في حقيبتي."), V("on", "على", "/ɒn/", "The keys are on the table.", "المفاتيح على الطاولة."), V("under", "تحت", "/ˈʌndə/", "The cat is under the bed.", "القطة تحت السرير."), V("next to", "بجانب", "/ˈnekst tə/", "The bank is next to the café.", "البنك بجانب المقهى."), V("between", "بين", "/bɪˈtwiːn/", "The shop is between the bank and the school.", "المحل بين البنك والمدرسة."), V("behind", "خلف", "/bɪˈhaɪnd/", "The car is behind the house.", "السيارة خلف البيت."), V("in front of", "أمام", "/ɪn ˈfrʌnt əv/", "I'm in front of the mosque.", "أنا أمام المسجد."), V("shelf", "رف", "/ʃelf/", "The books are on the shelf.", "الكتب على الرف.")],
      dialogue: [D("Mum", "Hamad, where's your school bag?", "يا حمد، أين حقيبتك المدرسية؟"), D("Hamad", "I don't know. Is it under the bed?", "لا أعرف. هل هي تحت السرير؟"), D("Mum", "No, it isn't. There's only a ball under the bed.", "لا. لا يوجد تحت السرير إلا كرة."), D("Hamad", "Is it on the chair in the kitchen?", "هل هي على الكرسي في المطبخ؟"), D("Mum", "Oh yes, here it is — next to the fridge!", "آه نعم، ها هي — بجانب الثلاجة!"), D("Hamad", "Thanks, Mum!", "شكرًا يا أمي!")],
      grammar: {
        title: E("Prepositions of place", "حروف الجر الدالة على المكان"),
        explanation: E("Prepositions tell us where something is. They come before a noun: in the box, on the wall. Arabic في covers both in and at, and على covers on, so English is more exact.", "تدل حروف الجر على مكان الشيء وتأتي قبل الاسم: in the box و on the wall. كلمة «في» العربية تقابل in وأحيانًا at، و«على» تقابل on، لذلك الإنجليزية أدق في التمييز."),
        table: { headers: ["Preposition", "Meaning", "Example"], rows: [["in", "inside", "in the box"], ["on", "touching the surface", "on the wall"], ["under", "below", "under the table"], ["next to", "beside", "next to the door"], ["between", "in the middle of two", "between A and B"], ["behind", "at the back of", "behind the car"], ["in front of", "facing, before", "in front of the TV"]] },
        rules: [E("Pictures and clocks are on the wall (not in the wall).", "الصور والساعات on the wall وليست in the wall."), E("between A and B: always two things with and.", "between تأتي مع شيئين بينهما and."), E("Questions: Where is…? / Where are…?", "السؤال: Where is…؟ للمفرد و Where are…؟ للجمع.")],
        examples: [E("The picture is on the wall.", "الصورة على الحائط."), E("My car is in front of the house.", "سيارتي أمام البيت."), E("Where are my glasses? — They're next to the TV.", "أين نظارتي؟ — بجانب التلفاز.")],
        arabicNote: "انتبه لترجمة «في» آليًا: «في الحائط» = on the wall، و«في الصورة» = in the picture، و«في الحافلة» = on the bus. احفظ هذه العبارات كما هي.",
        mistakes: [M("The clock is in the wall.", "The clock is on the wall.", "الشيء المعلّق على سطح: on."), M("between the bank with the school", "between the bank and the school", "between تأتي مع and."), M("I am in the bus.", "I am on the bus.", "الحافلة والطائرة والقطار: on.")]
      },
      exercises: [
        mcq("The picture is ___ the wall.", ["on", "in", "under"], E("On a surface: on.", "على سطح: on.")),
        mcq("The cat is sleeping ___ the table. I can't see it well.", ["under", "on", "between"], E("Below: under.", "تحت: under.")),
        mcq("The pharmacy is ___ the bank and the café.", ["between", "next", "behind of"], E("between A and B.", "between تربط شيئين.")),
        mcq("Where ___ my shoes?", ["are", "is", "am"], E("shoes = plural → are.", "shoes جمع → are.")),
        gap("The milk is ___ the fridge.", ["in"], "الحليب في الثلاجة.", E("Inside: in.", "داخل: in.")),
        gap("Park your car in ___ of the house.", ["front"], "اركن سيارتك أمام البيت.", E("in front of = أمام.", "in front of تعني أمام.")),
        fix("The clock is in the wall.", "in", "The clock is on the wall.", E("Things hanging on a wall: on.", "الأشياء المعلقة على الحائط: on.")),
        order("The keys are next to the phone.", "المفاتيح بجانب الهاتف."),
        tr("الكتاب تحت الكرسي.", ["The book is under the chair."]),
        listen("The supermarket is behind the hospital.", "السوبرماركت خلف المستشفى.")
      ],
      speaking: ["Where is the bank? It's next to the post office.", "My phone is in my bag.", "The cat is under the table."],
      writing: { prompt: E("Describe your room: where are five things?", "صف غرفتك: أين توجد خمسة أشياء؟"), model: "My room is small. My bed is next to the window. There is a lamp on the table. My books are on the shelf. My shoes are under the bed. There is a picture on the wall.", checklist: [E("Five prepositions", "خمسة حروف جر"), E("is / are", "is و are")], minWords: 30 }
    }
  },
  {
    after: "a1-u4-l3",
    lesson: {
      id: "a1-x-prescont",
      title: { en: "What are you doing now?", ar: "ماذا تفعل الآن؟" },
      objectives: [E("Say what is happening now: I'm reading", "تقول ما يحدث الآن: I'm reading"), E("Ask “What are you doing?”", "تسأل: ماذا تفعل؟"), E("Spell -ing forms: making, sitting", "تكتب صيغ ‎-ing صحيحة")],
      vocab: [V("now", "الآن", "/naʊ/", "I'm busy now.", "أنا مشغول الآن."), V("right now", "في هذه اللحظة", "/raɪt naʊ/", "She's sleeping right now.", "إنها نائمة في هذه اللحظة."), V("cook", "يطبخ", "/kʊk/", "Dad is cooking dinner.", "أبي يطبخ العشاء."), V("watch", "يشاهد", "/wɒtʃ/", "We're watching a film.", "نشاهد فيلمًا."), V("wait", "ينتظر", "/weɪt/", "I'm waiting for the bus.", "أنتظر الحافلة."), V("rain", "تمطر", "/reɪn/", "It's raining.", "إنها تمطر."), V("run", "يركض", "/rʌn/", "The children are running.", "الأطفال يركضون."), V("write", "يكتب", "/raɪt/", "I'm writing an email.", "أكتب بريدًا إلكترونيًا.")],
      dialogue: [D("Maryam", "Hi Zainab! What are you doing?", "مرحبًا يا زينب! ماذا تفعلين؟"), D("Zainab", "I'm cooking. My cousins are coming for dinner.", "أطبخ. أبناء عمي قادمون للعشاء."), D("Maryam", "Nice! What are you making?", "جميل! ماذا تحضّرين؟"), D("Zainab", "I'm making rice and fish. What about you?", "أحضّر أرزًا وسمكًا. وأنتِ؟"), D("Maryam", "I'm sitting in a café. I'm waiting for my sister.", "أجلس في مقهى. أنتظر أختي."), D("Zainab", "Is it raining there?", "هل تمطر عندك؟"), D("Maryam", "No, it isn't. It's very sunny!", "لا. الجو مشمس جدًا!")],
      grammar: {
        title: E("Present continuous: am / is / are + -ing", "المضارع المستمر: am / is / are + ‎-ing"),
        explanation: E("Use the present continuous for actions happening now. Form: am / is / are + verb-ing. Arabic uses the same present verb for “I cook” and “I'm cooking”, but English separates them.", "نستخدم المضارع المستمر لما يحدث الآن، وصيغته: am / is / are + الفعل مع ‎-ing. العربية تستخدم فعلًا واحدًا («أطبخ») للعادة وللحظة الحالية، أما الإنجليزية فتفرّق بينهما."),
        table: { headers: ["Subject", "be", "verb-ing", "Negative / Question"], rows: [["I", "am ('m)", "reading", "I'm not reading. / Am I…?"], ["He / She / It", "is ('s)", "working", "She isn't working. / Is she…?"], ["We / You / They", "are ('re)", "eating", "They aren't eating. / Are they…?"]] },
        rules: [E("Verbs ending in e: drop the e: make → making, write → writing.", "الفعل المنتهي بـ e تُحذف منه: make ← making."), E("Short verbs with consonant-vowel-consonant: double the last letter: sit → sitting, run → running.", "الفعل القصير (ساكن-متحرك-ساكن) يُضاعف آخره: sit ← sitting."), E("Don't forget am / is / are: I'm reading (not I reading).", "لا تحذف am / is / are: I'm reading وليس I reading.")],
        examples: [E("Look! It's raining.", "انظر! إنها تمطر."), E("Shh! The baby is sleeping.", "صه! الطفل نائم."), E("What are you doing? — I'm writing an email.", "ماذا تفعل؟ — أكتب بريدًا.")],
        arabicNote: "الخطأ الأشهر: حذف فعل الكينونة «I watching TV» لأن العربية لا تحتاجه. القاعدة الذهبية: ‎-ing وحدها لا تكفي، لا بد من am أو is أو are قبلها.",
        mistakes: [M("I watching TV.", "I'm watching TV.", "‎-ing تحتاج am / is / are."), M("She is writeing.", "She is writing.", "احذف e قبل ‎-ing."), M("They are siting.", "They are sitting.", "ضاعف t في sit.")]
      },
      exercises: [
        mcq("Look! The children ___ in the garden.", ["are playing", "playing", "is playing"], E("children = they → are + -ing.", "children جمع → are + ‎-ing.")),
        mcq("Shh! I ___ to the radio.", ["'m listening", "listening", "listen"], E("Now → am + -ing.", "الآن → am + ‎-ing.")),
        mcq("What ___ you doing?", ["are", "is", "do"], E("you → are.", "you → are.")),
        mcq("Which spelling is correct?", ["swimming", "swiming", "swimmming"], E("swim → swimming (double m).", "swim ← swimming بمضاعفة m."), "writing"),
        gap("Mum ___ cooking dinner now.", ["is", "'s"], "أمي تطبخ العشاء الآن.", E("Mum = she → is.", "Mum = she → is.")),
        gap("It's ___ (rain). Take an umbrella.", ["raining"], "إنها تمطر. خذ مظلة.", E("rain + ing.", "rain + ing.")),
        fix("I waiting for the bus.", "waiting", "I'm waiting for the bus.", E("Add am: I'm waiting.", "أضف am: I'm waiting.")),
        order("Are you watching the match?", "هل تشاهد المباراة؟"),
        tr("هي تكتب رسالة الآن.", ["She is writing a letter now.", "She's writing a letter now.", "She is writing a message now.", "She's writing a message now."]),
        listen("We're sitting in the café and waiting for Ali.", "نجلس في المقهى وننتظر عليًا.")
      ],
      speaking: ["What are you doing?", "I'm learning English right now.", "It isn't raining. It's sunny."],
      writing: { prompt: E("Look around you. Write what five people or things are doing now.", "انظر حولك. اكتب ماذا يفعل خمسة أشخاص أو أشياء الآن."), model: "I'm sitting at home. My mother is cooking lunch. My little brother is watching cartoons. My father is reading the news on his phone. It isn't raining, but it's very windy.", checklist: [E("am / is / are + -ing", "am / is / are + ‎-ing"), E("Correct spelling of -ing", "تهجئة ‎-ing")], minWords: 30 }
    }
  },
  {
    after: "a1-u5-l1",
    lesson: {
      id: "a1-x-someany",
      title: { en: "Is there any milk? Some and any", ar: "هل يوجد حليب؟ some و any" },
      objectives: [E("Use some in positive sentences and any in questions and negatives", "تستخدم some في الإثبات و any في السؤال والنفي"), E("Make a shopping list", "تكتب قائمة تسوق")],
      vocab: [V("milk", "حليب", "/mɪlk/", "Is there any milk?", "هل يوجد حليب؟"), V("bread", "خبز", "/bred/", "We need some bread.", "نحتاج خبزًا."), V("eggs", "بيض", "/eɡz/", "There aren't any eggs.", "لا يوجد بيض."), V("rice", "أرز", "/raɪs/", "There's some rice in the cupboard.", "يوجد أرز في الخزانة."), V("cheese", "جبن", "/tʃiːz/", "I'd like some cheese.", "أريد بعض الجبن."), V("vegetables", "خضروات", "/ˈvedʒtəblz/", "Buy some vegetables.", "اشترِ بعض الخضروات."), V("fridge", "ثلاجة", "/frɪdʒ/", "Look in the fridge.", "انظر في الثلاجة."), V("list", "قائمة", "/lɪst/", "Write a shopping list.", "اكتب قائمة تسوق.")],
      dialogue: [D("Ali", "Let's make breakfast. Is there any bread?", "لنحضّر الفطور. هل يوجد خبز؟"), D("Huda", "Yes, there's some bread on the table.", "نعم، يوجد خبز على الطاولة."), D("Ali", "And are there any eggs?", "وهل يوجد بيض؟"), D("Huda", "No, there aren't any eggs. And there isn't any milk.", "لا، لا يوجد بيض. ولا يوجد حليب."), D("Ali", "OK. I'm going to the shop. Do we need anything else?", "حسنًا. سأذهب إلى المحل. هل نحتاج شيئًا آخر؟"), D("Huda", "Yes, please get some cheese and some tomatoes.", "نعم، أحضر بعض الجبن والطماطم من فضلك.")],
      grammar: {
        title: E("some and any", "some و any"),
        explanation: E("Use some in positive sentences and any in negatives and questions. Both go with plural nouns (eggs) and uncountable nouns (milk). Offers and requests use some: Would you like some tea?", "نستخدم some في الجمل المثبتة و any في النفي والسؤال، ومعهما الأسماء الجمع (eggs) أو غير المعدودة (milk). في العرض والطلب المهذب نستخدم some: Would you like some tea?"),
        table: { headers: ["", "Plural", "Uncountable"], rows: [["+", "There are some eggs.", "There is some milk."], ["−", "There aren't any eggs.", "There isn't any milk."], ["?", "Are there any eggs?", "Is there any milk?"]] },
        rules: [E("Uncountable nouns have no plural: milk, rice, bread, water, money.", "الأسماء غير المعدودة لا تُجمع: milk و rice و bread."), E("Offer / request: Would you like some coffee? Can I have some water?", "العرض والطلب: Would you like some…؟ و Can I have some…؟"), E("There is + uncountable / singular; There are + plural.", "There is مع المفرد وغير المعدود، و There are مع الجمع.")],
        examples: [E("There's some rice, but there aren't any vegetables.", "يوجد أرز، لكن لا توجد خضروات."), E("Is there any sugar in my tea?", "هل في شايي سكر؟"), E("Would you like some dates?", "هل تريد بعض التمر؟")],
        arabicNote: "العربية لا تحتاج كلمة مقابلة لـ some في «يوجد حليب». في الإنجليزية الجملة There is milk صحيحة، لكن There is some milk أكثر طبيعية. وتذكّر: bread و rice و money غير معدودة، فلا تقل breads.",
        mistakes: [M("There aren't some eggs.", "There aren't any eggs.", "في النفي: any."), M("Is there some milk?", "Is there any milk?", "في السؤال العادي: any."), M("I want some breads.", "I want some bread.", "bread غير معدود.")]
      },
      exercises: [
        mcq("There isn't ___ milk in the fridge.", ["any", "some", "a"], E("Negative → any.", "النفي → any.")),
        mcq("We have ___ eggs. Let's make an omelette.", ["some", "any", "a"], E("Positive → some.", "الإثبات → some.")),
        mcq("Are there ___ tomatoes?", ["any", "some", "a"], E("Question → any.", "السؤال → any.")),
        mcq("Would you like ___ coffee?", ["some", "any", "a"], E("Offers use some.", "العرض المهذب: some.")),
        gap("There ___ some rice in the cupboard.", ["is", "'s"], "يوجد أرز في الخزانة.", E("rice is uncountable → is.", "rice غير معدود → is.")),
        gap("There aren't ___ apples.", ["any"], "لا يوجد تفاح.", E("Negative → any.", "النفي → any.")),
        fix("I need some breads for the sandwiches.", "breads", "I need some bread for the sandwiches.", E("bread has no plural.", "bread لا يُجمع.")),
        order("Is there any cheese in the fridge?", "هل يوجد جبن في الثلاجة؟"),
        tr("لا يوجد سكر.", ["There isn't any sugar.", "There is no sugar.", "There's no sugar."]),
        listen("Can I have some water, please?", "هل يمكنني الحصول على بعض الماء من فضلك؟")
      ],
      speaking: ["Is there any milk?", "There are some eggs, but there isn't any bread.", "Would you like some tea?"],
      writing: { prompt: E("Look in your kitchen. Write what there is and isn't, then write a shopping list.", "انظر في مطبخك. اكتب ما يوجد وما لا يوجد، ثم اكتب قائمة تسوق."), model: "There is some rice and there are some onions. There isn't any milk and there aren't any eggs. Shopping list: milk, eggs, some bread and some fruit.", checklist: [E("some in positive sentences", "some في الإثبات"), E("any in negatives", "any في النفي")], minWords: 25 }
    }
  },
  // ------------------------------------------------------------------ A2
  {
    after: "a2-u2-l1",
    lesson: {
      id: "a2-x-adverbs",
      title: { en: "Drive carefully! Adverbs of manner", ar: "قُد بحذر! ظروف الحال" },
      objectives: [E("Describe how people do things: slowly, well, fast", "تصف كيف يفعل الناس الأشياء"), E("Choose between adjective and adverb: good / well", "تختار بين الصفة والظرف: good و well")],
      vocab: [V("carefully", "بحذر", "/ˈkeəfəli/", "Drive carefully.", "قُد بحذر."), V("quickly", "بسرعة", "/ˈkwɪkli/", "She eats quickly.", "تأكل بسرعة."), V("slowly", "ببطء", "/ˈsləʊli/", "Please speak slowly.", "تكلّم ببطء من فضلك."), V("well", "جيدًا", "/wel/", "He speaks English well.", "يتكلم الإنجليزية جيدًا."), V("fast", "سريعًا", "/fɑːst/", "Don't drive so fast!", "لا تقد بهذه السرعة!"), V("hard", "بجدّ", "/hɑːd/", "They work hard.", "يعملون بجدّ."), V("quietly", "بهدوء", "/ˈkwaɪətli/", "Talk quietly in the library.", "تحدّث بهدوء في المكتبة."), V("badly", "بشكل سيئ", "/ˈbædli/", "I slept badly.", "نمت نومًا سيئًا.")],
      dialogue: [D("Instructor", "OK, Rashid. Start the car slowly.", "حسنًا يا راشد. شغّل السيارة ببطء."), D("Rashid", "Like this?", "هكذا؟"), D("Instructor", "Good. You're driving well. Now turn left carefully.", "جيد. أنت تقود جيدًا. الآن انعطف يسارًا بحذر."), D("Rashid", "Sorry, am I going too fast?", "عذرًا، هل أسير بسرعة كبيرة؟"), D("Instructor", "A little. Drive more slowly near the school.", "قليلًا. قُد ببطء أكثر قرب المدرسة."), D("Rashid", "I'm nervous. I always drive badly in tests!", "أنا متوتر. دائمًا أقود بشكل سيئ في الاختبارات!"), D("Instructor", "No, you're doing well. Just breathe calmly.", "لا، أنت تؤدي جيدًا. فقط تنفّس بهدوء.")],
      grammar: {
        title: E("Adverbs of manner: adjective + -ly", "ظروف الحال: الصفة + ‎-ly"),
        explanation: E("Adjectives describe nouns (a careful driver). Adverbs describe verbs: how someone does something (He drives carefully). Most adverbs are adjective + -ly. The adverb usually comes after the verb or after the object.", "الصفة تصف الاسم (a careful driver)، والظرف يصف الفعل: كيف يفعل الشخص الشيء (He drives carefully). أغلب الظروف = الصفة + ‎-ly، ويأتي الظرف عادة بعد الفعل أو بعد المفعول به."),
        table: { headers: ["Adjective", "Adverb", "Example"], rows: [["slow", "slowly", "Speak slowly."], ["careful", "carefully", "Drive carefully."], ["easy", "easily", "She won easily."], ["good", "well", "He sings well."], ["fast", "fast", "She runs fast."], ["hard", "hard", "They work hard."]] },
        rules: [E("y → ily: easy → easily, happy → happily.", "y تصبح ily: easy ← easily."), E("Irregular: good → well; fast, hard, late, early stay the same.", "شاذة: good ← well، و fast و hard و late لا تتغير."), E("Don't put the adverb between the verb and its object: He speaks English well (not He speaks well English).", "لا تضع الظرف بين الفعل ومفعوله: He speaks English well.")],
        examples: [E("She speaks English very well.", "تتكلم الإنجليزية جيدًا جدًا."), E("Please close the door quietly.", "أغلق الباب بهدوء من فضلك."), E("He works hard every day.", "يعمل بجدّ كل يوم.")],
        arabicNote: "العربية تستخدم الحال («بسرعة»، «بحذر») بعد الفعل مباشرة، فيقول المتعلم «He speaks well English». في الإنجليزية المفعول به يأتي أولًا: He speaks English well. وانتبه: «hardly» تعني «بالكاد» وليست ظرف hard.",
        mistakes: [M("He speaks good English very good.", "He speaks English very well.", "الفعل يوصف بظرف: well."), M("She drives careful.", "She drives carefully.", "نحتاج الظرف carefully."), M("I work hardly.", "I work hard.", "hardly تعني بالكاد.")]
      },
      exercises: [
        mcq("My grandfather walks very ___.", ["slowly", "slow", "slowlly"], E("Describes walks → adverb.", "يصف الفعل walks → ظرف.")),
        mcq("You speak English ___!", ["well", "good", "goodly"], E("good → well.", "good ← well.")),
        mcq("Which sentence is correct?", ["She plays the piano beautifully.", "She plays beautifully the piano.", "She beautifully plays piano the."], E("Verb + object + adverb.", "الفعل + المفعول + الظرف.")),
        mcq("He is a ___ driver. He never has accidents.", ["careful", "carefully", "care"], E("Describes driver (noun) → adjective.", "يصف الاسم driver → صفة.")),
        gap("Please speak ___ (quiet). The baby is sleeping.", ["quietly"], "تكلّم بهدوء من فضلك.", E("quiet + ly.", "quiet + ly.")),
        gap("She passed the test ___ (easy).", ["easily"], "نجحت في الاختبار بسهولة.", E("easy → easily.", "easy ← easily.")),
        fix("They work very hardly.", "hardly", "They work very hard.", E("hard is already an adverb; hardly = almost not.", "hard ظرف بذاته؛ hardly تعني بالكاد.")),
        order("He drives his car too fast.", "يقود سيارته بسرعة كبيرة."),
        tr("تتكلم الفرنسية جيدًا.", ["She speaks French well.", "She speaks French very well."]),
        listen("Read the questions carefully before you answer.", "اقرأ الأسئلة بعناية قبل أن تجيب.")
      ],
      speaking: ["Could you speak more slowly, please?", "She speaks English very well.", "Drive carefully!"],
      writing: { prompt: E("Describe how people in your family do things: cook, drive, speak, work.", "صف كيف يقوم أفراد عائلتك بالأشياء: الطبخ والقيادة والكلام والعمل."), model: "My mother cooks very well. My father drives carefully, but my brother drives too fast. My sister speaks quietly and works hard. I play football badly, but I swim well!", checklist: [E("Five adverbs", "خمسة ظروف"), E("Adverb after the object", "الظرف بعد المفعول")], minWords: 35 }
    }
  },
  {
    after: "a2-u2-l2",
    lesson: {
      id: "a2-x-whose",
      title: { en: "Whose is this? It's mine.", ar: "لمن هذا؟ إنه لي." },
      objectives: [E("Ask Whose…? to find the owner", "تسأل بـ Whose عن المالك"), E("Use mine, yours, his, hers, ours, theirs", "تستخدم ضمائر الملكية")],
      vocab: [V("whose", "لمن", "/huːz/", "Whose jacket is this?", "لمن هذه السترة؟"), V("mine", "لي", "/maɪn/", "It's mine.", "إنها لي."), V("yours", "لك / لكم", "/jɔːz/", "Is this yours?", "هل هذا لك؟"), V("hers", "لها", "/hɜːz/", "The red bag is hers.", "الحقيبة الحمراء لها."), V("ours", "لنا", "/ˈaʊəz/", "The white car is ours.", "السيارة البيضاء لنا."), V("theirs", "لهم", "/ðeəz/", "That house is theirs.", "ذلك البيت لهم."), V("lost", "مفقود / أضاع", "/lɒst/", "I lost my umbrella.", "أضعت مظلتي."), V("belong to", "يخصّ", "/bɪˈlɒŋ tə/", "This belongs to me.", "هذا يخصّني.")],
      dialogue: [D("Teacher", "Whose phone is this? It's ringing!", "لمن هذا الهاتف؟ إنه يرن!"), D("Badr", "It isn't mine. Mine is in my bag.", "ليس لي. هاتفي في حقيبتي."), D("Teacher", "Is it yours, Salma?", "هل هو لكِ يا سلمى؟"), D("Salma", "No, mine is black. I think it's Huda's.", "لا، هاتفي أسود. أظنه لهدى."), D("Huda", "Yes, it's mine! Sorry!", "نعم، إنه لي! آسفة!"), D("Teacher", "Please turn yours off, everyone.", "أغلقوا هواتفكم من فضلكم جميعًا.")],
      grammar: {
        title: E("Possessive pronouns and Whose?", "ضمائر الملكية و Whose"),
        explanation: E("Possessive adjectives come before a noun: my bag. Possessive pronouns replace the noun: The bag is mine. Ask about the owner with Whose…? — Whose bag is this? Answer with mine, yours or a name + 's.", "صفة الملكية تسبق الاسم: my bag. أما ضمير الملكية فيحل محل الاسم: The bag is mine. نسأل عن المالك بـ Whose: Whose bag is this؟ ونجيب بـ mine أو yours أو الاسم + ‎'s."),
        table: { headers: ["Adjective + noun", "Pronoun"], rows: [["my book", "mine"], ["your book", "yours"], ["his book", "his"], ["her book", "hers"], ["our book", "ours"], ["their book", "theirs"]] },
        rules: [E("No apostrophe in yours, hers, ours, theirs.", "لا فاصلة عليا في yours و hers و ours و theirs."), E("Don't use a noun after mine: It's mine (not It's mine book).", "لا يأتي اسم بعد mine."), E("Whose (owner) ≠ Who's (who is).", "Whose (لمن) غير Who's (من هو).")],
        examples: [E("Whose keys are these? — They're Ali's.", "لمن هذه المفاتيح؟ — لعلي."), E("Your room is bigger than mine.", "غرفتك أكبر من غرفتي."), E("Is this pen yours or hers?", "هل هذا القلم لك أم لها؟")],
        arabicNote: "العربية تستخدم «لي، لك، لها» مع اللام، فيقول المتعلم «It's for me» بمعنى «إنه لي». الأدق للملكية: It's mine. و«for me» تعني «من أجلي / هدية لي».",
        mistakes: [M("It's your's.", "It's yours.", "بلا فاصلة عليا."), M("This is mine book.", "This is my book.", "قبل الاسم: my."), M("Who's car is this?", "Whose car is this?", "Who's = who is.")]
      },
      exercises: [
        mcq("___ umbrella is this? — It's Fatma's.", ["Whose", "Who's", "Who"], E("Asking about the owner: Whose.", "السؤال عن المالك: Whose.")),
        mcq("That isn't my coat. ___ is blue.", ["Mine", "My", "Me"], E("Replaces my coat → Mine.", "يحل محل my coat → Mine.")),
        mcq("Is this bag ___?", ["yours", "your", "your's"], E("No noun after → yours.", "لا اسم بعده → yours.")),
        mcq("We love our new flat, but they don't like ___.", ["theirs", "their", "them"], E("their flat → theirs.", "their flat ← theirs.")),
        gap("This isn't Sara's phone. ___ is white.", ["Hers"], "هذا ليس هاتف سارة. هاتفها أبيض.", E("her phone → hers.", "her phone ← hers.")),
        gap("___ shoes are these?", ["Whose"], "لمن هذه الأحذية؟", E("Owner → Whose.", "المالك → Whose.")),
        fix("Those seats are our's.", "our's", "Those seats are ours.", E("No apostrophe in ours.", "لا فاصلة عليا في ours.")),
        order("Whose car is parked outside?", "لمن السيارة المتوقفة في الخارج؟"),
        tr("هذا الكتاب لي.", ["This book is mine.", "This is my book."]),
        listen("Excuse me, is this jacket yours?", "عذرًا، هل هذه السترة لك؟")
      ],
      speaking: ["Whose bag is this?", "It isn't mine. I think it's his.", "Is this seat yours?"],
      writing: { prompt: E("You found three things in the classroom. Write a short message asking whose they are.", "وجدت ثلاثة أشياء في الصف. اكتب رسالة قصيرة تسأل لمن هي."), model: "Hi everyone! I found a black umbrella, a blue pencil case and some keys in Room 5. The pencil case isn't mine. Whose are these things? If they're yours, please message me.", checklist: [E("Whose…?", "Whose"), E("mine / yours", "mine و yours")], minWords: 30 }
    }
  },
  {
    after: "a2-u3-l2",
    lesson: {
      id: "a2-x-articles",
      title: { en: "A, an, the — or nothing?", ar: "a أو an أو the — أم بلا أداة؟" },
      objectives: [E("Use a/an for new or general things, the for known things", "تستخدم a/an للجديد والعام، و the للمعروف"), E("Use no article for things in general: Life is short", "تحذف الأداة عند التعميم")],
      vocab: [V("life", "الحياة", "/laɪf/", "Life is short.", "الحياة قصيرة."), V("nature", "الطبيعة", "/ˈneɪtʃə/", "I love nature.", "أحب الطبيعة."), V("the sun", "الشمس", "/ðə sʌn/", "The sun is hot today.", "الشمس حارة اليوم."), V("the sea", "البحر", "/ðə siː/", "We swim in the sea.", "نسبح في البحر."), V("breakfast", "الفطور", "/ˈbrekfəst/", "I have breakfast at seven.", "أتناول الفطور في السابعة."), V("hospital", "مستشفى", "/ˈhɒspɪtl/", "She works in a hospital.", "تعمل في مستشفى."), V("by bus", "بالحافلة", "/baɪ bʌs/", "I go to work by bus.", "أذهب إلى العمل بالحافلة."), V("honest", "صادق", "/ˈɒnɪst/", "He's an honest man.", "إنه رجل صادق.")],
      dialogue: [D("Khalid", "I saw a great film last night.", "شاهدت فيلمًا رائعًا البارحة."), D("Aisha", "What was the film about?", "عمّ كان الفيلم؟"), D("Khalid", "It was about a doctor in a small village.", "كان عن طبيب في قرية صغيرة."), D("Aisha", "Was the doctor young?", "هل كان الطبيب شابًا؟"), D("Khalid", "Yes. He worked at the hospital in the village. Doctors there have a hard life.", "نعم. كان يعمل في مستشفى القرية. حياة الأطباء هناك صعبة."), D("Aisha", "Sounds interesting. I love films about real life.", "يبدو مشوقًا. أحب الأفلام عن الحياة الواقعية.")],
      grammar: {
        title: E("Articles: a / an / the / no article", "أدوات التعريف والتنكير"),
        explanation: E("a / an = one of many, mentioned for the first time, or a job. the = a specific thing both people know, mentioned before, or the only one (the sun). No article = things in general, plural or uncountable: Doctors work hard. Money isn't everything.", "a / an = واحد من كثير، أو ذُكر لأول مرة، أو للمهنة. the = شيء محدد يعرفه المتكلم والسامع، أو سبق ذكره، أو لا يوجد غيره (the sun). وبلا أداة = الحديث العام عن الجمع أو غير المعدود: Doctors work hard و Money isn't everything."),
        table: { headers: ["Use", "Example"], rows: [["first mention", "I saw a film."], ["second mention", "The film was great."], ["job", "She's an engineer."], ["only one", "the sun, the moon, the world"], ["general (plural)", "Cats are clever."], ["general (uncountable)", "Life is beautiful."], ["meals, by + transport", "have lunch, go by car"]] },
        rules: [E("an before a vowel sound: an hour, an honest man, but a university.", "an قبل صوت متحرك: an hour، لكن a university."), E("General statements: no the: Education is important (not The education is important).", "التعميم بلا the: Education is important."), E("Fixed phrases without the: at home, at work, go to bed, by bus.", "عبارات ثابتة بلا أداة: at home و go to bed و by bus.")],
        examples: [E("I have a cat. The cat is called Lulu.", "عندي قطة. اسم القطة لولو."), E("Water is important for life.", "الماء مهم للحياة."), E("Can you close the window, please?", "هل يمكنك إغلاق النافذة؟")],
        arabicNote: "هذا من أصعب الدروس على العرب: «الـ» العربية تُستخدم للتعميم («الحياة جميلة»)، أما الإنجليزية فتحذف the عند التعميم: Life is beautiful. والعربية لا تحتاج أداة للمهنة («هو طبيب»)، والإنجليزية تحتاج a: He's a doctor.",
        mistakes: [M("The life is short.", "Life is short.", "التعميم بلا the."), M("She is engineer.", "She is an engineer.", "المهنة تحتاج a/an."), M("I go to the school by the bus.", "I go to school by bus.", "عبارات ثابتة بلا أداة.")]
      },
      exercises: [
        mcq("My brother is ___ engineer.", ["an", "a", "the"], E("Job + vowel sound → an.", "مهنة + صوت متحرك → an.")),
        mcq("___ is very important for children.", ["Education", "The education", "An education"], E("General idea → no article.", "فكرة عامة → بلا أداة.")),
        mcq("I bought a shirt and a jacket. ___ shirt was cheap.", ["The", "A", "—"], E("Second mention → the.", "ذُكر سابقًا → the.")),
        mcq("Look at ___ moon! It's beautiful tonight.", ["the", "a", "—"], E("Only one → the.", "لا يوجد غيره → the.")),
        mcq("We waited for ___ hour.", ["an", "a", "the"], E("hour starts with a vowel sound /aʊ/.", "hour تبدأ بصوت متحرك.")),
        gap("I usually go to work ___ car.", ["by"], "أذهب إلى العمل بالسيارة عادة.", E("by car, by bus: no article.", "by car بلا أداة.")),
        fix("The money can't buy happiness.", "The", "Money can't buy happiness.", E("General → no the.", "تعميم → بلا the.")),
        fix("He works in a hospital and he is doctor.", "doctor", "He works in a hospital and he is a doctor.", E("Job needs a.", "المهنة تحتاج a.")),
        tr("الحياة جميلة.", ["Life is beautiful."]),
        listen("She's an honest woman, and the people in her village love her.", "إنها امرأة صادقة، وأهل قريتها يحبونها.")
      ],
      speaking: ["Life is beautiful.", "My father is an engineer.", "I saw a film. The film was great."],
      writing: { prompt: E("Write about a person you admire: their job, their life and one story about them.", "اكتب عن شخص تعجب به: مهنته، وحياته، وقصة عنه."), model: "My aunt is a nurse. She works in a big hospital in Muscat. Nurses work very hard, and life in a hospital is not easy. Last year she helped an old man at night. The man was very ill, but now he is fine.", checklist: [E("a / an for jobs", "a/an للمهنة"), E("No the for general ideas", "بلا the للتعميم")], minWords: 40 }
    }
  },
  {
    after: "a2-x-articles",
    lesson: {
      id: "a2-x-tooenough",
      title: { en: "Too big or not big enough?", ar: "كبير جدًا أم ليس كبيرًا بما يكفي؟" },
      objectives: [E("Say something is a problem with too + adjective", "تعبّر عن المشكلة بـ too + صفة"), E("Use (not) + adjective + enough and enough + noun", "تستخدم enough مع الصفة والاسم")],
      vocab: [V("too", "أكثر من اللازم", "/tuː/", "It's too hot.", "الجو حار جدًا."), V("enough", "كافٍ / بما يكفي", "/ɪˈnʌf/", "Is it big enough?", "هل هو كبير بما يكفي؟"), V("expensive", "غالٍ", "/ɪkˈspensɪv/", "It's too expensive.", "إنه غالٍ جدًا."), V("tight", "ضيّق", "/taɪt/", "These shoes are too tight.", "هذا الحذاء ضيّق جدًا."), V("loose", "واسع / فضفاض", "/luːs/", "The shirt is too loose.", "القميص واسع جدًا."), V("old enough", "كبير السن بما يكفي", "/əʊld ɪˈnʌf/", "He isn't old enough to drive.", "ليس كبيرًا بما يكفي ليقود."), V("size", "مقاس", "/saɪz/", "Do you have a bigger size?", "هل لديكم مقاس أكبر؟"), V("afford", "يقدر على ثمن", "/əˈfɔːd/", "I can't afford it.", "لا أستطيع تحمّل ثمنه.")],
      dialogue: [D("Assistant", "How are the shoes?", "كيف الحذاء؟"), D("Majid", "They're too small. Do you have a bigger size?", "صغير جدًا. هل لديكم مقاس أكبر؟"), D("Assistant", "Here's a forty-three.", "هذا مقاس ثلاثة وأربعين."), D("Majid", "These are big enough. How much are they?", "هذا كبير بما يكفي. بكم هو؟"), D("Assistant", "Sixty rials.", "ستون ريالًا."), D("Majid", "Hmm, that's too expensive for me. I don't have enough money.", "همم، هذا غالٍ جدًا عليّ. ليس معي مال كافٍ."), D("Assistant", "These ones are on sale — thirty-five rials.", "هذا الزوج عليه تخفيض — خمسة وثلاثون ريالًا.")],
      grammar: {
        title: E("too and enough", "too و enough"),
        explanation: E("too + adjective = more than we want, a problem: The tea is too hot to drink. adjective + enough = as much as we need: He's tall enough. enough + noun: We have enough chairs. Notice the different positions.", "too + صفة = أكثر من اللازم، أي مشكلة: The tea is too hot. والصفة + enough = بالقدر المطلوب: He's tall enough. و enough + اسم: We have enough chairs. لاحظ اختلاف موقع enough مع الصفة والاسم."),
        table: { headers: ["Pattern", "Example"], rows: [["too + adjective", "It's too cold."], ["too + adj + to + verb", "It's too cold to swim."], ["adjective + enough", "It isn't warm enough."], ["enough + noun", "We don't have enough time."], ["too much + uncountable", "too much sugar"], ["too many + plural", "too many cars"]] },
        rules: [E("enough goes AFTER adjectives but BEFORE nouns.", "enough بعد الصفة وقبل الاسم."), E("too is negative; very is neutral: It's very hot (fine) / too hot (a problem).", "too سلبية، و very محايدة."), E("too much / too many before nouns: too much noise, too many people.", "قبل الأسماء: too much و too many.")],
        examples: [E("This bag is too heavy to carry.", "هذه الحقيبة أثقل من أن تُحمل."), E("Are you old enough to vote?", "هل عمرك كافٍ للتصويت؟"), E("There are too many people here.", "يوجد عدد كبير جدًا من الناس هنا.")],
        arabicNote: "يقول كثير من العرب «It's too beautiful!» بمعنى «جميل جدًا»، لكن too تعني «أكثر مما ينبغي» وتدل على مشكلة. للمدح استخدم very أو really: It's really beautiful.",
        mistakes: [M("He isn't enough old.", "He isn't old enough.", "enough بعد الصفة."), M("We don't have money enough.", "We don't have enough money.", "enough قبل الاسم."), M("Your house is too beautiful!", "Your house is very beautiful!", "too تدل على مشكلة.")]
      },
      exercises: [
        mcq("I can't drink this coffee. It's ___.", ["too hot", "hot enough", "enough hot"], E("A problem → too.", "مشكلة → too.")),
        mcq("She's only fifteen. She isn't ___ to drive.", ["old enough", "enough old", "too old"], E("adjective + enough.", "الصفة + enough.")),
        mcq("We can't start. We don't have ___.", ["enough players", "players enough", "too players"], E("enough + noun.", "enough + الاسم.")),
        mcq("There's ___ traffic in the city centre.", ["too much", "too many", "enough too"], E("traffic is uncountable → too much.", "traffic غير معدود → too much.")),
        mcq("Your new dress is ___ lovely!", ["really", "too", "enough"], E("Praise → really / very.", "المدح → really أو very.")),
        gap("These jeans are too ___. I need a bigger size.", ["tight", "small"], "هذا الجينز ضيق جدًا.", E("too + problem adjective.", "too + صفة المشكلة.")),
        fix("This room isn't enough big for six people.", "enough", "This room isn't big enough for six people.", E("enough after the adjective.", "enough بعد الصفة.")),
        order("It's too late to call him now.", "الوقت متأخر جدًا للاتصال به الآن."),
        tr("ليس لدي وقت كافٍ.", ["I don't have enough time.", "I haven't got enough time."]),
        listen("The questions were too difficult, and we didn't have enough time.", "كانت الأسئلة صعبة جدًا، ولم يكن لدينا وقت كافٍ.")
      ],
      speaking: ["It's too expensive for me.", "Is this room big enough?", "There are too many cars in the city."],
      writing: { prompt: E("Write a short complaint about a hotel room or a restaurant using too and enough.", "اكتب شكوى قصيرة عن غرفة فندق أو مطعم مستخدمًا too و enough."), model: "Our hotel room was too small for three people, and the bed wasn't comfortable enough. The air conditioner was too noisy, so we didn't get enough sleep. Also, there weren't enough towels.", checklist: [E("too + adjective", "too + صفة"), E("adjective + enough / enough + noun", "صفة + enough و enough + اسم")], minWords: 35 }
    }
  },
  // ------------------------------------------------------------------ B1
  {
    after: "b1-u1-l2",
    lesson: {
      id: "b1-x-tags",
      title: { en: "It's lovely, isn't it? Question tags", ar: "جميل، أليس كذلك؟ أسئلة الذيل" },
      objectives: [E("Form question tags with all tenses", "تكوّن أسئلة الذيل مع كل الأزمنة"), E("Use rising and falling intonation to check or agree", "تستخدم التنغيم الصاعد والهابط")],
      vocab: [V("question tag", "سؤال الذيل", "/ˈkwestʃən tæɡ/", "isn't it? is a question tag.", "isn't it? سؤال ذيل."), V("check", "يتأكد", "/tʃek/", "I just want to check.", "أريد التأكد فقط."), V("agree", "يوافق", "/əˈɡriː/", "You agree, don't you?", "توافق، أليس كذلك؟"), V("lovely", "جميل / لطيف", "/ˈlʌvli/", "It's a lovely day, isn't it?", "يوم جميل، أليس كذلك؟"), V("forget", "ينسى", "/fəˈɡet/", "You didn't forget, did you?", "لم تنسَ، صحيح؟"), V("remind", "يذكّر", "/rɪˈmaɪnd/", "Remind me, will you?", "ذكّرني، هلّا فعلت؟"), V("sure", "متأكد", "/ʃʊə/", "Are you sure?", "هل أنت متأكد؟"), V("intonation", "التنغيم", "/ˌɪntəˈneɪʃn/", "Intonation changes the meaning.", "التنغيم يغيّر المعنى.")],
      dialogue: [D("Lina", "It's a lovely evening, isn't it?", "مساء جميل، أليس كذلك؟"), D("Tariq", "Beautiful. You're from Salalah, aren't you?", "رائع. أنتِ من صلالة، صحيح؟"), D("Lina", "That's right. You haven't been there, have you?", "صحيح. أنت لم تزرها، أليس كذلك؟"), D("Tariq", "No, but I'd love to. The khareef season starts in June, doesn't it?", "لا، لكن أتمنى ذلك. موسم الخريف يبدأ في يونيو، أليس كذلك؟"), D("Lina", "Yes. You should come in August. You won't regret it!", "نعم. تعال في أغسطس. لن تندم!"), D("Tariq", "I'll book a ticket, then. You'll show me around, won't you?", "سأحجز تذكرة إذن. ستأخذينني في جولة، أليس كذلك؟")],
      grammar: {
        title: E("Question tags", "أسئلة الذيل"),
        explanation: E("A question tag is a short question at the end of a sentence. Use the same auxiliary verb as the sentence (or do / does / did if there is none). Positive sentence → negative tag; negative sentence → positive tag. Arabic uses one fixed phrase (أليس كذلك؟ / صح؟), but English changes the tag every time.", "سؤال الذيل سؤال قصير في نهاية الجملة. نستخدم الفعل المساعد نفسه الموجود في الجملة (أو do / does / did إن لم يوجد). الجملة المثبتة يتبعها ذيل منفي، والمنفية يتبعها ذيل مثبت. العربية تستخدم عبارة ثابتة («أليس كذلك؟»)، أما الإنجليزية فتغيّر الذيل بحسب الجملة."),
        table: { headers: ["Sentence", "Tag"], rows: [["You're tired,", "aren't you?"], ["She works here,", "doesn't she?"], ["They went home,", "didn't they?"], ["He has finished,", "hasn't he?"], ["You can swim,", "can't you?"], ["It isn't late,", "is it?"], ["I'm right,", "aren't I?"]] },
        rules: [E("I am → aren't I? (not amn't I).", "I am ← aren't I."), E("Let's… → shall we?", "Let's ← shall we."), E("Falling intonation = you expect agreement; rising = a real question.", "التنغيم الهابط = تتوقع الموافقة، والصاعد = سؤال حقيقي.")],
        examples: [E("You speak Arabic, don't you?", "تتكلم العربية، أليس كذلك؟"), E("She didn't call, did she?", "لم تتصل، صحيح؟"), E("Let's go, shall we?", "لنذهب، ما رأيك؟")],
        arabicNote: "الخطأ الشائع ترجمة «أليس كذلك؟» حرفيًا: «You are a doctor, isn't it?». الذيل يتغير بحسب الفاعل والفعل: You are a doctor, aren't you?",
        mistakes: [M("You are a teacher, isn't it?", "You are a teacher, aren't you?", "الذيل يطابق الفاعل والفعل."), M("She likes tea, isn't she?", "She likes tea, doesn't she?", "المضارع البسيط → does."), M("I'm late, amn't I?", "I'm late, aren't I?", "الصيغة المعتمدة aren't I.")]
      },
      exercises: [
        mcq("You live near the mall, ___?", ["don't you", "isn't it", "aren't you"], E("Present simple → do.", "المضارع البسيط → do.")),
        mcq("She hasn't seen the film, ___?", ["has she", "hasn't she", "is she"], E("Negative → positive tag; has.", "منفية → ذيل مثبت بـ has.")),
        mcq("They went to Dubai last week, ___?", ["didn't they", "weren't they", "don't they"], E("Past simple → did.", "الماضي البسيط → did.")),
        mcq("I'm right, ___?", ["aren't I", "amn't I", "isn't it"], E("Special form: aren't I.", "صيغة خاصة: aren't I.")),
        mcq("Let's start the meeting, ___?", ["shall we", "don't we", "let we"], E("Let's → shall we.", "Let's ← shall we.")),
        gap("You can drive, ___ you?", ["can't"], "تستطيع القيادة، أليس كذلك؟", E("can → can't.", "can ← can't.")),
        gap("It won't rain tomorrow, ___ it?", ["will"], "لن تمطر غدًا، صحيح؟", E("won't → will.", "won't ← will.")),
        fix("You are from Egypt, isn't it?", "isn't it?", "You are from Egypt, aren't you?", E("Tag matches subject and verb: aren't you.", "الذيل يطابق الفاعل والفعل.")),
        order("He doesn't eat meat, does he?", "لا يأكل اللحم، أليس كذلك؟"),
        listen("We've met before, haven't we?", "التقينا من قبل، أليس كذلك؟")
      ],
      speaking: ["It's really hot today, isn't it?", "You haven't been to Salalah, have you?", "Let's take a break, shall we?"],
      writing: { prompt: E("Write a short conversation (6–8 lines) between two people meeting at a wedding. Use at least five different question tags.", "اكتب حوارًا قصيرًا بين شخصين يلتقيان في حفل زفاف، واستخدم خمسة أسئلة ذيل مختلفة على الأقل."), model: "A: You're Huda's cousin, aren't you?\nB: Yes! And you work with her, don't you?\nA: That's right. The food is amazing, isn't it?\nB: Delicious. You didn't come by car, did you?\nA: No, I took a taxi. We should get some dessert, shouldn't we?\nB: Let's go, shall we?", checklist: [E("Five tags", "خمسة أسئلة ذيل"), E("Different auxiliaries", "أفعال مساعدة مختلفة")], minWords: 40 }
    }
  },
  {
    after: "b1-u3-l1",
    lesson: {
      id: "b1-x-might",
      title: { en: "It might rain: may, might, could", ar: "ربما تمطر: may و might و could" },
      objectives: [E("Talk about possibility in the present and future", "تتحدث عن الاحتمال في الحاضر والمستقبل"), E("Choose between will, may/might and won't", "تختار بين will و may/might و won't")],
      vocab: [V("possible", "ممكن", "/ˈpɒsəbl/", "It's possible.", "إنه ممكن."), V("probably", "على الأرجح", "/ˈprɒbəbli/", "I'll probably be late.", "سأتأخر على الأرجح."), V("perhaps", "ربما", "/pəˈhæps/", "Perhaps she's busy.", "ربما هي مشغولة."), V("forecast", "توقعات الطقس", "/ˈfɔːkɑːst/", "The forecast says rain.", "التوقعات تشير إلى مطر."), V("traffic jam", "ازدحام مروري", "/ˈtræfɪk dʒæm/", "We might get stuck in a traffic jam.", "قد نعلق في ازدحام."), V("decide", "يقرر", "/dɪˈsaɪd/", "I haven't decided yet.", "لم أقرر بعد."), V("cancel", "يلغي", "/ˈkænsl/", "They may cancel the match.", "قد يلغون المباراة."), V("certain", "متيقّن", "/ˈsɜːtn/", "I'm not certain.", "لست متيقنًا.")],
      dialogue: [D("Fahad", "Are you coming to the beach on Saturday?", "هل ستأتي إلى الشاطئ يوم السبت؟"), D("Reem", "I might. It depends on the weather.", "ربما. يعتمد على الطقس."), D("Fahad", "The forecast says it may be windy.", "التوقعات تقول إنه قد يكون عاصفًا."), D("Reem", "Then the sea could be dangerous. We might not swim.", "إذن قد يكون البحر خطرًا. ربما لن نسبح."), D("Fahad", "We could have a barbecue instead.", "يمكننا أن نشوي بدلًا من ذلك."), D("Reem", "Good idea. I'll probably bring my cousins too.", "فكرة جيدة. على الأرجح سأحضر أبناء عمي أيضًا.")],
      grammar: {
        title: E("Modals of possibility: may, might, could", "أفعال الاحتمال: may و might و could"),
        explanation: E("Use may, might or could + base verb when something is possible but not certain (about 50%). Negative: may not / might not (not could not, which means impossible). For stronger certainty use will probably / probably won't.", "نستخدم may أو might أو could + المصدر حين يكون الشيء ممكنًا غير مؤكد (نحو ٥٠٪). النفي: may not أو might not، أما could not فتعني «مستحيل». وللاحتمال الأقوى: will probably أو probably won't."),
        table: { headers: ["Certainty", "Example"], rows: [["100%", "It will rain."], ["~80%", "It will probably rain."], ["~50%", "It may / might / could rain."], ["~50% (neg.)", "It may not / might not rain."], ["~20%", "It probably won't rain."], ["0%", "It won't rain. / It can't be true."]] },
        rules: [E("Modal + base verb: He might come (not might comes / might to come).", "الفعل الناقص + المصدر: He might come."), E("Questions: Do you think…? is more natural than Might you…?", "في السؤال: Do you think…؟ أطبع من Might you…؟"), E("could also makes suggestions: We could go tomorrow.", "could للاقتراح أيضًا: We could go tomorrow.")],
        examples: [E("She might be at the gym.", "ربما هي في النادي."), E("They may not come — they're very busy.", "ربما لا يأتون؛ هم مشغولون جدًا."), E("Take a jacket. It could get cold.", "خذ سترة. قد يبرد الجو.")],
        arabicNote: "«ربما» العربية تأتي في أول الجملة، فيقول المتعلم «Maybe he will come» دائمًا. هي صحيحة لكنها رتيبة؛ وفي الكتابة الأكاديمية والمهنية يُفضّل He may come أو He might come. ولا تضع to بعد might.",
        mistakes: [M("He might comes later.", "He might come later.", "المصدر بعد might."), M("It may to rain.", "It may rain.", "لا to بعد may."), M("She couldn't be at home — maybe.", "She might not be at home.", "could not تعني الاستحالة.")]
      },
      exercises: [
        mcq("Take an umbrella. It ___ rain later.", ["might", "might to", "mights"], E("might + base verb.", "might + المصدر.")),
        mcq("I'm not sure, but he ___ be at work.", ["may", "must", "will"], E("Not sure → may.", "غير متأكد → may.")),
        mcq("They ___ come to the party — they're travelling that day.", ["probably won't", "won't probably", "might to not"], E("probably before won't.", "probably قبل won't.")),
        mcq("We ___ go to the museum if it rains. What do you think?", ["could", "must", "can't"], E("Suggestion → could.", "اقتراح → could.")),
        gap("She ___ not answer the phone. She's in a meeting.", ["might", "may"], "ربما لا ترد على الهاتف.", E("might not / may not.", "might not أو may not.")),
        gap("The flight may ___ late because of the storm.", ["be"], "قد تتأخر الرحلة بسبب العاصفة.", E("may + be.", "may + be.")),
        fix("He might to visit us next week.", "to", "He might visit us next week.", E("No to after might.", "لا to بعد might.")),
        order("I might not finish the report today.", "ربما لا أنهي التقرير اليوم."),
        tr("ربما يلغون الرحلة.", ["They might cancel the trip.", "They may cancel the trip.", "They could cancel the trip."]),
        listen("The road could be closed, so we may need to take a different route.", "قد يكون الطريق مغلقًا، فربما نحتاج إلى طريق آخر.")
      ],
      speaking: ["I might go to Salalah this summer.", "It may not rain tomorrow.", "We could meet at the café instead."],
      writing: { prompt: E("Write about your plans for next year. Which things are certain, probable and only possible?", "اكتب عن خططك للعام القادم: ما المؤكد، وما المرجّح، وما الممكن فقط؟"), model: "Next year I will finish my diploma. I'll probably look for a job in Muscat, but I might also apply for a master's degree. I may travel to Malaysia with my friends, although it could be too expensive. I probably won't buy a car yet.", checklist: [E("will / probably", "will و probably"), E("may / might / could + base verb", "may / might / could + المصدر")], minWords: 60 }
    }
  },
  {
    after: "b1-u5-l2",
    lesson: {
      id: "b1-x-nondef",
      title: { en: "Muscat, which is the capital…: extra information", ar: "مسقط، وهي العاصمة…: الجمل الموصولة غير المحددة" },
      objectives: [E("Add extra information with who, which, whose and commas", "تضيف معلومات إضافية بـ who و which و whose مع الفواصل"), E("Tell defining from non-defining relative clauses", "تفرّق بين الجملة الموصولة المحددة وغير المحددة")],
      vocab: [V("capital", "عاصمة", "/ˈkæpɪtl/", "Muscat is the capital of Oman.", "مسقط عاصمة عُمان."), V("founded", "تأسس", "/ˈfaʊndɪd/", "The university, which was founded in 1986, is famous.", "الجامعة، التي تأسست عام ١٩٨٦، مشهورة."), V("famous for", "مشهور بـ", "/ˈfeɪməs fə/", "Nizwa is famous for its fort.", "نزوى مشهورة بقلعتها."), V("inventor", "مخترع", "/ɪnˈventə/", "The inventor, whose name I forget, was Arab.", "المخترع، الذي أنسى اسمه، كان عربيًا."), V("located", "يقع", "/ləʊˈkeɪtɪd/", "The hotel is located near the sea.", "يقع الفندق قرب البحر."), V("population", "عدد السكان", "/ˌpɒpjuˈleɪʃn/", "The city has a population of two million.", "يبلغ عدد سكان المدينة مليونين."), V("which", "الذي / التي (لغير العاقل)", "/wɪtʃ/", "My car, which is old, still works.", "سيارتي، وهي قديمة، ما زالت تعمل."), V("whose", "الذي ... له", "/huːz/", "My friend, whose father is a pilot, travels a lot.", "صديقي، الذي أبوه طيار، يسافر كثيرًا.")],
      dialogue: [D("Guide", "This is Nizwa Fort, which was built in the 1650s.", "هذه قلعة نزوى التي بُنيت في خمسينيات القرن السابع عشر."), D("Tourist", "It's amazing. Who built it?", "إنها مذهلة. من بناها؟"), D("Guide", "Imam Sultan bin Saif, who ruled Oman at that time.", "الإمام سلطان بن سيف، الذي حكم عُمان آنذاك."), D("Tourist", "And the round tower, which looks very tall, is it open?", "والبرج الدائري، الذي يبدو عاليًا جدًا، هل هو مفتوح؟"), D("Guide", "Yes. My colleague Salim, whose family has lived here for centuries, gives tours of it.", "نعم. زميلي سالم، الذي تعيش عائلته هنا منذ قرون، يقدّم جولات فيه."), D("Tourist", "Wonderful. Let's go up!", "رائع. لنصعد!")],
      grammar: {
        title: E("Non-defining relative clauses", "الجمل الموصولة غير المحددة"),
        explanation: E("A non-defining clause adds extra information about a noun we already know. The sentence is complete without it, so it goes between commas. Use who (people), which (things), whose (possession), where (places). Never use that in these clauses.", "الجملة الموصولة غير المحددة تضيف معلومة إضافية عن اسم معروف، والجملة الأصلية مكتملة دونها، لذلك نضعها بين فاصلتين. نستخدم who للأشخاص و which للأشياء و whose للملكية و where للأماكن، ولا نستخدم that أبدًا هنا."),
        table: { headers: ["Defining (no commas)", "Non-defining (commas)"], rows: [["The man who lives next door is a pilot.", "My father, who is a pilot, travels a lot."], ["The book that I bought is great.", "This book, which I bought yesterday, is great."], ["identifies which one", "adds extra information"], ["that is possible", "that is NOT possible"]] },
        rules: [E("Commas before and after the clause (or before it and a full stop at the end).", "فاصلة قبل الجملة وبعدها."), E("Don't repeat the pronoun: My car, which I bought it… ✗", "لا تكرر الضمير: which I bought it خطأ."), E("which can refer to a whole idea: He passed, which surprised everyone.", "which قد تعود على فكرة كاملة: He passed, which surprised everyone.")],
        examples: [E("Oman, which is in the south-east of Arabia, has a long coast.", "عُمان، الواقعة في جنوب شرق الجزيرة، ذات ساحل طويل."), E("My sister, who lives in Sohar, is a nurse.", "أختي، التي تعيش في صحار، ممرضة."), E("Ibn Battuta, whose travels lasted 30 years, was born in Tangier.", "ابن بطوطة، الذي امتدت رحلاته ثلاثين عامًا، وُلد في طنجة.")],
        arabicNote: "العربية تعيد الضمير في صلة الموصول («الكتاب الذي قرأته»)، فيكتب المتعلم «The book, which I read it». في الإنجليزية الضمير الموصول يكفي: which I read. وأسماء الأعلام (Muscat, my mother) لا تأخذ إلا الجملة غير المحددة مع الفواصل.",
        mistakes: [M("My mother that is a doctor works at night.", "My mother, who is a doctor, works at night.", "غير محددة: فواصل و who لا that."), M("Muscat, which I visited it last year, is lovely.", "Muscat, which I visited last year, is lovely.", "لا تكرر الضمير."), M("My friend, who's car broke down, was late.", "My friend, whose car broke down, was late.", "الملكية: whose.")]
      },
      exercises: [
        mcq("My brother, ___ lives in London, is a doctor.", ["who", "that", "which"], E("Person + commas → who.", "شخص + فواصل → who.")),
        mcq("The Burj Khalifa, ___ is in Dubai, is the tallest building in the world.", ["which", "that", "who"], E("Thing + commas → which.", "شيء + فواصل → which.")),
        mcq("Mr Salim, ___ son is in my class, is a pilot.", ["whose", "who's", "which"], E("Possession → whose.", "الملكية → whose.")),
        mcq("Which sentence is correct?", ["My phone, which I bought last week, has stopped working.", "My phone which I bought last week, has stopped working.", "My phone, that I bought last week, has stopped working."], E("Two commas, which, no that.", "فاصلتان و which بلا that."), "writing"),
        gap("Salalah, ___ is famous for its khareef, is very green in summer.", ["which"], "صلالة، المشهورة بالخريف، خضراء جدًا صيفًا.", E("Place as subject of the clause → which.", "المكان فاعل في الصلة → which.")),
        gap("Dr Amal, ___ I met at the conference, works at the university.", ["who", "whom"], "د. أمل، التي قابلتها في المؤتمر، تعمل في الجامعة.", E("Person → who (formal: whom).", "شخص → who (رسميًا whom).")),
        fix("The Nile, that is the longest river in Africa, flows north.", "that", "The Nile, which is the longest river in Africa, flows north.", E("No that in non-defining clauses.", "لا that في غير المحددة.")),
        fix("My car, which I bought it in 2019, is still perfect.", "it", "My car, which I bought in 2019, is still perfect.", E("Don't repeat the pronoun.", "لا تكرر الضمير.")),
        order("My grandmother, who is ninety, still cooks every day.", "جدتي، التي تبلغ التسعين، ما زالت تطبخ كل يوم."),
        listen("Muscat, which has a population of about one and a half million, is the capital of Oman.", "مسقط، التي يبلغ عدد سكانها مليونًا ونصفًا تقريبًا، هي عاصمة عُمان.")
      ],
      speaking: ["My best friend, who lives in Sohar, is a teacher.", "Nizwa, which is famous for its fort, is very old.", "My uncle, whose son is a pilot, travels a lot."],
      writing: { prompt: E("Write a short guide to your city or town for visitors. Use at least four non-defining clauses.", "اكتب دليلًا قصيرًا لمدينتك للزوار، واستخدم أربع جمل موصولة غير محددة على الأقل."), model: "Sur, which is on the east coast of Oman, is famous for building dhows. The dhow factory, which is near the lagoon, is open to visitors. Ras al Jinz, where green turtles lay their eggs, is only forty minutes away. My uncle, who works as a guide there, says the best time to visit is in September.", checklist: [E("Commas around the clause", "فواصل حول الجملة"), E("who / which / whose / where", "who و which و whose و where"), E("No that, no repeated pronoun", "لا that ولا تكرار للضمير")], minWords: 70 }
    }
  },
  {
    after: "b1-u6-l1",
    lesson: {
      id: "b1-x-indirect",
      title: { en: "Could you tell me where…? Indirect questions", ar: "هل يمكنك أن تخبرني أين…؟ الأسئلة غير المباشرة" },
      objectives: [E("Ask polite indirect questions", "تسأل أسئلة غير مباشرة مهذبة"), E("Use normal word order after Could you tell me / Do you know", "تستخدم ترتيب الجملة الخبرية بعد Could you tell me")],
      vocab: [V("polite", "مهذب", "/pəˈlaɪt/", "Indirect questions are more polite.", "الأسئلة غير المباشرة أكثر تهذيبًا."), V("wonder", "يتساءل", "/ˈwʌndə/", "I wonder if you could help me.", "أتساءل إن كان بإمكانك مساعدتي."), V("whether", "ما إذا كان", "/ˈweðə/", "I'm not sure whether he's coming.", "لست متأكدًا ما إذا كان سيأتي."), V("departure", "مغادرة", "/dɪˈpɑːtʃə/", "Could you tell me the departure time?", "هل تخبرني بوقت المغادرة؟"), V("platform", "رصيف (القطار)", "/ˈplætfɔːm/", "Do you know which platform it leaves from?", "هل تعرف من أي رصيف يغادر؟"), V("refund", "استرداد المال", "/ˈriːfʌnd/", "I'd like to know if I can get a refund.", "أود أن أعرف هل يمكنني استرداد المال."), V("available", "متاح", "/əˈveɪləbl/", "Do you know if the manager is available?", "هل تعرف إن كان المدير متاحًا؟"), V("explain", "يشرح", "/ɪkˈspleɪn/", "Could you explain how it works?", "هل يمكنك أن تشرح كيف يعمل؟")],
      dialogue: [D("Passenger", "Excuse me, could you tell me where the check-in desk for Emirates is?", "عذرًا، هل تخبرني أين مكتب تسجيل طيران الإمارات؟"), D("Staff", "Of course. It's in Hall B, on your left.", "بالتأكيد. في القاعة B على يسارك."), D("Passenger", "Thanks. And do you know what time the flight to Cairo boards?", "شكرًا. وهل تعرف متى يبدأ صعود رحلة القاهرة؟"), D("Staff", "Let me check… Boarding starts at 14:20.", "دعني أتحقق… يبدأ الصعود ٢:٢٠."), D("Passenger", "I was wondering if I could change my seat.", "كنت أتساءل إن كان بإمكاني تغيير مقعدي."), D("Staff", "You'll need to ask at the desk whether there are any free seats.", "عليك أن تسأل في المكتب إن كانت هناك مقاعد شاغرة.")],
      grammar: {
        title: E("Indirect questions", "الأسئلة غير المباشرة"),
        explanation: E("Indirect questions start with a polite phrase: Could you tell me…? Do you know…? I wonder… After the phrase, use normal statement word order (subject + verb) and no do / does / did. For yes/no questions, use if or whether.", "تبدأ الأسئلة غير المباشرة بعبارة مهذبة: Could you tell me…؟ أو Do you know…؟ أو I wonder… وبعدها نستخدم ترتيب الجملة الخبرية (الفاعل + الفعل) دون do / does / did. ولأسئلة نعم/لا نستخدم if أو whether."),
        table: { headers: ["Direct", "Indirect"], rows: [["Where is the bank?", "Could you tell me where the bank is?"], ["What time does it open?", "Do you know what time it opens?"], ["Did she call?", "Do you know if she called?"], ["Is he available?", "I wonder whether he is available."], ["How much does it cost?", "Could you tell me how much it costs?"]] },
        rules: [E("Subject before verb: where the station is (not where is the station).", "الفاعل قبل الفعل: where the station is."), E("No do/does/did: what time it opens (not what time does it open).", "بلا do / does / did."), E("End with ? only if the opening phrase is a question: I wonder where he is.", "علامة الاستفهام فقط إن كانت العبارة الأولى سؤالًا.")],
        examples: [E("Could you tell me how I can get to the airport?", "هل تخبرني كيف أصل إلى المطار؟"), E("Do you know if the museum is open on Friday?", "هل تعرف إن كان المتحف مفتوحًا يوم الجمعة؟"), E("I'd like to know why my order hasn't arrived.", "أود أن أعرف لماذا لم يصل طلبي.")],
        arabicNote: "ترتيب السؤال العربي لا يتغير في الأسلوب غير المباشر، لذلك يقول المتعلم «Can you tell me where is the bank?». بعد Could you tell me ارجع إلى ترتيب الجملة العادية: where the bank is. هذا الأسلوب مهم جدًا في العمل وخدمة العملاء والإيميلات الرسمية.",
        mistakes: [M("Can you tell me where is the station?", "Can you tell me where the station is?", "ترتيب الخبر: الفاعل ثم الفعل."), M("Do you know what time does the shop open?", "Do you know what time the shop opens?", "احذف does وأضف s للفعل."), M("I wonder is he coming.", "I wonder if he is coming.", "نعم/لا → if أو whether.")]
      },
      exercises: [
        mcq("Could you tell me where ___?", ["the toilets are", "are the toilets", "do the toilets"], E("Statement order: subject + verb.", "ترتيب الخبر.")),
        mcq("Do you know what time the bank ___?", ["closes", "does close", "close"], E("No does; present simple with s.", "بلا does، والفعل مع s.")),
        mcq("I wonder ___ she got my message.", ["if", "does", "that"], E("Yes/no question → if.", "سؤال نعم/لا → if.")),
        mcq("Which is the most polite?", ["I was wondering if you could help me.", "Help me.", "Can you help me or not?"], E("I was wondering if… is very polite.", "I was wondering if… مهذبة جدًا."), "speaking"),
        gap("Do you know how much this ___ (cost)?", ["costs"], "هل تعرف كم يكلف هذا؟", E("this = it → costs.", "this → costs.")),
        gap("Could you tell me ___ the train has left?", ["if", "whether"], "هل تخبرني إن كان القطار قد غادر؟", E("Yes/no → if / whether.", "نعم/لا → if أو whether.")),
        fix("Can you tell me where is the pharmacy?", "is", "Can you tell me where the pharmacy is?", E("Put is after the subject.", "ضع is بعد الفاعل.")),
        order("Do you know why the flight was cancelled?", "هل تعرف لماذا أُلغيت الرحلة؟"),
        tr("هل تعرف أين يسكن؟", ["Do you know where he lives?"]),
        listen("Could you tell me how long the journey takes?", "هل تخبرني كم تستغرق الرحلة؟")
      ],
      speaking: ["Excuse me, could you tell me where the station is?", "Do you know if the shop is open today?", "I was wondering if you could help me."],
      writing: { prompt: E("Write a polite email to a language school asking four questions about their courses. Use indirect questions.", "اكتب بريدًا مهذبًا إلى مدرسة لغات تسأل فيه أربعة أسئلة عن دوراتهم بأسلوب غير مباشر."), model: "Dear Sir or Madam,\nI am interested in your evening English course. Could you tell me when the next course starts? I would also like to know how much it costs and whether there is a placement test. Finally, I was wondering if you offer classes online.\nThank you in advance.\nBest regards,\nOmar Al-Rawahi", checklist: [E("Four indirect questions", "أربعة أسئلة غير مباشرة"), E("Statement word order", "ترتيب الجملة الخبرية"), E("Email opening and closing", "افتتاحية وخاتمة البريد")], minWords: 70 }
    }
  }
];
