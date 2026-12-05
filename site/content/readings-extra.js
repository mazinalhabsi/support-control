// Additional graded readings, written to the word counts and grammar of each CEFR level.
const Q = (prompt, options, explain) => ({ type: "mcq", prompt, options, answer: 0, skill: "reading", ...(explain ? { explain } : {}) });
const TF = (statement, answer, en, ar) => ({ type: "tf", statement, answer, explain: { en, ar } });

export const EXTRA_READINGS = [
  {
    id: "r-a1-week", level: "A1", title: "My Week", titleAr: "أسبوعي",
    topic: { en: "Daily routines", ar: "الروتين اليومي" },
    paragraphs: [
      "My name is Yousef. I am a student at a college in Ibri. I study computers. My week is very busy.",
      "From Sunday to Thursday, I get up at six. I have breakfast with my brother, and then we go to college by bus. Classes start at eight and finish at two.",
      "In the afternoon, I do my homework. On Monday and Wednesday, I play football with my friends. On Tuesday, I help my father in his shop.",
      "On Friday, we visit my grandparents in their village. My grandmother cooks rice and chicken. On Saturday, I sleep late and watch films. I like my weekends!"
    ],
    glossary: [{ word: "college", ar: "كلية" }, { word: "busy", ar: "مشغول" }, { word: "get up", ar: "يستيقظ / ينهض" }, { word: "homework", ar: "واجب منزلي" }, { word: "grandparents", ar: "الجد والجدة" }, { word: "sleep late", ar: "ينام حتى وقت متأخر" }],
    questions: [
      Q("What does Yousef study?", ["computers", "English", "business"]),
      Q("How does he go to college?", ["by bus", "by car", "on foot"]),
      TF("Yousef plays football on Tuesday.", false, "He plays on Monday and Wednesday.", "يلعب يومي الاثنين والأربعاء."),
      Q("Who cooks on Friday?", ["his grandmother", "his mother", "Yousef"]),
      Q("What does he do on Saturday?", ["He sleeps late and watches films.", "He helps his father.", "He goes to college."])
    ]
  },
  {
    id: "r-a2-email", level: "A2", title: "A Message from Dubai", titleAr: "رسالة من دبي",
    topic: { en: "Travel and holidays", ar: "السفر والعطلات" },
    paragraphs: [
      "Hi Noura, I'm writing to you from our hotel in Dubai. We arrived three days ago, and we're having a great time! The hotel is near the beach, and our room has a beautiful view of the sea.",
      "On the first day, we went to the Dubai Mall. It was enormous — I think it's bigger than our whole town! We bought some clothes and watched the fountain show in the evening. My little brother loved it.",
      "Yesterday we visited the old part of the city. We took a small boat called an abra across the creek. It only cost one dirham! Then we walked through the spice souq. The smells were amazing.",
      "Tomorrow we're going to the desert. We're going to ride camels and have dinner under the stars. I'm a bit nervous about the camels, to be honest. We're coming home on Saturday. I'll show you all my photos! Love, Maha"
    ],
    glossary: [{ word: "view", ar: "منظر" }, { word: "enormous", ar: "ضخم جدًا" }, { word: "fountain", ar: "نافورة" }, { word: "creek", ar: "خور / خليج صغير" }, { word: "spice", ar: "توابل" }, { word: "nervous", ar: "متوتر" }],
    questions: [
      Q("How long has Maha been in Dubai?", ["three days", "one week", "one day"]),
      Q("What did they do on the first day?", ["They went to a big shopping centre.", "They rode camels.", "They took a boat."]),
      TF("The abra trip was expensive.", false, "It only cost one dirham.", "كلّفت درهمًا واحدًا فقط."),
      Q("How does Maha feel about the camels?", ["a little worried", "very excited", "bored"]),
      Q("What is Maha going to do when she gets home?", ["show Noura her photos", "go to the desert", "buy some clothes"])
    ]
  },
  {
    id: "r-a2-palm", level: "A2", title: "The Date Palm", titleAr: "نخلة التمر",
    topic: { en: "Nature and food", ar: "الطبيعة والغذاء" },
    paragraphs: [
      "The date palm is one of the oldest trees that people grow. In Arabia, farmers have grown date palms for more than five thousand years. There are more than eight million palm trees in Oman alone.",
      "A date palm can live for over one hundred years. It needs a lot of sun and water, but it can grow in very hot places where other trees cannot. A good tree can give more than one hundred kilos of dates every year.",
      "People use every part of the tree. They eat the dates, of course, but they also use the leaves to make baskets and mats, and the trunk to build roofs. In the past, many houses in villages had palm roofs.",
      "Dates are very healthy. They have a lot of sugar, so they give you energy quickly, and they also have fibre and vitamins. That is why people often break their fast with dates in Ramadan."
    ],
    glossary: [{ word: "grow", ar: "يزرع / ينمو" }, { word: "farmers", ar: "مزارعون" }, { word: "leaves", ar: "أوراق (السعف)" }, { word: "baskets", ar: "سلال" }, { word: "trunk", ar: "جذع" }, { word: "energy", ar: "طاقة" }, { word: "fibre", ar: "ألياف" }],
    questions: [
      Q("How long have people grown date palms in Arabia?", ["more than 5,000 years", "about 100 years", "about 500 years"]),
      Q("What do date palms need?", ["a lot of sun and water", "cold weather", "very little water"]),
      TF("People only use the fruit of the date palm.", false, "They also use the leaves and the trunk.", "يستخدمون السعف والجذع أيضًا."),
      Q("What did people make from the trunk?", ["roofs", "baskets", "mats"]),
      Q("Why do dates give energy quickly?", ["They have a lot of sugar.", "They have a lot of fibre.", "They are eaten in Ramadan."])
    ]
  },
  {
    id: "r-b1-battuta", level: "B1", title: "Ibn Battuta: The Greatest Traveller", titleAr: "ابن بطوطة: أعظم الرحالة",
    topic: { en: "History and travel", ar: "التاريخ والسفر" },
    paragraphs: [
      "In 1325, a young man called Ibn Battuta left his home in Tangier, Morocco, to make the pilgrimage to Mecca. He was twenty-one years old and he expected to be away for about a year and a half. In fact, he did not return home for twenty-four years.",
      "During his journeys, Ibn Battuta visited the lands that are now more than forty countries. He travelled across North Africa, through the Middle East and East Africa, and as far as India and China. He even visited Dhofar, in the south of Oman, where he wrote about the coconut trees and the frankincense trade.",
      "Travelling in the fourteenth century was extremely dangerous. Ibn Battuta was attacked by robbers, survived a shipwreck and became seriously ill several times. However, because he was an educated judge, rulers often welcomed him and sometimes gave him important jobs.",
      "When he finally came back to Morocco, the Sultan asked a writer called Ibn Juzayy to record his stories. The book they produced, known as the Rihla, is still one of the most important sources we have about life in the medieval Muslim world. Some historians believe that parts of it may not be completely accurate, but it remains a remarkable record of curiosity and courage."
    ],
    glossary: [{ word: "pilgrimage", ar: "الحج / رحلة حج" }, { word: "journeys", ar: "رحلات" }, { word: "frankincense", ar: "اللبان" }, { word: "shipwreck", ar: "غرق سفينة" }, { word: "rulers", ar: "حكّام" }, { word: "sources", ar: "مصادر" }, { word: "accurate", ar: "دقيق" }],
    questions: [
      Q("How long did Ibn Battuta originally plan to travel?", ["about eighteen months", "twenty-four years", "five years"]),
      Q("What did he write about in Dhofar?", ["coconut trees and frankincense", "the mountains and snow", "the camel markets"]),
      TF("Rulers usually refused to meet Ibn Battuta.", false, "Rulers often welcomed him because he was an educated judge.", "كان الحكّام يرحبون به غالبًا لأنه قاضٍ متعلم."),
      Q("Who wrote down Ibn Battuta's stories?", ["Ibn Juzayy", "the Sultan", "Ibn Battuta himself"]),
      Q("What does the writer suggest in the last paragraph?", ["The Rihla is valuable even if not every detail is true.", "The Rihla is completely accurate.", "Historians do not read the Rihla any more."])
    ]
  },
  {
    id: "r-b2-sleep", level: "B2", title: "Why We Can't Skip Sleep", titleAr: "لماذا لا يمكننا الاستغناء عن النوم",
    topic: { en: "Health and science", ar: "الصحة والعلم" },
    paragraphs: [
      "For decades, sleep was treated as a kind of luxury — something successful people could cut back on in order to get more done. Business leaders boasted about sleeping four hours a night, and students prided themselves on all-night study sessions. Scientific research, however, has painted a very different picture.",
      "While we sleep, the brain is anything but inactive. During deep sleep, it sorts through the day's experiences, strengthening important memories and discarding irrelevant ones. Studies have shown that students who sleep after learning new vocabulary remember significantly more of it the next day than those who stay awake. In other words, the all-night study session may actually undermine the very thing it is meant to achieve.",
      "Lack of sleep also has serious consequences for physical health. People who regularly sleep less than six hours are more likely to develop heart disease, diabetes and obesity. Sleep deprivation affects the hormones that control appetite, which partly explains why tired people tend to crave sugary food.",
      "So how much sleep do we really need? Most adults require between seven and nine hours, although teenagers need even more. Experts recommend keeping a regular schedule, avoiding screens for an hour before bed, and keeping the bedroom cool and dark. It might feel productive to stay up late, but the evidence suggests that a good night's sleep is one of the best investments we can make."
    ],
    glossary: [{ word: "luxury", ar: "رفاهية" }, { word: "boasted", ar: "تفاخروا" }, { word: "discarding", ar: "التخلص من" }, { word: "undermine", ar: "يقوّض / يُضعف" }, { word: "deprivation", ar: "حرمان" }, { word: "crave", ar: "يشتهي بشدة" }, { word: "investments", ar: "استثمارات" }],
    questions: [
      Q("What was the traditional attitude to sleep described in paragraph 1?", ["It was seen as something you could reduce to achieve more.", "It was seen as essential for success.", "It was rarely discussed."]),
      Q("What happens to memories during deep sleep?", ["Important ones are strengthened.", "All of them are deleted.", "Only new ones are kept."]),
      Q("According to the article, all-night studying…", ["may make learning less effective.", "is the best way to learn vocabulary.", "has no effect on memory."]),
      TF("Tired people often want to eat sweet food because sleep affects their hormones.", true, "Sleep deprivation affects the hormones that control appetite.", "قلة النوم تؤثر في هرمونات الشهية."),
      Q("Which piece of advice is NOT mentioned?", ["Drink warm milk before bed.", "Avoid screens before bed.", "Keep a regular schedule."])
    ]
  },
  {
    id: "r-b2-social", level: "B2", title: "Connected but Lonely?", titleAr: "متصلون لكن وحيدون؟",
    topic: { en: "Technology and society", ar: "التقنية والمجتمع" },
    paragraphs: [
      "We have never been more connected. The average smartphone user checks their phone dozens of times a day, and many of us have hundreds of online \"friends\". Yet surveys in several countries suggest that loneliness, particularly among young adults, is rising. Could social media be part of the problem?",
      "Critics argue that online interaction is a poor substitute for face-to-face contact. Scrolling through carefully edited images of other people's holidays and achievements can leave us feeling that our own lives are dull by comparison. Moreover, time spent online is often time taken away from family meals, conversations and hobbies that bring people together.",
      "On the other hand, it would be unfair to blame technology entirely. For people who live far from their families, or who feel isolated because of illness or disability, social networks can be a lifeline. Online communities also allow people with unusual interests to find others who share them, which would have been almost impossible a generation ago.",
      "Perhaps the real question is not whether we use social media, but how we use it. Researchers have found that people who use platforms actively — sending messages, sharing ideas and arranging to meet — tend to feel more connected, whereas those who simply scroll passively often feel worse. Technology, it seems, is a tool: it can bring us closer or push us apart, depending on how we choose to use it."
    ],
    glossary: [{ word: "loneliness", ar: "الوحدة / الشعور بالعزلة" }, { word: "substitute", ar: "بديل" }, { word: "dull", ar: "مملّ" }, { word: "isolated", ar: "معزول" }, { word: "lifeline", ar: "طوق نجاة" }, { word: "passively", ar: "بسلبية" }, { word: "whereas", ar: "بينما" }],
    questions: [
      Q("What contrast does the first paragraph point out?", ["People are more connected but feel lonelier.", "People use phones less but feel happier.", "Young adults have fewer online friends."]),
      Q("Why can social media make people feel their lives are dull?", ["They compare themselves with edited images of others.", "They have too many friends.", "They do not have smartphones."]),
      Q("Who might benefit most from social networks, according to paragraph 3?", ["people who are far from family or ill", "people who eat family meals", "people with common hobbies only"]),
      TF("Passive scrolling tends to make people feel more connected.", false, "Active users feel more connected; passive scrollers often feel worse.", "المستخدمون النشطون يشعرون بالتواصل أكثر، أما المتصفحون السلبيون فيشعرون بسوء."),
      Q("What is the writer's overall position?", ["The effect depends on how social media is used.", "Social media should be banned.", "Social media has no effect on loneliness."])
    ]
  },
  {
    id: "r-c1-multitask", level: "C1", title: "The Myth of Multitasking", titleAr: "خرافة تعدد المهام",
    topic: { en: "Psychology and work", ar: "علم النفس والعمل" },
    paragraphs: [
      "Job advertisements routinely ask for candidates who can \"multitask\", and many of us take pride in answering emails during meetings or following the news while we cook. Yet a substantial body of research in cognitive psychology suggests that, for most tasks that demand attention, genuine multitasking is something of an illusion.",
      "What feels like doing two things at once is, in reality, rapid switching between them. Each switch carries a cost: the brain must disengage from one set of rules and goals and load another. These \"switch costs\" may last only a fraction of a second, but they accumulate. Some estimates suggest that habitual task-switching can reduce productivity by as much as forty per cent, and it is notoriously associated with an increase in errors.",
      "Paradoxically, people who multitask most heavily appear to be among the worst at it. In a frequently cited study at Stanford University, heavy media multitaskers performed worse than light multitaskers on tests of filtering out irrelevant information and switching between tasks. The researchers speculated that constant multitasking may train the mind to be more easily distracted rather than more efficient.",
      "None of this is to say that we can never combine activities. Walking while talking, or listening to music while doing routine work, poses few problems, since at least one of the activities is largely automatic. The difficulty arises when both tasks compete for the same limited resource: our conscious attention. The practical implication, many experts argue, is that the most productive approach is often the least fashionable — doing one thing at a time, and doing it properly."
    ],
    glossary: [{ word: "routinely", ar: "بشكل روتيني" }, { word: "illusion", ar: "وهم" }, { word: "disengage", ar: "ينفصل عن" }, { word: "accumulate", ar: "تتراكم" }, { word: "notoriously", ar: "على نحو معروف سلبًا" }, { word: "paradoxically", ar: "على نحو متناقض" }, { word: "speculated", ar: "افترضوا / خمّنوا" }],
    questions: [
      Q("According to the article, what usually happens when we \"multitask\"?", ["We switch quickly between tasks.", "We do two tasks at exactly the same time.", "We stop paying attention to both tasks."]),
      Q("What is meant by \"switch costs\"?", ["the time and effort lost when changing tasks", "the money companies lose", "the cost of new technology"]),
      Q("What surprising finding did the Stanford study report?", ["Heavy multitaskers were worse at ignoring irrelevant information.", "Heavy multitaskers were more efficient.", "Light multitaskers made more errors."]),
      TF("The writer believes it is impossible to combine any two activities.", false, "Combining is fine when one activity is largely automatic.", "يمكن الجمع حين يكون أحد النشاطين تلقائيًا."),
      Q("The phrase \"the least fashionable\" approach refers to…", ["focusing on a single task", "working longer hours", "using more technology"])
    ]
  },
  {
    id: "r-c2-translation", level: "C2", title: "Lost — and Found — in Translation", titleAr: "ما يضيع — وما يُكتشف — في الترجمة",
    topic: { en: "Language and culture", ar: "اللغة والثقافة" },
    paragraphs: [
      "There is an old Italian pun, traduttore, traditore — \"translator, traitor\" — which neatly encapsulates the suspicion that has long dogged the profession. Every translation, the argument runs, is a betrayal: something of the original's sound, rhythm or cultural resonance must inevitably be sacrificed. Readers of Arabic poetry in English translation will be familiar with the sense that the music has somehow drained away, leaving only the scaffolding of meaning behind.",
      "Some words seem to resist translation altogether. Arabic tarab, the ecstatic state induced by music, has no tidy English equivalent; nor does the Portuguese saudade, a melancholy longing for something absent. Such examples are often paraded as evidence that languages carve up experience in fundamentally different ways, and that the speakers of one can never wholly inhabit the emotional world of another.",
      "Yet this view may be unduly pessimistic. The very fact that we can explain what tarab or saudade means — in a sentence rather than a single word — suggests that the experience itself is not inaccessible, merely unlabelled. Translators, moreover, have at their disposal a repertoire of strategies, from paraphrase and compensation to the judicious borrowing of a foreign term, which may, over time, enrich the receiving language. English has absorbed thousands of words in precisely this way, from algebra to zeitgeist.",
      "Indeed, some writers argue that translation is less a matter of loss than of transformation. A skilful translation does not merely reproduce a text; it reimagines it for a new audience, and in doing so may illuminate aspects of the original that its first readers took for granted. Seen in this light, the translator is not so much a traitor as a mediator — someone who, by negotiating between two languages, reveals the hidden assumptions of both."
    ],
    glossary: [{ word: "encapsulates", ar: "يلخّص بدقة" }, { word: "dogged", ar: "لاحقَ / ظلّ يطارد" }, { word: "resonance", ar: "صدى / إيحاء" }, { word: "scaffolding", ar: "سقالة / هيكل" }, { word: "paraded", ar: "تُعرض بتفاخر" }, { word: "unduly", ar: "على نحو مبالغ فيه" }, { word: "judicious", ar: "حكيم / مدروس" }, { word: "mediator", ar: "وسيط" }],
    questions: [
      Q("What does the Italian pun suggest about translators?", ["They inevitably betray the original in some way.", "They are usually Italian.", "They improve every text they translate."]),
      Q("Why does the writer mention tarab and saudade?", ["as examples often used to argue that some words are untranslatable", "to show that Arabic and Portuguese are related", "to prove that translation is impossible"]),
      Q("What is the writer's response to the \"untranslatable\" argument in paragraph 3?", ["An experience can be explained even if it lacks a single-word label.", "These words should never be explained.", "Only native speakers can understand emotions."]),
      TF("According to the text, borrowing foreign words can eventually enrich a language.", true, "English has absorbed thousands of words this way.", "استوعبت الإنجليزية آلاف الكلمات بهذه الطريقة."),
      Q("Which best summarises the writer's final view of the translator?", ["a mediator who can reveal the assumptions of both languages", "a traitor who destroys the original", "a technician who copies meaning word for word"])
    ]
  }
];
