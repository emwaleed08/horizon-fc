/*
  Content for "A Morning as a Lending Manager".
  Every person, farm, loan, date and number in the game is FICTIONAL.
  Quotes are verbatim from the team's de-identified interviews (P1–P3).
  Journey-map stages and feelings come from the team's journey map.
  Edit wording here; app.js holds only logic.
*/
window.WW = {
  storageKey: "hfc-wallwalk-morning-manager-v1",

  levels: [
    { id: "prepare",     n: 1, short: "Prepare",     stage: "Check-in preparation" },
    { id: "team",        n: 2, short: "Find team",   stage: "Team loan identification" },
    { id: "spot",        n: 3, short: "Spot",        stage: "Priority loan identification" },
    { id: "investigate", n: 4, short: "Investigate", stage: "Delay analysis" },
    { id: "checkin",     n: 5, short: "Check-in",    stage: "Review and follow-up" }
  ],

  /* Journey map: how real managers felt at each stage (team's interpretation) */
  realFeelings: {
    prepare:     { label: "Focused",       note: "They open the dashboard before every check-in, with a clear purpose." },
    team:        { label: "Frustrated",    note: "The dashboard opens on the whole company, so they filter down to their own people each time." },
    spot:        { label: "Overwhelmed",   note: "Lots of numbers and colours; a percentage built on very few loans can look worse than it is." },
    investigate: { label: "Mixed",         note: "They often open the full loan system to learn why a loan is stuck, and key dates can be hard to find." },
    checkin:     { label: "Not yet known", note: "We have not researched this stage enough. Your view helps here." }
  },

  feelings: [
    { id: "easy", icon: "🙂", label: "Easy" },
    { id: "okay", icon: "😐", label: "Okay" },
    { id: "frustrating", icon: "😣", label: "Frustrating" },
    { id: "overwhelming", icon: "😵", label: "Overwhelming" },
    { id: "unsure", icon: "🤔", label: "Unsure" }
  ],

  /* Level 2 — the whole company */
  myTeam: ["Priya N.", "Leo F.", "Marcus B.", "Dana K.", "Sam W."],
  others: [
    "Avery L.", "Ben T.", "Carla M.", "Devon R.", "Elena S.", "Felix H.", "Grace O.", "Hugo P.",
    "Iris D.", "Jamal K.", "Kara V.", "Liam C.", "Maya J.", "Noah E.", "Olga B.", "Pedro A.",
    "Quinn Y.", "Rosa G.", "Sean M.", "Tara W.", "Uma R.", "Victor N.", "Wendy F.", "Xavier L.",
    "Yara T.", "Zane H.", "Abby C.", "Brody S.", "Cleo P.", "Dante V.", "Erin K.", "Farah Z.",
    "Gavin D.", "Hana I.", "Ivan O.", "Jade M.", "Kofi A.", "Lena W.", "Milo R.", "Nina S.",
    "Omar F.", "Paige L.", "Reid T."
  ],

  /* Loan steps shown in the dashboard (Level 3), in order. Each loan's "step" below must match one of these.
     TODO: confirm these names against the team's source material (Loan Tracker walkthroughs). */
  loanStages: ["Applied", "Bank review", "Approved", "Ready to close"],

  /* Level 3 — Sam's loans. light: green | yellow | red */
  loans: [
    { id: "greenfield", farm: "Greenfield Hay",        what: "Tractor loan",          step: "Approved",     light: "green",  days: "3 days" },
    { id: "millbrook",  farm: "Millbrook Orchards",    what: "Cold-storage barn",     step: "Ready to close", light: "red",  days: "61 days (usually 15)" },
    { id: "oakhollow",  farm: "Oak Hollow Vineyard",   what: "Operating line",        step: "Bank review",  light: "green",  days: "4 days" },
    { id: "calder",     farm: "Calder Creek Cattle",   what: "Pasture land at auction",step: "Bank review",  light: "red",    days: "Closing date earlier than the usual 30 days", rush: true },
    { id: "pine",       farm: "Pine Ridge Beef",       what: "Livestock purchase",    step: "Ready to close", light: "yellow", days: "13 days (usually 15)" },
    { id: "tworivers",  farm: "Two Rivers Grain",      what: "Expansion idea",        step: "Bank review",  light: "red",    days: "19 days (usually 10)" },
    { id: "larkspur",   farm: "Larkspur Dairy",        what: "Barn repair",           step: "Applied",      light: "green",  days: "1 day" },
    { id: "hollis",     farm: "Hollis Family Poultry", what: "Poultry house equipment", step: "Bank review", light: "red",   days: "22 days (usually 10)" }
  ],

  /* Level 4 — what is really behind each red loan */
  cases: {
    millbrook: {
      history: ["Day 9 · Loan approved", "Day 14 · Customer: county building permit still pending", "Day 58 · Sam: permit expected in 3 weeks"],
      truth: "valid", reveal: "Waiting on a county permit. Nothing Sam can speed up."
    },
    calder: {
      history: ["Day 1 · Sam flagged this as a RUSH", "Day 1 · Reason: auction contract says close within 2 weeks", "Day 4 · Bank review moved it up the queue"],
      truth: "valid", reveal: "A rush, flagged properly from day one. The red light can't tell you that."
    },
    tworivers: {
      history: ["Day 1 · Request type: just exploring numbers, not a loan yet", "Day 2 · Sam: customer thinking about expanding next year"],
      truth: "valid", reveal: "Not a real loan request. It still counts against Sam's score."
    },
    hollis: {
      history: ["Day 4 · Bank review asked Sam for an updated balance sheet", "Day 22 · No reply logged"],
      truth: "sam", reveal: "Waiting on Sam. This is the one worth a conversation."
    }
  },

  /* Level 5 — chat with Sam (fictional) */
  chat: [
    {
      prompt: "Sam joins the call. How do you open?",
      options: [
        { id: "score", mood: "neutral", say: "Your score is 50% this month. What happened?", reply: "Honestly, most of those reds aren't stuck on me. One's waiting on a permit, one's an auction rush I flagged, and one isn't even a real loan yet." },
        { id: "hollis", mood: "sheepish", say: "Let's start with Hollis Poultry. It's been in review 22 days.", reply: "Yeah… the bank asked me for a balance sheet and I haven't sent it. That one's on me." },
        { id: "week", mood: "sheepish", say: "How's your week been? Anything blocking you?", reply: "The auction rush ate most of my week, so Hollis slipped. I need to get that balance sheet over." }
      ]
    },
    {
      prompt: "What do you agree on?",
      options: [
        { id: "deadline", mood: "happy", say: "Let's get the Hollis balance sheet sent by Friday.", reply: "Deal. I'll send it today." },
        { id: "dates", mood: "happy", say: "Can you update the close date on Millbrook so the report is accurate?", reply: "Sure, I'll reset it to after the permit hearing." },
        { id: "count", mood: "happy", say: "Two Rivers shouldn't count against you. I'll raise that.", reply: "Thanks. That one's been dragging my number down for weeks." }
      ]
    }
  ],

  /* Quotes shown after each level (verbatim, de-identified) */
  quotes: {
    prepare: { text: "before I get on those calls with anybody, I'm usually opening up that report", who: "P1, agricultural lending manager" },
    team: { text: "I don't need to see everybody", who: "P2, agricultural lending manager" },
    spot: { text: "usually what I'm looking for is sort of the red boxes in general.", who: "P1, agricultural lending manager" },
    investigate: { text: "why has this been sitting there for 90 days? There's probably a good reason for it.", who: "P1, agricultural lending manager" },
    checkin: { text: "Every month, this is getting updated in our check-in OneNote.", who: "P3, agricultural lending manager" }
  },

  perspectives: [
    { id: "student", label: "Student" },
    { id: "professor", label: "Professor" },
    { id: "hfc-lending", label: "Horizon — lending role" },
    { id: "hfc-other", label: "Horizon — other role" },
    { id: "other", label: "Other" }
  ],
  feedbackKinds: [
    { id: "reaction_or_idea", label: "My reaction or an idea" },
    { id: "firsthand_example", label: "Something from my own lending work" },
    { id: "question", label: "A question for the team" }
  ],

  summary: [
    { kind: "Seen in the dashboard", text: "Green, yellow and red lights for each loan step, a rush flag, and a one-click link to the full loan history." },
    { kind: "Managers told us", text: "They prepare every check-in with it, filter to their own team each time, and dig into history because a red light doesn't say why." },
    { kind: "Works well", text: "All 4 managers in our survey found the colours and rush flags clear. One manager estimated the history link saves about 2 minutes per loan." },
    { kind: "Our interpretation", text: "A red light shows that a loan is late, not why. The reason lives in history logs and conversations." }
  ]
};
