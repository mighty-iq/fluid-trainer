/* What the app says about itself (CONTRACTS-M4 §3, PLAN §17). Texts: CC BY-SA 4.0. {name}, {version}, {kinds} are filled in by js/ui/about.js. `played` is set by hand before a build that is meant for others: how many people have played it so far. */
globalThis.TR.about = {
  played: 2,
  parts: [
    { h: 'What this is', p: ['{name} trains the thinking you use when nothing you know fits: finding a rule, testing it, dropping it, building something that has to work. There are {kinds} kinds of puzzles, and you meet a new one every few rounds, so no trick lasts for long.', 'It is free, and there is no account. Nothing leaves this device unless you copy it.'] },
    { h: 'How to train with it', p: ['Before you tap Check, hold your answer against everything you see. Stay with a puzzle a little longer than is comfortable, and take *Show me* when you’re really stuck. Come back when you like: a day off costs nothing here.'], guide: true },
    { h: 'What is measured', p: ['Now and then you meet puzzles that nobody can practise here. One player’s count says little. Many players together can show whether practice helps with something new. You’ll find the results in this tab as soon as they say something.', 'If you are 18 or older, *Share your results* makes a file without a name. You see all of it before you copy it.', 'Most people get better at the puzzles they practise. Whether that helps with other thinking isn’t known; trainers like this have mostly not shown it. We’re trying to find out, and what we find will stand here, whatever it is.', 'If you’ll soon take a test with a psychologist, tell them that you practise puzzles like these.'] },
    { h: 'How it was made', p: ['An AI model wrote the code, the rules of the puzzles and most of the texts. Other programs check every kind of puzzle for wrong answers, second answers and shortcuts. Other AI models searched for mistakes and played as beginners.', '{played}'] },
    { h: 'Free to use and change', p: ['Code: MIT. Texts: CC BY-SA 4.0. Typeface: Recursive, SIL Open Font License. Version {version}.'] }
  ],
  chimera: 'was built by the Chimera community on Discord. Say hi, share results, suggest puzzles:'
};
