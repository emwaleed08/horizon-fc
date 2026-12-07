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
    { id: "spot",        n: 3, short: "Pick loans",  stage: "Priority loan identification" },
    { id: "investigate", n: 4, short: "Investigate", stage: "Delay analysis" },
    { id: "checkin",     n: 5, short: "Check-in",    stage: "Review and follow-up" }
  ],

  /* Journey map: how real managers felt at each stage (team's interpretation) */
  /* One specific spot on our Wall-Walk wall per level, taken from the team's research folder
     (persona, affinity diagram, journey map, sequence model). Quoted text is verbatim from those models. */
  wallModels: { journey: "Journey map", sequence: "Sequence model", sequenceStep: "Sequence model", affinity: "Affinity diagram", affinityQ: "Affinity diagram", persona: "Persona" },
  wallLinks: { prepare: "persona", team: "affinity", spot: ["journey", "affinityQ"], investigate: "sequence", checkin: "sequenceStep" },
  wallSections: {
    prepare: { label: "Dashboard habits", note: "what managers do routinely", quote: "Opens the dashboard before check-ins" },
    team: { label: "Core issue", note: "“I need to reach my team’s loans without sorting through everyone else’s.”" },
    spot: [{ row: "pain", stage: 3, label: "Stage 3 · Pain points", quote: "Percentages based on very few loans can make performance look more concerning than it is" },
           { quote: "Especially if you have a small sample, it can kind of skew things", gloss: "mislead you", who: "P2, on a yellow interview note" }],
    investigate: { label: "Breakdown 03", note: "what gets in the way at this step", quote: "Red shows lateness, not the cause" },
    checkin: { label: "Step 06", note: "Hold check-in, log it", quote: "Ask why; notes in OneNote" }
  },

  /* Feelings on the journey map's Emotions row (the team's interpretation). Visitors pick from the same words. */
  /* The feeling question for each level asks about the same task real managers described,
     so a visitor's answer can be compared with theirs on the journey map. */
  feelQuestions: {
    prepare: "Getting ready for the check-in, I felt…",
    team: "Finding my team’s loans, I felt…",
    spot: "Reading Sam’s loans and score, I felt…",
    investigate: "Finding out why loans were late, I felt…",
    checkin: "In the check-in with Sam, I felt…"
  },

  realFeelings: {
    prepare:     { id: "focused",     icon: "🙂", label: "Focused",       note: "They open the dashboard before every check-in, with a clear purpose." },
    team:        { id: "frustrated",  icon: "😣", label: "Frustrated",    note: "The dashboard opens on the whole association, so they filter down to their own people each time." },
    spot:        { id: "overwhelmed", icon: "😵", label: "Overwhelmed",   note: "Lots of numbers and colours; a percentage built on very few loans can look worse than it is." },
    investigate: { id: "mixed",       icon: "🤨", label: "Mixed",         note: "They often open the full loan system to learn why a loan is stuck, and key dates can be hard to find." },
    checkin:     { id: null,          icon: "❓", label: "Not yet known", note: "We have not researched this stage enough yet." }
  },

  feelings: [
    { id: "focused", icon: "🙂", label: "Focused" },
    { id: "frustrated", icon: "😣", label: "Frustrated" },
    { id: "overwhelmed", icon: "😵", label: "Overwhelmed" },
    { id: "mixed", icon: "🤨", label: "Mixed" },
    { id: "unsure", icon: "🤔", label: "Unsure" }
  ],

  /* Level 2 — the whole company. Like the real dashboard, it has a "Lending manager" filter
     and a long "Lender" (loan officer) filter. All names are fictional. */
  me: "Jordan P.",
  managers: [
    "Aaron K.", "Alex M.", "Bailey T.", "Beth L.", "Carlos V.", "Casey R.", "Diane W.", "Eric H.", "Fiona G.",
    "Glen B.", "Harriet C.", "Ian F.", "Jen O.", "Jordan P.", "Kevin N.", "Laura E.", "Mark J.", "Morgan D.",
    "Nora Q.", "Owen Z.", "Patty A.", "Riley S.", "Rob Y.", "Sara U.", "Tom I."
  ],
  myTeam: ["Priya N.", "Leo F.", "Marcus B.", "Dana K.", "Sam W."],
  others: [
    "Abby C.", "Adele A.", "Aiden H.", "Alma R.", "Amir B.", "Anya J.", "Arlo S.", "Asha C.", "Avery L.", "Beau K.",
    "Ben T.", "Bianca T.", "Blair D.", "Brody S.", "Caleb L.", "Cara V.", "Carla M.", "Cleo P.", "Cyrus E.", "Daisy M.",
    "Dante V.", "Darius W.", "Delia F.", "Devon R.", "Eden N.", "Elena S.", "Eli Y.", "Elsa G.", "Emil P.", "Enzo A.",
    "Erin K.", "Esme H.", "Ezra R.", "Farah Z.", "Faye B.", "Felix H.", "Finn J.", "Flora S.", "Gavin D.", "Gemma C.",
    "Gia K.", "Grace O.", "Gus T.", "Hana I.", "Hazel D.", "Heidi L.", "Hiro V.", "Hugo P.", "Ines E.", "Iris D.",
    "Isla M.", "Ivan O.", "Ivy W.", "Jace F.", "Jade M.", "Jamal K.", "Jonah N.", "June Y.", "Kai G.", "Kara V.",
    "Kian P.", "Kofi A.", "Lana A.", "Lars H.", "Leah R.", "Lena W.", "Liam C.", "Luca B.", "Lyle J.", "Mara S.",
    "Mateo C.", "Maya J.", "Milo R.", "Mina K.", "Nadia T.", "Nell D.", "Nico L.", "Nina S.", "Noah E.", "Odin V.",
    "Olga B.", "Omar F.", "Opal E.", "Orla M.", "Otto W.", "Paige L.", "Pedro A.", "Pia F.", "Piper N.", "Quinn Y.",
    "Rae Y.", "Reid T.", "Remy G.", "Rhea P.", "Rory A.", "Rosa G.", "Ruby H.", "Sadie R.", "Saul B.", "Sean M.",
    "Selma J.", "Silas S.", "Sofia C.", "Talia K.", "Tara W.", "Tess D.", "Theo T.", "Toby L.", "Uma R.", "Una V.",
    "Victor N.", "Wendy F.", "Xavier L.", "Yara T.", "Zane H."
  ],

  /* Loan steps shown in the dashboard (Level 3), in order. Each loan's "step" below must match one of these.
     TODO: confirm these names against the team's source material (Loan Tracker walkthroughs). */
  /* Column names follow the real Loan Tracker (P1's screen recording). Day counts are fictional. */
  loanStages: ["Application submitted", "Underwriting", "Loan decision", "Ready for closing"],

  /* Level 3 — Sam's loans, shown like the real tracker: days spent in each step, coloured per cell.
     light = the loan's overall colour (green | yellow | red); cells = [days, colour] for each step reached. */
  loans: [
    { id: "greenfield", farm: "Greenfield Hay",        what: "Tractor loan",            step: "Loan decision",     light: "green",  cells: [[0, "green"], [4, "green"], [3, "green"]] },
    { id: "millbrook",  farm: "Millbrook Orchards",    what: "Cold-storage barn",       step: "Ready for closing", light: "red",    cells: [[1, "green"], [6, "green"], [2, "green"], [61, "red"]] },
    { id: "oakhollow",  farm: "Oak Hollow Vineyard",   what: "Operating line",          step: "Underwriting",      light: "green",  cells: [[0, "green"], [4, "green"]] },
    { id: "calder",     farm: "Calder Creek Cattle",   what: "Pasture land at auction", step: "Underwriting",      light: "red",    cells: [[0, "green"], [4, "red"]], rush: true },
    { id: "pine",       farm: "Pine Ridge Beef",       what: "Livestock purchase",      step: "Ready for closing", light: "yellow", cells: [[1, "green"], [5, "green"], [1, "green"], [13, "yellow"]] },
    { id: "tworivers",  farm: "Two Rivers Grain",      what: "Expansion idea",          step: "Underwriting",      light: "red",    cells: [[2, "yellow"], [19, "red"]] },
    { id: "larkspur",   farm: "Larkspur Dairy",        what: "Barn repair",             step: "Application submitted", light: "green", cells: [[1, "green"]] },
    { id: "hollis",     farm: "Hollis Family Poultry", what: "Poultry house equipment", step: "Underwriting",      light: "red",    cells: [[0, "green"], [22, "red"]] }
  ],

  /* Level 4 — what is really behind each red loan */
  cases: {
    millbrook: {
      history: ["Day 9 · Bank: approved the loan", "Day 14 · Customer: waiting on a county permit", "Day 58 · Sam: county says 3 more weeks"],
      truth: "valid", reveal: "Waiting on a county permit. Nothing Sam can speed up."
    },
    calder: {
      history: ["Day 1 · Sam: flagged it as a RUSH", "Day 1 · Sam: auction says close within 2 weeks", "Day 4 · Bank: put it first in line"],
      truth: "valid", reveal: "A rush, flagged properly from day one."
    },
    tworivers: {
      history: ["Day 1 · Sam: customer is just exploring, not applying yet", "Day 2 · Sam: customer may expand next year"],
      truth: "valid", reveal: "Not a real loan request. It still counts against Sam's score."
    },
    hollis: {
      history: ["Day 4 · Bank: asked Sam for the customer’s balance sheet", "Day 22 · Sam: no reply yet"],
      truth: "sam", reveal: "Waiting on Sam. This is the one worth a conversation."
    }
  },

  /* Level 5 — chat with Sam (fictional) */
  chat: [
    {
      prompt: "How do you start?",
      options: [
        { id: "score", mood: "neutral", say: "Your score is 50% this month. What happened?", reply: "Most of those reds aren't on me: a permit wait, an auction rush I flagged, and one that isn't a real loan yet." },
        { id: "hollis", mood: "sheepish", say: "Let’s start with Hollis Poultry: 22 days in review.", reply: "Yeah… the bank asked me for a balance sheet. I haven't sent it. That one's on me." },
        { id: "week", mood: "sheepish", say: "How's your week been? Anything blocking you?", reply: "The auction rush ate my week, so Hollis slipped. I still owe the bank a balance sheet." }
      ]
    },
    {
      prompt: "Pick one next step to agree with Sam:",
      options: [
        { id: "deadline", mood: "happy", say: "Hollis: send the bank the balance sheet by Friday.", reply: "Deal. I'll send it today." },
        { id: "dates", mood: "happy", say: "Millbrook: move its close date to after the permit, so it stops showing red.", reply: "Sure, I'll move it to after the permit comes through." },
        { id: "count", mood: "happy", say: "Two Rivers: it’s not a real loan yet. I’ll ask to take it off your score.", reply: "Thanks. That one's been dragging my number down for weeks." }
      ]
    }
  ],

  /* Quotes shown after each level (verbatim, de-identified) */
  quotes: {
    prepare: { text: "before I get on those calls with anybody, I'm usually opening up that report", who: "P1, agricultural lending manager",
      gloss: "the dashboard" }, // gloss: our clarification, shown in [brackets] after the verbatim quote
    team: { text: "I don't need to see everybody", who: "P2, agricultural lending manager" },
    spot: { text: "usually what I'm looking for is sort of the red boxes in general.", red: "red boxes", who: "P1, agricultural lending manager" },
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
