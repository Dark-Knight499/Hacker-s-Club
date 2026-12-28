// Everything the fortune cookie knows. The page and the API both read this file.
// Same taps, same fortune: nothing here is random.
export const QUESTIONS = [
  { key: "sting", ask: "It's 31 December 2027. Which one would sting more?", options: { never: "I never tried it", flop: "I tried it and it flopped" } },
  { key: "head", ask: "The second midnight hits, your head goes to...", options: { past: "The year that just happened", next: "The year that's coming", here: "Whoever is next to me" } },
  { key: "idea", ask: "It's 2 am. A wild idea shows up. You...", options: { build: "Start making it", tell: "Text someone immediately", note: "Write it down for later", sleep: "Argue with it until you fall asleep" } },
  { key: "control", ask: "Honestly, 2026 was mostly...", options: { made: "Things I made happen", happened: "Things that happened to me", both: "A messy mix" } },
  { key: "goal", ask: "2027 should be the year you...", options: { make: "Make something real", learn: "Get properly good at something", people: "Find your people", turn: "Change direction" } },
  { key: "block", ask: "And what usually gets in the way?", options: { stupid: "Looking stupid", many: "Too many ideas", alone: "Nobody to do it with", time: "There's never time" } },
];

export const READINGS = {
  // How you treat an idea, crossed with what you're more afraid of
  type: {
    "build-never": ["The Spark", "You start before you're ready, and that's your best habit."],
    "build-flop": ["The Careful Maker", "You make things quickly and share them slowly."],
    "tell-never": ["The Instigator", "Things start because you couldn't keep quiet about them."],
    "tell-flop": ["The Sounding Board", "You think best out loud, with someone you trust."],
    "note-never": ["The Quiet Storm", "Your notes app knows things nobody else does yet."],
    "note-flop": ["The Architect", "You want to see the whole thing before you lay a brick."],
    "sleep-never": ["The Slow Burn", "You argue with your ideas, and the good ones survive."],
    "sleep-flop": ["The Realist", "You spot the hole in the plan before anyone else does."],
  },
  goal: {
    make: "You will make something in 2027 that a stranger uses.",
    learn: "By next winter, someone will ask you to teach them the thing you're bad at today.",
    people: "The people you're looking for are also wondering where everyone is.",
    turn: "The door you keep looking at isn't locked.",
  },
  block: {
    stupid: "It starts the week you let one person see it unfinished.",
    many: "It starts when you let four good ideas wait.",
    alone: "It starts with a message you've been meaning to send.",
    time: "It starts with twenty minutes you'd have lost anyway.",
  },
  plan: {
    stupid: ["If I'm hiding something because it isn't ready,", "then I'll show it to one person that same day."],
    many: ["If a shiny new idea shows up,", "then I'll write it down and go back to the one I picked."],
    alone: ["If I've been stuck on it alone for two days,", "then I'll message one person before I try again."],
    time: ["If I hear myself say \"I'm too busy this week\",", "then I'll do the twenty-minute version today."],
  },
  sting: {
    never: "Missing out scares you more than failing. Psychologists call that a promotion focus: you steer by what you could gain.",
    flop: "A flop would sting more than a miss. Psychologists call that a prevention focus: you steer by what could go wrong. It makes you thorough, and sometimes late.",
  },
  head: {
    past: "At midnight you look back first. So your plan is about one next step, not a whole new you.",
    next: "At midnight you're already in the future. So your plan is something you can do this week, while it's still exciting.",
    here: "At midnight you look at whoever is next to you. So tell that person your plan. You'll take it more seriously.",
  },
  control: {
    made: "You feel you made 2026 happen. That sense of being in charge is worth using early in January.",
    happened: "2026 happened to you more than you'd like. That's why your plan is tiny: small things you control come first.",
    both: "2026 was half you, half luck. Your plan only covers the half that's yours.",
  },
};
export const KEYS = QUESTIONS.map(q => q.key);
