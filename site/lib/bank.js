/*
 * Talaqa placement test — item bank v2 (provisional, pre-calibration)
 *
 * Authoring conventions
 *  - Every item has exactly 4 options; the KEY IS ALWAYS options[0] in this file.
 *    The engine shuffles options with a fresh random seed every session.
 *  - lvl  : CEFR level the item targets (A1–C2).
 *  - d    : within-level difficulty hint (-1 easier, 0 typical, +1 harder).
 *           Provisional difficulty b = LEVEL_CENTRE[lvl] + 0.3 * d (see engine.js).
 *           These are expert estimates ONLY; they must be replaced by values
 *           calibrated from pilot data (see docs/03-placement-test-spec.md).
 *  - lesson: id of the Talaqa lesson that teaches the point (null = not yet in course).
 *  - Distractors deliberately include typical errors of Arabic-speaking learners
 *    (omitted/extra "be", "since + period", "despite of", make/do, borrow/lend …)
 *    so wrong answers carry diagnostic information.
 *  - Reading and listening items come as testlets (one text/clip, 1–3 questions).
 */
(function (root) {
  "use strict";

  const G = (id, lvl, d, lesson, stem, opts) => ({ id, lvl, skill: "grammar", d, lesson, stem, opts });
  const V = (id, lvl, d, lesson, stem, opts) => ({ id, lvl, skill: "vocab", d, lesson, stem, opts });
  const R = (id, lvl, title, text, qs) => ({
    id, lvl, skill: "reading", title, text,
    items: qs.map(([d, stem, opts], i) => ({ id: `${id}-q${i + 1}`, lvl, skill: "reading", d, lesson: null, stem, opts }))
  });
  // script: array of [voice, text]; voice "a" / "b" = two speakers, "n" = narrator
  const L = (id, lvl, script, qs) => ({
    id, lvl, skill: "listening", script,
    items: qs.map(([d, stem, opts], i) => ({ id: `${id}-q${i + 1}`, lvl, skill: "listening", d, lesson: null, stem, opts }))
  });

  const units = [
    /* ============================== A1 ============================== */
    G("G-A1-01", "A1", -1, "a1-u1-l2", "My sister ___ a doctor.", ["is", "are", "am", "be"]),
    G("G-A1-02", "A1", -1, "a1-u1-l2", "___ you from Oman?", ["Are", "Is", "Do", "Am"]),
    G("G-A1-03", "A1", 0, "a1-u2-l1", "This is Ahmed. ___ car is very old.", ["His", "He", "Him", "He's"]),
    G("G-A1-04", "A1", 0, "a1-u3-l1", "I have two ___.", ["children", "childs", "child", "childrens"]),
    G("G-A1-05", "A1", 0, "a1-u4-l2", "She ___ to work by bus every day.", ["goes", "go", "going", "is go"]),
    G("G-A1-06", "A1", 0, "a1-u3-l2", "___ there a bank near here?", ["Is", "Are", "Has", "Does"]),
    G("G-A1-07", "A1", 1, "a1-u4-l2", "My brother ___ like fish.", ["doesn't", "don't", "isn't", "not"]),
    G("G-A1-08", "A1", -1, "a1-u3-l1", "He wants ___ apple and a banana.", ["an", "a", "some", "any"]),
    G("G-A1-09", "A1", 0, "a1-u4-l3", "We have English ___ Monday.", ["on", "in", "at", "from"]),
    G("G-A1-10", "A1", 1, "a1-u4-l2", "What time ___ the film start?", ["does", "do", "is", "are"]),
    G("G-A1-11", "A1", 0, "a1-u6-l1", "I ___ swim, but I can ride a bike.", ["can't", "don't", "not", "am not"]),
    G("G-A1-12", "A1", 1, "a1-u4-l3", "Choose the correct sentence.", ["She is never late.", "She never is late.", "Never she is late.", "She is late never."]),
    G("G-A1-13", "A1", 0, "a1-u3-l1", "___ are my friends, Ali and Sami.", ["These", "This", "That", "It"]),
    G("G-A1-14", "A1", 1, null, "Please help ___. I can't open this door.", ["me", "I", "my", "mine"]),
    G("G-A1-15", "A1", 1, "a1-u5-l1", "I like ___ football with my friends.", ["playing", "play", "plays", "played"]),

    V("V-A1-01", "A1", -1, null, "A person who works in a hospital and helps doctors is a ___.", ["nurse", "driver", "farmer", "pilot"]),
    V("V-A1-02", "A1", -1, "a1-u4-l3", "Monday, Tuesday, ___, Thursday", ["Wednesday", "Weekend", "Week", "Winter"]),
    V("V-A1-03", "A1", 0, "a1-u2-l1", "My father's mother is my ___.", ["grandmother", "aunt", "sister", "daughter"]),
    V("V-A1-04", "A1", 0, "a1-u3-l1", "You eat soup with a ___.", ["spoon", "knife", "plate", "cup"]),
    V("V-A1-05", "A1", -1, null, "It's very ___ today. Let's go to the beach.", ["hot", "cold", "tired", "hungry"]),
    V("V-A1-06", "A1", 1, null, "The opposite of \"cheap\" is ___.", ["expensive", "small", "new", "easy"]),
    V("V-A1-07", "A1", 0, "a1-u4-l1", "I get up at six o'clock and have ___ at half past six.", ["breakfast", "dinner", "lunch", "bed"]),
    V("V-A1-08", "A1", 0, "a1-u3-l2", "Excuse me, where is the ___? I want to wash my hands.", ["bathroom", "kitchen", "garden", "bedroom"]),
    V("V-A1-09", "A1", 1, "a1-u6-l2", "Go straight on and turn ___ at the traffic lights. The bank is on your left.", ["left", "back", "up", "down"]),

    R("R-A1-1", "A1", "Café notice",
      "Al Noor Café\nOpen every day: 7 a.m. – 10 p.m.\nFriday: 2 p.m. – 11 p.m.\nBreakfast until 11 a.m.\nFree Wi-Fi. No smoking.", [
        [-1, "When can you have breakfast on Monday?", ["From 7 to 11 a.m.", "From 2 to 11 p.m.", "All day", "You can't"]],
        [0, "On Friday the café opens ___.", ["in the afternoon", "in the morning", "at night", "at 7 a.m."]],
        [0, "In the café you can ___.", ["use the internet for free", "smoke", "eat until midnight on Monday", "have breakfast at noon"]]
      ]),
    R("R-A1-2", "A1", "A message",
      "Hi Maryam,\nI'm at home today because I'm ill. Can you give my English book to Miss Hana, please? It's on my desk in Room 4.\nThanks!\nNoura", [
        [-1, "Where is Noura today?", ["At home", "At school", "In Room 4", "At the hospital"]],
        [0, "Noura wants Maryam to ___.", ["take a book to the teacher", "visit her at home", "buy a new book", "go to the hospital"]],
        [0, "Where is the book now?", ["On a desk in Room 4", "At Noura's house", "With Miss Hana", "In Maryam's bag"]]
      ]),

    L("L-A1-1", "A1", [["n", "Hello, my name is Khalid. I'm twelve years old, and I live in Nizwa with my parents and my two sisters."]], [
      [-1, "How old is Khalid?", ["12", "20", "2", "11"]],
      [-1, "How many sisters does he have?", ["Two", "One", "Three", "None"]]
    ]),
    L("L-A1-2", "A1", [["a", "Excuse me, how much is this T-shirt?"], ["b", "It's fifteen rials."], ["a", "And the blue one?"], ["b", "The blue one is fifty."]], [
      [-1, "What does the customer want to buy?", ["A T-shirt", "A bag", "Shoes", "A hat"]],
      [0, "How much is the blue one?", ["50 rials", "15 rials", "5 rials", "55 rials"]]
    ]),
    L("L-A1-3", "A1", [["n", "The museum is open from Sunday to Thursday, from nine in the morning to four in the afternoon. It is closed on Friday and Saturday."]], [
      [0, "When is the museum closed?", ["Friday and Saturday", "Sunday and Thursday", "Every morning", "Thursday and Friday"]],
      [0, "What time does it close?", ["4 p.m.", "9 a.m.", "9 p.m.", "2 p.m."]]
    ]),

    /* ============================== A2 ============================== */
    G("G-A2-01", "A2", -1, "a2-u1-l1", "Where ___ you last night? I called you twice.", ["were", "was", "did", "are"]),
    G("G-A2-02", "A2", -1, "a2-u1-l3", "We ___ a great time in Salalah last summer.", ["had", "have", "haved", "has"]),
    G("G-A2-03", "A2", 0, "a2-u1-l3", "___ you see the match yesterday?", ["Did", "Do", "Were", "Have"]),
    G("G-A2-04", "A2", 0, "a2-u2-l1", "Be quiet! The baby ___.", ["is sleeping", "sleeps", "sleep", "slept"]),
    G("G-A2-05", "A2", -1, "a2-u3-l1", "This phone is ___ than my old one.", ["more expensive", "expensiver", "most expensive", "more expensiver"]),
    G("G-A2-06", "A2", 0, "a2-u3-l2", "It's ___ restaurant in town. Everyone goes there.", ["the most popular", "the more popular", "most popular", "the popularest"]),
    G("G-A2-07", "A2", 1, "a2-u4-l1", "Look at those black clouds. It ___ rain.", ["is going to", "will to", "going", "is go to"]),
    G("G-A2-08", "A2", 0, "a2-u4-l2", "That bag looks heavy. ___ carry it for you.", ["I'll", "I", "I'm", "I going to"]),
    G("G-A2-09", "A2", -1, "a2-u5-l1", "You look tired. You ___ go to bed early tonight.", ["should", "should to", "must to", "ought"]),
    G("G-A2-10", "A2", 0, "a2-u5-l2", "How ___ money do you need?", ["much", "many", "a lot", "few"]),
    G("G-A2-11", "A2", 0, "a2-u5-l2", "There isn't ___ milk in the fridge.", ["any", "some", "many", "a"]),
    G("G-A2-12", "A2", 1, "a2-u6-l1", "___ you ever been to Dubai?", ["Have", "Did", "Were", "Has"]),
    G("G-A2-13", "A2", 1, "b1-u2-l1", "I ___ TV when the lights went out.", ["was watching", "watched", "am watching", "were watching"]),
    G("G-A2-14", "A2", 1, null, "This tea isn't ___. Can I have some more sugar?", ["sweet enough", "enough sweet", "too sweet", "sweet too"]),

    V("V-A2-01", "A2", 0, "a2-u5-l1", "I've got a high ___. My temperature is 39°C.", ["fever", "cough", "cold", "headache"]),
    V("V-A2-02", "A2", -1, "a2-u2-l2", "Don't forget your ___. It's going to rain.", ["umbrella", "sunglasses", "scarf", "gloves"]),
    V("V-A2-03", "A2", -1, "a2-u1-l2", "We stayed in a small ___ near the beach for five nights.", ["hotel", "airport", "station", "ticket"]),
    V("V-A2-04", "A2", 1, null, "Can you ___ me your pen? I'll give it back in a minute.", ["lend", "borrow", "take", "keep"]),
    V("V-A2-05", "A2", 0, "a2-u4-l1", "I'm going to ___ a table for four at the restaurant.", ["book", "write", "take", "do"]),
    V("V-A2-06", "A2", -1, "a2-u3-l1", "My village is very ___. There are no cars and no noise.", ["quiet", "crowded", "noisy", "busy"]),
    V("V-A2-07", "A2", 1, null, "He ___ his exam because he didn't study.", ["failed", "lost", "dropped", "won"]),
    V("V-A2-08", "A2", 0, null, "Please ___ off your shoes before you come in.", ["take", "put", "get", "make"]),
    V("V-A2-09", "A2", 0, null, "I usually ___ my homework in the evening.", ["do", "make", "write", "play"]),

    R("R-A2-1", "A2", "An email",
      "Hi Salim,\nThanks for your email. I'm sorry I didn't reply sooner — I was in Muscat for a job interview last week. The interview went well, and yesterday they phoned to offer me the job! I start in April, so I'm going to look for a flat in Muscat before then. Do you know any good areas near Al Khuwair? I don't want to drive a long way to work every day.\nSee you soon,\nHamad", [
        [-1, "Why didn't Hamad reply quickly?", ["He was away for an interview.", "He was ill.", "He didn't have Wi-Fi.", "He forgot."]],
        [0, "What is Hamad going to do before April?", ["Find somewhere to live in Muscat", "Start his new job", "Go to another interview", "Sell his car"]],
        [1, "Why does Hamad ask about Al Khuwair?", ["His new job is probably near there.", "Flats there are cheap.", "Salim lives there.", "It is near the sea."]]
      ]),
    R("R-A2-2", "A2", "The date palm",
      "In Oman, the date palm is more than just a tree. For thousands of years, people have used every part of it. They eat the fruit, of course, but they also use the leaves to make baskets and mats, and in the past they used the trunk to build houses and boats. Today there are millions of date palms in Oman and hundreds of different kinds of dates. Many families still offer dates and coffee to every guest who visits their home.", [
        [-1, "People use the leaves to make ___.", ["baskets", "boats", "houses", "coffee"]],
        [0, "Which sentence is true?", ["Families often offer dates to guests.", "People only eat the fruit.", "Most houses are still built from palm trunks.", "There are only a few kinds of dates."]]
      ]),

    L("L-A2-1", "A2", [["n", "Good morning, passengers. The ten fifteen bus to Sur is delayed by twenty minutes because of an accident on the road. It will now leave at ten thirty-five from gate three. We are sorry for the delay."]], [
      [0, "What time will the bus leave?", ["10:35", "10:15", "10:20", "10:50"]],
      [0, "Why is the bus late?", ["There was an accident.", "The driver is ill.", "The weather is bad.", "The gate has changed."]]
    ]),
    L("L-A2-2", "A2", [["a", "Are you coming to the football match on Thursday?"], ["b", "I'd love to, but I have to help my dad at the shop."], ["a", "What about Friday, then?"], ["b", "Friday's fine. See you at five."]], [
      [0, "Why can't the second speaker go on Thursday?", ["Helping at a parent's shop", "Being ill", "Not liking football", "Having an exam"]],
      [0, "When will they meet?", ["Friday at 5", "Thursday at 5", "Friday at 9", "Thursday at 9"]]
    ]),
    L("L-A2-3", "A2", [["n", "Last weekend I went camping in the desert with my cousins. During the day it was really hot, so we stayed in the tent, but at night it was cold and we sat around the fire. The best part was the sky. I've never seen so many stars."]], [
      [1, "What did the speaker enjoy most?", ["Looking at the stars", "Sitting by the fire", "Sleeping in the tent", "The hot weather"]]
    ]),

    /* ============================== B1 ============================== */
    G("G-B1-01", "B1", -1, "b1-u1-l1", "I've worked here ___ three years.", ["for", "since", "from", "during"]),
    G("G-B1-02", "B1", -1, "b1-u1-l1", "Have you finished your homework ___?", ["yet", "already", "just", "still"]),
    G("G-B1-03", "B1", 0, "b1-u1-l2", "How long ___ English? — Since I was ten.", ["have you been learning", "are you learning", "do you learn", "did you learn"]),
    G("G-B1-04", "B1", 0, "b1-u2-l3", "When we arrived at the cinema, the film ___.", ["had already started", "already starts", "has already started", "already starting"]),
    G("G-B1-05", "B1", 0, "b1-u2-l2", "I ___ play football every day when I was a child.", ["used to", "use to", "was used to", "am used to"]),
    G("G-B1-06", "B1", 0, "b1-u3-l2", "If I ___ a lot of money, I'd buy a house by the sea.", ["had", "have", "would have", "will have"]),
    G("G-B1-07", "B1", -1, "b1-u3-l1", "If it ___ tomorrow, we'll cancel the trip.", ["rains", "will rain", "rained", "would rain"]),
    G("G-B1-08", "B1", 0, "b1-u4-l1", "You ___ smoke here. It's against the law.", ["mustn't", "don't have to", "needn't", "haven't to"]),
    G("G-B1-09", "B1", -1, "b1-u5-l1", "This fort ___ in the 17th century.", ["was built", "built", "is building", "has built"]),
    G("G-B1-10", "B1", -1, "b1-u5-l2", "The woman ___ lives next door is a pilot.", ["who", "which", "what", "whose"]),
    G("G-B1-11", "B1", 0, "b1-u6-l1", "She asked me ___ I could help her.", ["if", "that", "what", "do"]),
    G("G-B1-12", "B1", 0, "b1-u6-l2", "I'm thinking about ___ a new car.", ["buying", "to buy", "buy", "bought"]),
    G("G-B1-13", "B1", 1, null, "He isn't answering his phone. He ___ be in a meeting.", ["might", "must to", "can", "should to"]),
    G("G-B1-14", "B1", 1, null, "You're Omani, ___?", ["aren't you", "isn't it", "are you", "don't you"]),
    G("G-B1-15", "B1", 1, null, "Could you tell me where ___?", ["the station is", "is the station", "the station", "does the station"]),

    V("V-B1-01", "B1", 0, null, "Could you ___ me a favour?", ["do", "make", "give", "help"]),
    V("V-B1-02", "B1", 0, null, "The flight was ___ because of the storm, so we stayed another night.", ["cancelled", "booked", "landed", "boarded"]),
    V("V-B1-03", "B1", -1, null, "She's very ___. She always tells the truth.", ["honest", "generous", "patient", "polite"]),
    V("V-B1-04", "B1", -1, null, "I'm not ___ in politics. I never watch the news.", ["interested", "interesting", "boring", "bored"]),
    V("V-B1-05", "B1", 1, "b2-u5-l2", "We need to ___ the meeting until next week because the manager is ill.", ["put off", "put on", "put up", "put out"]),
    V("V-B1-06", "B1", 1, null, "The ___ of living in this city has gone up a lot.", ["cost", "price", "value", "money"]),
    V("V-B1-07", "B1", 0, null, "He ___ me to check the report again before sending it.", ["reminded", "remembered", "memorised", "noticed"]),
    V("V-B1-08", "B1", 0, null, "I'd like to ___ for the job I saw advertised.", ["apply", "ask", "request", "fill"]),
    V("V-B1-09", "B1", 0, null, "Can you turn the music ___? I'm trying to sleep.", ["down", "up", "over", "out"]),

    R("R-B1-1", "B1", "Learning to cook at 30",
      "Until last year, I couldn't cook anything more complicated than an omelette. I'd always lived with my parents, and my mother did all the cooking. When I moved to Muscat for work, I survived on takeaways for months, until I noticed I was spending almost half my salary on food — and feeling terrible.\nSo I signed up for an evening cookery course. The first few weeks were embarrassing: I burned the rice twice and cut my finger. But slowly I improved. What surprised me most was not the cooking itself but how relaxing it was after a stressful day. Now I cook for friends every weekend, and although my biryani still isn't as good as my mother's, nobody has complained yet.", [
        [0, "Why did the writer decide to learn to cook?", ["Takeaways were expensive and made him feel bad.", "His mother asked him to.", "He wanted to become a chef.", "His friends complained about his food."]],
        [0, "What surprised the writer most?", ["Cooking helped him relax.", "He burned the rice.", "The course was cheap.", "His biryani was better than his mother's."]],
        [1, "\"Nobody has complained yet\" suggests that the writer ___.", ["is pleased with his cooking but modest about it", "thinks his friends are lying", "has stopped cooking for friends", "has never cooked biryani"]]
      ]),
    R("R-B1-2", "B1", "Library changes",
      "From 1 September, the City Library will stay open until 10 p.m. on weekdays, two hours later than now. Members will also be able to borrow up to eight books at a time instead of five. However, the library will no longer lend DVDs, as fewer than 2% of members used this service last year. Instead, the space will become a quiet study area with 40 desks and free charging points. The library manager said the changes were a response to a survey in which students asked for more study space and longer opening hours.", [
        [0, "What time does the library close on weekdays now?", ["8 p.m.", "10 p.m.", "6 p.m.", "Midnight"]],
        [0, "Why is the DVD service ending?", ["Very few people used it.", "DVDs are too expensive.", "The library needs more books.", "Students complained about it."]],
        [0, "The changes were mainly made because ___.", ["library users asked for them", "the manager wanted to save money", "the library got more desks", "another library closed"]]
      ]),

    L("L-B1-1", "B1", [["n", "Hi Faisal, it's Reem from the dentist's. I'm calling about your appointment on Tuesday at four. Unfortunately, Doctor Saleh is away that day, so we need to move it. We can offer you Wednesday at the same time, or Thursday morning at nine. Could you call us back to let us know which you prefer? Thanks."]], [
      [0, "Why is Reem calling?", ["To change an appointment", "To cancel the dentist's holiday", "To ask for payment", "To confirm Tuesday"]],
      [1, "Which times can Faisal choose from?", ["Wednesday at 4 or Thursday at 9", "Tuesday at 4 or Wednesday at 9", "Thursday at 4 or Friday at 9", "Wednesday at 9 or Thursday at 4"]]
    ]),
    L("L-B1-2", "B1", [["n", "A lot of people think you need expensive equipment to get fit, but that's simply not true. When I started running three years ago, all I had was an old pair of trainers. The most important thing isn't what you wear. It's doing a little exercise regularly. Even twenty minutes three times a week makes a real difference."]], [
      [0, "What is the speaker's main point?", ["Regular exercise matters more than equipment.", "You need good shoes to run.", "Running is better than other sports.", "Twenty minutes a week is enough."]]
    ]),
    L("L-B1-3", "B1", [["a", "Did you watch the new series everyone's talking about?"], ["b", "I watched the first episode, but honestly, I found it a bit slow."], ["a", "Really? It gets much better after episode three."], ["b", "Maybe I'll give it another try, then."]], [
      [0, "What does the second speaker decide?", ["To watch more episodes", "To stop watching it", "To read the book instead", "To watch only episode three"]]
    ]),

    /* ============================== B2 ============================== */
    G("G-B2-01", "B2", -1, "b2-u1-l1", "If I had left earlier, I ___ the train.", ["wouldn't have missed", "didn't miss", "wouldn't miss", "hadn't missed"]),
    G("G-B2-02", "B2", -1, "b2-u1-l2", "I wish I ___ more time to travel, but I'm always working.", ["had", "have", "would have", "will have"]),
    G("G-B2-03", "B2", 0, "b2-u2-l1", "The road is wet. It ___ rained during the night.", ["must have", "can't have", "should have", "must"]),
    G("G-B2-04", "B2", 1, "b2-u3-l1", "The company is said ___ record profits last year.", ["to have made", "that it made", "making", "to making"]),
    G("G-B2-05", "B2", -1, "b2-u3-l2", "I'm going to ___ my hair cut tomorrow.", ["have", "make", "do", "let"]),
    G("G-B2-06", "B2", 0, "b2-u4-l1", "By the time you arrive, we ___ dinner.", ["will have finished", "will finish", "are finishing", "finished"]),
    G("G-B2-07", "B2", 0, "b2-u5-l1", "___ having a headache, she went to work.", ["Despite", "Although", "However", "Despite of"]),
    G("G-B2-08", "B2", 0, "b2-u6-l1", "He denied ___ the money.", ["taking", "to take", "that take", "take"]),
    G("G-B2-09", "B2", 0, null, "My brother, ___ lives in London, is a doctor.", ["who", "that", "which", "whom"]),
    G("G-B2-10", "B2", 1, null, "I'm not used to ___ up so early.", ["getting", "get", "got", "have got"]),
    G("G-B2-11", "B2", 1, "b1-u6-l2", "I clearly remember ___ the door, but now it's open!", ["locking", "to lock", "lock", "to have lock"]),
    G("G-B2-12", "B2", 1, "b2-u1-l2", "It's high time we ___ a decision.", ["made", "make", "will make", "have made"]),
    G("G-B2-13", "B2", 1, "b2-u1-l1", "If she hadn't missed the flight, she ___ here with us now.", ["would be", "would have been", "will be", "had been"]),

    V("V-B2-01", "B2", 0, null, "The government plans to ___ taxes on sugary drinks.", ["raise", "rise", "arise", "grow"]),
    V("V-B2-02", "B2", 0, null, "Her argument was so ___ that everyone agreed with her.", ["convincing", "convinced", "conventional", "confident"]),
    V("V-B2-03", "B2", 0, "b2-u5-l2", "We need to come ___ with a solution before the deadline.", ["up", "out", "over", "across"]),
    V("V-B2-04", "B2", 0, null, "The study ___ that people who sleep less tend to eat more.", ["found", "founded", "invented", "created"]),
    V("V-B2-05", "B2", 1, "b2-u5-l2", "I can't ___ the noise from the building site any longer.", ["put up with", "put off", "put away", "put down to"]),
    V("V-B2-06", "B2", 0, null, "He's very ___. He never gives up, even when things get difficult.", ["determined", "reluctant", "indifferent", "careless"]),
    V("V-B2-07", "B2", 1, null, "The hotel was nice, but the service ___ my expectations.", ["fell short of", "came up with", "ran out of", "got over"]),
    V("V-B2-08", "B2", -1, null, "Can you ___ an eye on my bag while I go to the counter?", ["keep", "put", "hold", "take"]),

    R("R-B2-1", "B2", "The myth of multitasking",
      "Many of us are proud of our ability to multitask: answering emails during meetings, scrolling through our phones while watching television. Yet a growing body of research suggests that what we call multitasking is really \"task-switching\" — rapidly moving our attention from one activity to another — and that it comes at a cost.\nEach time we switch, the brain needs a moment to refocus. These moments are short, often less than a second, but they add up. Some researchers estimate that heavy task-switching can reduce productivity by as much as 40%. More worryingly, the people who multitask most often believe they are especially good at it, when tests show the opposite.\nNone of this means we should never do two things at once. Listening to music while running is harmless, because one of the activities is almost automatic. The problem arises when both tasks demand our conscious attention.", [
        [0, "According to the text, what really happens when we \"multitask\"?", ["We switch our attention quickly between tasks.", "We give two tasks equal attention at once.", "Our brain stops working for several seconds.", "We become better at both tasks."]],
        [0, "What is surprising about heavy multitaskers?", ["They overestimate their own ability.", "They are more productive than others.", "They prefer listening to music.", "They switch tasks less often."]],
        [1, "Doing two things at once is acceptable, the writer suggests, when ___.", ["one of them needs little thought", "both tasks are important", "it lasts less than a second", "we are proud of it"]]
      ]),
    R("R-B2-2", "B2", "Should homework be banned?",
      "Every few years, the debate returns: should schools stop giving homework? Opponents argue that young children gain little from it and that it eats into time for play, family and sleep. Supporters respond that homework teaches independence and gives parents a window into what their children are learning.\nThe evidence is more nuanced than either side admits. For primary-school pupils, studies find little link between homework and achievement. For older students, however, moderate amounts — roughly an hour or two a night — are associated with better results, although beyond that the benefits seem to disappear. Perhaps the real question, then, is not whether to set homework, but how much, and of what kind.", [
        [0, "What does the writer think about the debate?", ["Both sides oversimplify the issue.", "Homework should be banned.", "Supporters of homework are right.", "Parents should decide."]],
        [0, "According to the research mentioned, homework ___.", ["helps older students up to a point", "helps young children most", "has no effect at any age", "is more useful the more you do"]],
        [0, "\"A window into\" (paragraph 1) means ___.", ["a way of seeing", "a reason to worry about", "a break from", "a way to control"]]
      ]),

    L("L-B2-1", "B2", [["n", "Researchers have developed a new type of plastic that dissolves in seawater within a few hours. Unlike traditional plastics, which can take centuries to break down, the new material leaves no harmful particles behind. However, the team admits that it's currently too expensive to produce on a large scale, and they're now looking for industrial partners to bring the cost down."]], [
      [0, "What is special about the new plastic?", ["It breaks down quickly in seawater.", "It lasts for centuries.", "It is cheaper than normal plastic.", "It is made from seaweed."]],
      [0, "What is the main problem with it at the moment?", ["It costs too much to make in large quantities.", "It leaves harmful particles.", "Nobody wants to use it.", "It only works in fresh water."]]
    ]),
    L("L-B2-2", "B2", [["a", "So, you've been running the café for ten years now. What's the secret?"], ["b", "Honestly, I'd say it's the staff. Coffee's coffee. People can get a decent cup anywhere these days. What brings them back is being remembered: their name, their usual order. You can't put that on a menu."]], [
      [0, "According to the owner, why do customers come back?", ["They feel personally recognised.", "The coffee is the best in town.", "The prices are low.", "The menu is unusual."]]
    ]),
    L("L-B2-3", "B2", [["a", "I was going to suggest we postpone the launch until March."], ["b", "I see where you're coming from, but if we delay again, we risk losing the client altogether."], ["a", "Fair point. Let's stick to the original date, then, and bring in extra staff."]], [
      [0, "What do the speakers finally decide?", ["To keep the original launch date", "To postpone the launch until March", "To look for a new client", "To reduce the number of staff"]],
      [1, "\"I see where you're coming from\" shows that the second speaker ___.", ["understands the idea but disagrees", "completely agrees", "is confused", "wants to change the subject"]]
    ]),

    /* ============================== C1 ============================== */
    G("G-C1-01", "C1", 0, "c1-u1-l1", "Not until I got home ___ that I had lost my wallet.", ["did I realise", "I realised", "I did realise", "had I realised"]),
    G("G-C1-02", "C1", -1, "c1-u1-l2", "___ is the lack of communication that worries me.", ["It", "What", "This", "There"]),
    G("G-C1-03", "C1", -1, "c1-u3-l1", "___ in 1890, the bridge is still used by thousands of people every day.", ["Built", "Building", "Having built", "To build"]),
    G("G-C1-04", "C1", 0, null, "We ___ have taken a taxi. The hotel was only a two-minute walk away.", ["needn't", "mustn't", "couldn't", "wouldn't"]),
    G("G-C1-05", "C1", 0, "c2-u3-l2", "Had I known about the delay, I ___ an earlier flight.", ["would have booked", "would book", "had booked", "booked"]),
    G("G-C1-06", "C1", 0, null, "The proposal, ___ details are still being discussed, has received wide support.", ["whose", "which", "of which", "that"]),
    G("G-C1-07", "C1", 0, "c1-u2-l1", "It ___ that the results were not as accurate as first claimed.", ["would appear", "would appearing", "is appeared", "appears to"]),
    G("G-C1-08", "C1", 1, "c1-u1-l1", "Only after the investigation ___ the full extent of the damage become clear.", ["did", "had", "was", "has"]),
    G("G-C1-09", "C1", 1, "c2-u3-l2", "She insisted that he ___ the contract before the meeting.", ["sign", "signs", "will sign", "signing"]),
    G("G-C1-10", "C1", 1, "c1-u2-l2", "The fall in sales was largely due to ___ the product too late.", ["the company's decision to launch", "the company decided launching", "the company decide to launch", "deciding the company to launch"]),
    G("G-C1-11", "C1", 1, "c1-u1-l1", "So ___ the demand that tickets sold out in minutes.", ["great was", "was great", "great is", "great it was"]),
    G("G-C1-12", "C1", 0, "b2-u1-l2", "I'd rather you ___ anyone about this yet.", ["didn't tell", "don't tell", "won't tell", "not tell"]),

    V("V-C1-01", "C1", -1, null, "The report ___ a number of serious concerns about safety.", ["raises", "rises", "arises", "rouses"]),
    V("V-C1-02", "C1", 0, null, "Despite years of research, scientists have yet to reach a ___ on the cause.", ["consensus", "census", "consent", "consequence"]),
    V("V-C1-03", "C1", 0, null, "The minister's comments were widely ___ as an attempt to avoid responsibility.", ["perceived", "thought", "assumed", "believed"]),
    V("V-C1-04", "C1", 0, null, "Her latest novel has been ___ acclaimed by critics.", ["widely", "deeply", "strongly", "heavily"]),
    V("V-C1-05", "C1", 0, null, "The company had to ___ 200 workers when the factory closed.", ["lay off", "lay out", "lay down", "lay by"]),
    V("V-C1-06", "C1", 0, "c1-u3-l2", "Her comments ___ a heated debate on social media.", ["sparked", "lit", "fired", "burned"]),
    V("V-C1-07", "C1", 1, "c1-u3-l2", "The results were ___ inconclusive, so further research is needed.", ["largely", "hugely", "greatly", "vastly"]),
    V("V-C1-08", "C1", 1, null, "He is a man of ___ integrity; nobody has ever questioned his honesty.", ["impeccable", "impossible", "implacable", "impermeable"]),

    R("R-C1-1", "C1", "Too much choice?",
      "Conventional economic wisdom holds that more choice is always better: a shopper faced with fifty varieties of jam is, in theory, more likely to find one that perfectly matches their taste than one faced with five. Yet a now-famous experiment in a California supermarket appeared to show the opposite. Shoppers presented with a display of 24 jams were more likely to stop and taste them, but considerably less likely to buy than those who saw only six.\nThe study has been cited countless times as evidence of \"choice overload\". Later attempts to replicate it, however, have produced decidedly mixed results; one large analysis concluded that the average effect across studies was close to zero. This does not mean choice overload is a myth. Rather, it appears to depend heavily on circumstances: when options are hard to compare, when people are unsure of their preferences, or when they are under time pressure.", [
        [0, "What did the original experiment appear to show?", ["A wide selection attracted interest but discouraged buying.", "Shoppers preferred shops with more jam.", "Customers bought more when they tasted more.", "Fewer options made shoppers less interested."]],
        [0, "What is the writer's view of \"choice overload\"?", ["It is real, but only in certain conditions.", "It has been proved false.", "It explains most consumer behaviour.", "It applies mainly to food."]],
        [1, "\"Decidedly mixed results\" implies that the later studies ___.", ["clearly did not agree with each other", "all confirmed the original finding", "were poorly designed", "could not be completed"]]
      ]),
    R("R-C1-2", "C1", "Two forms of one language",
      "For most Arabic speakers, switching between two forms of the same language is so routine that it goes unnoticed. Modern Standard Arabic is the language of newspapers, formal speeches and most writing, while regional dialects dominate everyday conversation. Linguists call this situation diglossia. Far from being a handicap, some researchers argue, growing up diglossic may offer cognitive advantages similar to those reported for bilingual children, such as greater flexibility in shifting attention. Others are more cautious, pointing out that the evidence for a \"bilingual advantage\" has itself become increasingly contested, and that conclusions drawn from one population cannot simply be transferred to another.", [
        [0, "According to the text, diglossia means ___.", ["using two varieties of one language for different purposes", "speaking two unrelated languages equally well", "the gradual decline of regional dialects", "the difficulty some children have learning to read"]],
        [0, "Why are some researchers \"more cautious\"?", ["The bilingual advantage itself is now questioned.", "Diglossia causes learning problems.", "Dialects are disappearing.", "Standard Arabic is rarely used."]],
        [1, "The writer's attitude is best described as ___.", ["balanced", "enthusiastic", "dismissive", "sarcastic"]]
      ]),

    L("L-C1-1", "C1", [["n", "Now, it's tempting to assume that because two things happen together, one must cause the other. Ice-cream sales and drowning incidents, for instance, both rise in the summer, but nobody would seriously suggest that ice cream causes drowning. What's actually going on is that a third factor, hot weather, drives both. So whenever you read that X is linked to Y, the first question to ask is: what else might be going on?"]], [
      [-1, "What is the speaker's main point?", ["Two things happening together doesn't prove one causes the other.", "Eating ice cream in summer increases the risk of drowning.", "Hot weather is responsible for most accidents.", "News reports about health are usually reliable."]],
      [0, "In the example, hot weather is ___.", ["a hidden factor behind both trends", "a result of ice-cream sales", "unrelated to drowning", "a cause of drowning only"]]
    ]),
    L("L-C1-2", "C1", [["a", "I've gone through the figures, and to be frank, the projections look rather optimistic."], ["b", "Optimistic how?"], ["a", "Well, they assume we'll double our market share in a year, which, given the competition, seems a bit of a stretch."], ["b", "OK, point taken. Let's revisit the assumptions before it goes to the board."]], [
      [0, "What does the first speaker think of the projections?", ["They are unrealistic.", "They are too cautious.", "They are perfect.", "They are confusing."]],
      [1, "\"A bit of a stretch\" means ___.", ["unlikely to be achieved", "very easy to achieve", "a long period of time", "a minor detail"]]
    ]),

    /* ============================== C2 ============================== */
    G("G-C2-01", "C2", -1, "c2-u3-l2", "___ for the generous funding, the project would not exist today.", ["Were it not", "Had it not", "Should it not", "Unless it were"]),
    G("G-C2-02", "C2", 0, null, "___ I admire his talent, I can't accept his behaviour.", ["Much as", "As much", "So much as", "However much as"]),
    G("G-C2-03", "C2", -1, "c1-u1-l1", "Little ___ that his decision would change the company forever.", ["did he know", "he knew", "he did know", "knew he"]),
    G("G-C2-04", "C2", 0, null, "___ hard she tried, she couldn't remember his name.", ["However", "Whatever", "No matter", "How"]),
    G("G-C2-05", "C2", 0, null, "I'd sooner you ___ mention it to anyone.", ["didn't", "don't", "wouldn't", "not"]),
    G("G-C2-06", "C2", 0, "c1-u1-l1", "Not once ___ to apologise for the inconvenience.", ["did the company bother", "the company bothered", "has bothered the company", "bothered the company"]),
    G("G-C2-07", "C2", 1, null, "She left early ___ she miss the last bus.", ["lest", "unless", "in case of", "so that not"]),
    G("G-C2-08", "C2", 1, "c1-u1-l1", "Rarely ___ a debut novel received such universal praise.", ["has", "did", "was", "have"]),
    G("G-C2-09", "C2", 1, null, "The data, ___ it may be, is the best we have.", ["flawed as", "as flawed", "flawed though as", "however flawed as"]),

    V("V-C2-01", "C2", 0, null, "After months of talks, an agreement was reached; the ___ was that neither side got everything it wanted.", ["upshot", "outset", "offshoot", "upkeep"]),
    V("V-C2-02", "C2", 0, null, "His explanation was so ___ that nobody could follow it.", ["convoluted", "concise", "lucid", "cogent"]),
    V("V-C2-03", "C2", 1, null, "She was ___ about her plans, refusing to give any details.", ["cagey", "candid", "forthright", "garrulous"]),
    V("V-C2-04", "C2", -1, null, "The speech was full of ___ promises that he had no intention of keeping.", ["empty", "blank", "bare", "void"]),
    V("V-C2-05", "C2", -1, "c2-u1-l1", "\"Don't count your chickens before they hatch\" means ___.", ["don't assume success before it happens", "don't spend money on animals", "always plan for the worst", "never trust other people"]),
    V("V-C2-06", "C2", 0, "c2-u1-l2", "Which word has the most negative connotation?", ["scrawny", "slim", "slender", "lean"]),
    V("V-C2-07", "C2", 0, null, "The new CEO wasted no time in ___ the company's outdated practices.", ["overhauling", "overlooking", "overseeing", "overhearing"]),
    V("V-C2-08", "C2", -1, "c2-u2-l1", "Which is the most appropriate opening for a formal complaint?", ["I am writing to express my dissatisfaction with…", "I'm really not happy about…", "Just wanted to let you know that…", "I've got a bit of a problem with…"]),
    V("V-C2-09", "C2", 1, "c2-u1-l2", "His remarks, though ostensibly complimentary, were tinged with ___.", ["condescension", "condolence", "concession", "confession"]),

    R("R-C2-1", "C2", "The rehabilitation of nostalgia",
      "For much of its history, nostalgia was regarded not as a sentiment but as a disease. The term was coined in 1688 by a Swiss medical student, Johannes Hofer, to describe the debilitating homesickness he observed among soldiers serving abroad; its symptoms were said to include fainting, fever and even death. By the twentieth century the diagnosis had quietly disappeared from medical textbooks, and nostalgia had been recast as a harmless, if somewhat indulgent, longing for the past.\nRecent psychological research has gone further still, rehabilitating nostalgia as something positively beneficial. Experiments suggest that recalling meaningful past experiences can counteract loneliness, bolster self-esteem and lend a sense of continuity to people's lives. Yet it would be naive to conclude that nostalgia is an unalloyed good. Political movements have long exploited a yearning for an idealised past that, on closer inspection, never quite existed — a reminder that the comfort nostalgia offers rests partly on selective memory.", [
        [-1, "How has the understanding of nostalgia changed?", ["From an illness to a potentially helpful emotion", "From a positive feeling to a disease", "From a soldiers' term to a political slogan", "It has hardly changed"]],
        [0, "\"An unalloyed good\" is something that is ___.", ["entirely positive", "partly harmful", "mixed with metal", "hard to define"]],
        [0, "What is the writer's main reservation about nostalgia?", ["It can rely on a distorted picture of the past.", "It can still cause serious physical illness.", "It tends to make lonely people lonelier.", "It has very little scientific support."]]
      ]),
    R("R-C2-2", "C2", "A review",
      "Readers who come to Hassan's second novel expecting the restraint of his acclaimed debut are in for something of a shock. Where the first book whispered, this one declaims; where it trusted the reader, this one explains, and then explains again. There are passages of genuine brilliance — the opening chapter, set in a flooded wadi, is as fine as anything he has written — but they are buried beneath a plot so overstuffed that one begins to suspect the author did not trust his own material. It is, in short, a book one admires in parts and endures as a whole.", [
        [0, "The reviewer's overall opinion of the novel is ___.", ["mostly negative, despite some excellent sections", "enthusiastically positive, apart from a weak opening", "entirely negative, with nothing worth praising", "neutral, describing the plot without judging it"]],
        [0, "\"Where the first book whispered, this one declaims\" suggests the second novel is ___.", ["less subtle than the first", "quieter than the first", "shorter than the first", "more realistic than the first"]],
        [1, "\"Admires in parts and endures as a whole\" means the reader ___.", ["enjoys some sections but finds the whole book a struggle", "admires the book as a whole but dislikes some parts", "gives up reading it about halfway through", "finds every part of it equally hard to read"]]
      ]),

    L("L-C2-1", "C2", [["a", "So, did the board go for your proposal?"], ["b", "Well, they didn't reject it outright, put it that way."], ["a", "Ah. We'll take it under advisement?"], ["b", "Pretty much. Which, as we both know, is corporate for: don't hold your breath."]], [
      [0, "What does the second speaker imply about the proposal?", ["It is unlikely to be accepted.", "It was accepted immediately.", "It was rejected angrily.", "It will be decided tomorrow."]],
      [0, "\"Don't hold your breath\" means ___.", ["don't expect it to happen soon", "stay calm", "keep it secret", "don't speak too loudly"]]
    ]),
    L("L-C2-2", "C2", [["n", "It would be a mistake, I think, to read the decline of the handwritten letter purely as a story of loss. Yes, something has undoubtedly gone: the deliberateness, perhaps, of committing one's thoughts to paper. But we're arguably writing more than at any point in history. It's simply that the medium has changed, and with it, our tolerance for imperfection."]], [
      [0, "What is the speaker's position on the decline of handwritten letters?", ["It involves losses but shouldn't be seen only negatively.", "It is a complete disaster for how we communicate.", "It has caused people to write far less than before.", "It is a purely positive change with no real losses."]],
      [1, "According to the speaker, what has changed along with the medium?", ["How willing we are to accept mistakes in writing", "How carefully we choose our words", "How much we read", "How we feel about history"]]
    ])
  ];

  const bank = { version: "2.0.0-provisional", units };
  if (typeof module !== "undefined" && module.exports) module.exports = bank;
  else root.TQ_BANK = bank;
})(typeof window !== "undefined" ? window : globalThis);
