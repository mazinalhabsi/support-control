// "I can…" statements for the language passport, paraphrased from the CEFR self-assessment
// scales (Council of Europe) and adapted to everyday situations of Arabic-speaking learners.
const C = (id, skill, en, ar) => ({ id, skill, en, ar });

export const CANDO = {
  A1: [
    C("a1-l1", "listening", "I can understand very simple words and phrases about myself and my family when people speak slowly.", "أفهم كلمات وعبارات بسيطة جدًا عن نفسي وعائلتي إذا تكلّم الناس ببطء."),
    C("a1-l2", "listening", "I can understand numbers, prices and times.", "أفهم الأرقام والأسعار والمواعيد."),
    C("a1-r1", "reading", "I can understand names, words and very simple sentences on signs, notices and menus.", "أفهم الأسماء والكلمات والجمل البسيطة جدًا في اللافتات والإعلانات وقوائم الطعام."),
    C("a1-r2", "reading", "I can read a short, simple message from a friend.", "أقرأ رسالة قصيرة وبسيطة من صديق."),
    C("a1-s1", "speaking", "I can introduce myself and say where I live and what I do.", "أعرّف بنفسي وأقول أين أسكن وماذا أعمل."),
    C("a1-s2", "speaking", "I can ask and answer simple questions about familiar things if the other person helps me.", "أسأل وأجيب عن أسئلة بسيطة في أمور مألوفة إذا ساعدني محدّثي."),
    C("a1-w1", "writing", "I can fill in a form with my name, nationality and address.", "أملأ استمارة باسمي وجنسيتي وعنواني."),
    C("a1-w2", "writing", "I can write a short, simple postcard or message.", "أكتب بطاقة أو رسالة قصيرة وبسيطة.")
  ],
  A2: [
    C("a2-l1", "listening", "I can understand the main point of short, clear announcements and messages.", "أفهم الفكرة الرئيسة في الإعلانات والرسائل القصيرة الواضحة."),
    C("a2-l2", "listening", "I can understand phrases about shopping, work, family and my local area.", "أفهم العبارات المتعلقة بالتسوق والعمل والعائلة ومنطقتي."),
    C("a2-r1", "reading", "I can find specific information in simple everyday texts such as timetables, adverts and menus.", "أجد معلومة محددة في نصوص يومية بسيطة كالجداول والإعلانات والقوائم."),
    C("a2-r2", "reading", "I can understand short, simple personal letters and emails.", "أفهم الرسائل والإيميلات الشخصية القصيرة البسيطة."),
    C("a2-s1", "speaking", "I can handle short social exchanges and routine tasks like shopping or ordering food.", "أدير محادثات اجتماعية قصيرة ومهام روتينية كالتسوق وطلب الطعام."),
    C("a2-s2", "speaking", "I can describe my family, my education and my job in simple terms.", "أصف عائلتي وتعليمي وعملي بعبارات بسيطة."),
    C("a2-s3", "speaking", "I can talk about past events and future plans in simple sentences.", "أتحدث عن أحداث ماضية وخطط مستقبلية بجمل بسيطة."),
    C("a2-w1", "writing", "I can write short, simple notes and messages about everyday needs.", "أكتب ملاحظات ورسائل قصيرة عن احتياجاتي اليومية."),
    C("a2-w2", "writing", "I can write a very simple personal email, for example to thank someone.", "أكتب بريدًا شخصيًا بسيطًا جدًا، كأن أشكر شخصًا.")
  ],
  B1: [
    C("b1-l1", "listening", "I can understand the main points of clear speech on familiar topics at work, school and in my free time.", "أفهم النقاط الرئيسة في الكلام الواضح عن مواضيع مألوفة في العمل والدراسة ووقت الفراغ."),
    C("b1-l2", "listening", "I can follow the main points of many radio or TV programmes when people speak relatively slowly and clearly.", "أتابع النقاط الرئيسة في كثير من البرامج الإذاعية والتلفزيونية إذا كان الكلام بطيئًا وواضحًا نسبيًا."),
    C("b1-r1", "reading", "I can understand texts written in everyday or job-related language.", "أفهم النصوص المكتوبة بلغة الحياة اليومية أو لغة العمل."),
    C("b1-r2", "reading", "I can understand descriptions of events, feelings and wishes in personal letters.", "أفهم وصف الأحداث والمشاعر والأمنيات في الرسائل الشخصية."),
    C("b1-s1", "speaking", "I can deal with most situations while travelling in an English-speaking area.", "أتعامل مع معظم المواقف أثناء السفر في بلد يتحدث الإنجليزية."),
    C("b1-s2", "speaking", "I can tell a story, describe experiences, dreams and ambitions, and briefly give reasons for my opinions.", "أروي قصة وأصف تجاربي وأحلامي وطموحاتي، وأعلّل آرائي باختصار."),
    C("b1-s3", "speaking", "I can join a conversation on familiar topics without preparation.", "أشارك في محادثة عن مواضيع مألوفة دون تحضير."),
    C("b1-w1", "writing", "I can write simple connected text on topics that are familiar or of personal interest.", "أكتب نصًا مترابطًا بسيطًا عن مواضيع مألوفة أو تهمني."),
    C("b1-w2", "writing", "I can write personal letters and emails describing experiences and impressions.", "أكتب رسائل وإيميلات شخصية أصف فيها تجاربي وانطباعاتي.")
  ],
  B2: [
    C("b2-l1", "listening", "I can understand extended speech and lectures and follow complex arguments if the topic is reasonably familiar.", "أفهم الكلام المطوّل والمحاضرات وأتابع الحجج المعقدة إذا كان الموضوع مألوفًا إلى حد ما."),
    C("b2-l2", "listening", "I can understand most TV news and current affairs programmes and most films in standard English.", "أفهم معظم نشرات الأخبار والبرامج الحوارية ومعظم الأفلام بالإنجليزية الفصيحة."),
    C("b2-r1", "reading", "I can read articles and reports about contemporary problems in which writers take a particular point of view.", "أقرأ مقالات وتقارير عن قضايا معاصرة يتبنى فيها الكاتب وجهة نظر معينة."),
    C("b2-r2", "reading", "I can understand contemporary literary prose.", "أفهم النثر الأدبي المعاصر."),
    C("b2-s1", "speaking", "I can interact with a degree of fluency and spontaneity that makes regular conversation with native speakers quite possible.", "أتفاعل بقدر من الطلاقة والعفوية يجعل المحادثة المنتظمة مع أهل اللغة ممكنة."),
    C("b2-s2", "speaking", "I can explain a viewpoint on a topical issue, giving the advantages and disadvantages of various options.", "أشرح وجهة نظري في قضية راهنة مع مزايا الخيارات المختلفة وعيوبها."),
    C("b2-w1", "writing", "I can write clear, detailed text on a wide range of subjects related to my interests.", "أكتب نصًا واضحًا مفصلًا في موضوعات كثيرة تتصل باهتماماتي."),
    C("b2-w2", "writing", "I can write an essay or report, giving reasons for or against a particular point of view.", "أكتب مقالًا أو تقريرًا أقدّم فيه أسبابًا مع وجهة نظر معينة أو ضدها.")
  ],
  C1: [
    C("c1-l1", "listening", "I can understand extended speech even when it is not clearly structured and relationships are only implied.", "أفهم الكلام المطوّل حتى لو لم يكن منظمًا بوضوح والعلاقات فيه ضمنية."),
    C("c1-l2", "listening", "I can understand television programmes and films without too much effort.", "أفهم البرامج التلفزيونية والأفلام دون جهد كبير."),
    C("c1-r1", "reading", "I can understand long and complex factual and literary texts, appreciating distinctions of style.", "أفهم النصوص الواقعية والأدبية الطويلة المعقدة وأدرك الفروق الأسلوبية."),
    C("c1-r2", "reading", "I can understand specialised articles and longer technical instructions, even outside my field.", "أفهم المقالات المتخصصة والتعليمات التقنية المطوّلة حتى خارج مجالي."),
    C("c1-s1", "speaking", "I can express myself fluently and spontaneously without much obvious searching for expressions.", "أعبّر عن نفسي بطلاقة وعفوية دون بحث واضح عن العبارات."),
    C("c1-s2", "speaking", "I can use language flexibly and effectively for social and professional purposes.", "أستخدم اللغة بمرونة وفاعلية لأغراض اجتماعية ومهنية."),
    C("c1-w1", "writing", "I can express myself in clear, well-structured text, expressing points of view at some length.", "أكتب نصًا واضحًا محكم البناء أعرض فيه وجهات النظر بتوسّع."),
    C("c1-w2", "writing", "I can select a style appropriate to the reader I have in mind.", "أختار الأسلوب المناسب للقارئ المستهدف.")
  ],
  C2: [
    C("c2-l1", "listening", "I have no difficulty understanding any kind of spoken language, even at fast native speed.", "لا أجد صعوبة في فهم أي نوع من الكلام، حتى بسرعة أهل اللغة."),
    C("c2-r1", "reading", "I can read with ease virtually all forms of written language, including abstract and linguistically complex texts.", "أقرأ بسهولة كل أشكال اللغة المكتوبة تقريبًا، بما فيها النصوص المجردة والمعقدة لغويًا."),
    C("c2-s1", "speaking", "I can take part effortlessly in any conversation and have a good familiarity with idioms and colloquialisms.", "أشارك دون عناء في أي محادثة، وأعرف التعابير الاصطلاحية والعامية جيدًا."),
    C("c2-s2", "speaking", "I can convey finer shades of meaning precisely and rephrase smoothly when I have a difficulty.", "أوصل الفروق الدقيقة في المعنى بدقة، وأعيد الصياغة بسلاسة إن واجهتني صعوبة."),
    C("c2-w1", "writing", "I can write clear, smoothly flowing text in an appropriate style.", "أكتب نصًا واضحًا متدفقًا بأسلوب مناسب."),
    C("c2-w2", "writing", "I can write complex reports or articles with an effective logical structure that helps the reader find significant points.", "أكتب تقارير أو مقالات معقدة ببناء منطقي فعّال يساعد القارئ على إدراك النقاط المهمة.")
  ]
};
