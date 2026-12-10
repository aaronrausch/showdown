/*
 * Showdown: the words in Help, with no screen code.
 * Three tabs (Problem Sets, Setup, Gameplay), each a list of sections, each a list of blocks:
 *   ['p', text]  ['list', [text]]  ['steps', [text]]  ['code', text]
 *   ['table', { head: [text], rows: [[text]] }]  ['keys', [[key, what it does]]]
 * In text, **two stars** mark a button or setting by its name on screen, and `backticks` mark something to type.
 * Works in the browser (window.ShowdownHelp) and in Node (module.exports), so a test can check it.
 */
(function (root) {
  'use strict';

  var EXAMPLE = [
    'TITLE: Long division',
    '',
    'LEVEL: Mild',
    '122 ÷ 10 | 12 R2',
    '63 ÷ 9 | 7',
    '',
    'LEVEL: Medium',
    '852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12',
    '  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.',
    '',
    'LEVEL: Spicy',
    '15,623 ÷ 124 | 125 R123',
    '  SOLUTION: 124 × 125 = 15,500. 15,623 − 15,500 = 123.'
  ].join('\n');

  var sets = {
    id: 'sets',
    title: 'Problem Sets',
    sections: [
      { title: 'What a set is', blocks: [
        ['p', 'A problem set is a list of questions sorted into heat levels: Mild, Medium, Spicy, Extra Spicy and Ghost Pepper. A level means harder within the same skill, not a grade level. A set can use any of the five.'],
        ['p', 'Each round shows one problem from every level, and each student picks the level to try. The same sets work in Climb the Ladder.'],
        ['p', 'A level needs one question for each round you plan to play. Setup shows how many each level has.']
      ] },
      { title: 'Ways to load a set', blocks: [
        ['list', [
          '**Paste** text, or cells copied from a spreadsheet, into the big box on the start screen.',
          '**Open file** opens a `.txt` or `.csv` file.',
          '**Open in editor** builds or fixes a set by hand.',
          '**AI instructions** writes a prompt for a chatbot, which writes the set.',
          '**Load example** shows a small finished set.',
          '**Recent sets** lists the last ten sets used on this computer. The × beside one takes it off the list.'
        ]],
        ['p', 'When the set has no problems, its title and the number of questions in each level show at the bottom. Press **Next** to go to Setup.']
      ] },
      { title: 'AI instructions', blocks: [
        ['steps', [
          'Press **AI instructions** on the start screen.',
          'Type the topic, or paste the text the class read. Choose the grade, the levels, how many questions per level and the kind of answers.',
          'Choose whether the set gets solutions, hints and WHY notes. A WHY note names the mistake behind a wrong option.',
          'Press **Copy prompt** and paste it into any AI chatbot.',
          'Copy the set the chatbot writes and paste it into the big box.'
        ]],
        ['p', 'Read the set before you play it. A chatbot can get an answer wrong.']
      ] },
      { title: 'The editor', blocks: [
        ['p', '**Open in editor** opens the set in the big box, or a blank set if the box is empty.'],
        ['list', [
          'Each question has a **Question** box and an **Answer** box.',
          '**More** opens the rest: wrong options (which make the question multiple choice), why someone might pick each one, a hint, a solution, a picture and the seconds for that question.',
          'The buttons at the top put × ÷ − ≤ ≥ ≠ ° or a fraction where the cursor is.',
          'The pills at the bottom add a level.',
          'Problems are listed at the top. Click one to jump to its question.',
          '**Download .txt** and **Download .csv** save the set to keep or share.',
          '**Play this set** goes to Setup.'
        ]]
      ] },
      { title: 'The text format', blocks: [
        ['code', EXAMPLE],
        ['table', { head: ['Line', 'What it does'], rows: [
          ['`TITLE:`', 'Names the set. Optional.'],
          ['`SHUFFLE: no`', 'Keeps every question\'s options in the order written. Optional.'],
          ['`LEVEL: Mild`', 'Starts a level. Use a name or a number from 1 to 5. Every question below it belongs to that level.'],
          ['`question | answer`', 'An open answer. Students write it on their boards.'],
          ['`question | answer | wrong | wrong`', 'Multiple choice. The first answer is the right one. Add 1 to 5 wrong options. The game shows them as A, B, C and mixes their order.']
        ] }],
        ['p', 'These lines go under a question and add to it. Each one is optional.'],
        ['table', { head: ['Line', 'What it does'], rows: [
          ['`SOLUTION:`', 'A worked answer, shown by **Solution** after the reveal.'],
          ['`WHY:`', 'The mistake behind each wrong option, in the same order, separated by `|`. Shown by **Mistake** after the reveal.'],
          ['`IMAGE:`', 'A picture: a web address, or a file in the `images` folder.'],
          ['`TIME: 90`', 'Seconds for this question. The round uses the longest time on screen.'],
          ['`ORDER: fixed`', 'Keeps this question\'s options as written, for "All of these".'],
          ['`HINT:`', 'A nudge. Climb the Ladder uses it. Showdown does not.']
        ] }],
        ['p', 'Blank lines and lines that start with `#` are skipped.']
      ] },
      { title: 'Writing math', blocks: [
        ['table', { head: ['Type', 'Shows'], rows: [
          ['`{3/4}`', 'A stacked fraction. Plain `3/4` stays as typed.'],
          ['`2{1/2}`', 'A mixed number.'],
          ['`10^3` or `x^{12}`', 'An exponent.'],
          ['`×` `÷` `−` `≤` `≥` `≠` `°`', 'Themselves. A `*` between two numbers shows as ×.'],
          ['`\\n`', 'A line break inside a question.'],
          ['`\\|`', 'A | inside a question or answer.']
        ] }],
        ['p', 'Numbers keep their commas, as in 1,625.']
      ] },
      { title: 'From a spreadsheet', blocks: [
        ['p', 'Use one row per question, with a header row. Select the cells in Google Sheets or Excel, copy them, and paste them into the big box. A saved `.csv` file works too.'],
        ['table', { head: ['Column', 'Holds'], rows: [
          ['Level', 'Mild to Ghost Pepper, or 1 to 5'],
          ['Question', 'The question'],
          ['Answer', 'The correct answer'],
          ['Wrong 1 to Wrong 5', 'Wrong options. Any one of them makes the question multiple choice.'],
          ['Why 1 to Why 5', 'The mistake behind each wrong option'],
          ['Hint, Solution, Image, Time, Order', 'The same as the lines above']
        ] }],
        ['p', 'Only Level, Question and Answer are needed. The columns can be in any order.']
      ] },
      { title: 'When a set has problems', blocks: [
        ['p', 'The game checks the whole set and lists every problem under the big box, such as `Line 9: this question needs an answer after the |`. Click the line number to jump to that line.'],
        ['list', [
          'A problem in red has to be fixed before **Next** works.',
          'A note in gray is only a warning. In Setup, the most common one says a level has fewer questions than the game needs. **Play anyway** still starts the game.'
        ]]
      ] }
    ]
  };

  var setup = {
    id: 'setup',
    title: 'Setup',
    sections: [
      { title: 'Players', blocks: [
        ['table', { head: ['Who\'s playing', 'How it plays'], rows: [
          ['**Teams**', '2 to 6 teams. Type a name for each, and click its color dot to change the color.'],
          ['**Class vs. game**', 'The whole class is one side. A miss gives the game points.'],
          ['**Players**', '1 to 12 players, each with a name or number. With one player, **The game plays too** gives them a side to beat.']
        ] }],
        ['p', 'The game never needs student names. Team and player names stay in this browser.']
      ] },
      { title: 'Levels', blocks: [
        ['list', [
          'Tick a level to play it. A level that is not ticked is left out of every round.',
          'The stepper beside a level sets its points, from 0 to 10. Harder levels start out worth more.',
          'The count at the right is how many questions the set has for that level.'
        ]]
      ] },
      { title: 'Rounds', blocks: [
        ['table', { head: ['Layout', 'What a round shows'], rows: [
          ['**One per level**', 'One problem from each level, side by side. **Rounds** sets how many rounds, or **All** to play until the questions run out.'],
          ['**Board**', 'Several problems from each level at once, for a longer stretch of work. **Problems per level** and **Boards** set the size, and **Number the problems** adds a number to each one.']
        ] }]
      ] },
      { title: 'Scoring', blocks: [
        ['table', { head: ['Method', 'How points are earned'], rows: [
          ['**Random pick**', 'A number is drawn and that student\'s board is checked. The side earns the points of the level that board got right.'],
          ['**Count correct**', 'You count the correct boards. **By heat** counts them level by level. **Plain count** counts every correct board the same, worth **Points each**.']
        ] }],
        ['list', [
          '**Pick** draws one seat number in each team, or one number from the whole class.',
          '**Class size** is the highest student number. With one seat per team, the seats in each team sit beside its name.',
          '**Absent today** opens a grid of numbers. Tap the ones that are out so they are never drawn.',
          '**No repeats** keeps a number from being drawn twice until everyone has had a turn.',
          '**Pick animation** sets how long the number flickers before it lands.',
          'In Class vs. game with Count correct, **Class wins the round at** sets the share of boards that must be right.',
          'In Class vs. game with Random pick, **On a miss, the game earns** 1 point or the level\'s points.'
        ]]
      ] },
      { title: 'Timer', blocks: [
        ['list', [
          '**Round time** is the time to work each round. In the Board layout it is **Board time**, in minutes.',
          '**Starts** either waits for you to press the button, or starts as soon as the problems show.',
          '**When time\'s up**, the game calls boards up. **Stop** ends the timer there. **Overtime** keeps counting, so you can see how far over the room went.'
        ]],
        ['p', 'A question\'s own `TIME:` line replaces the round time. The round uses the longest one on screen.']
      ] },
      { title: 'More settings', blocks: [
        ['list', [
          '**Question order** shuffles each level\'s questions, or asks them in the order written.',
          '**When a level runs out**, the game keeps playing with the levels that are left, or ends.',
          '**Multiple-choice options** shows A, B, C under a problem, or hides them so students work it open.',
          '**Reveal** shows every answer at once, or one level at a time.',
          '**Solutions** and **Common mistake** add buttons to a revealed problem, when the set has those notes.',
          '**Celebration** is the burst of chilis for the winner.'
        ]]
      ] },
      { title: 'This computer', blocks: [
        ['list', [
          '**Theme:** Light, Paper or Dark. Climb the Ladder uses the same choice.',
          '**Text size** makes the problems larger or smaller.',
          '**Motion: Reduced** swaps slides and bursts for quick fades.',
          '**Sound** turns the sounds on or off, with a volume slider.',
          '**Level names** gives any level your own name, such as "Warm-up" for Mild.'
        ]],
        ['p', 'Settings stay on this computer, in this browser, for next time. **Restore defaults** puts the game settings back and leaves these five alone.']
      ] }
    ]
  };

  var play = {
    id: 'play',
    title: 'Gameplay',
    sections: [
      { title: 'A round', blocks: [
        ['p', 'The large button at the top right runs the round, and its label is always the next step. Space, Enter, the right arrow or a presentation clicker press it.'],
        ['steps', [
          'The problems show, one for each level. Every student picks a level and works it on a whiteboard.',
          '**Start** runs the timer.',
          '**Boards up** stops the timer. Everyone holds up their board.',
          '**Reveal** shows the answers.',
          '**Score** opens the scoring panel. Mark the boards.',
          '**Add points** sends the points to the scoreboard.',
          '**Next round** deals new problems. After the last round it reads **Final scores**.'
        ]],
        ['p', 'The arrow left of the button steps back one step, until the points are added.']
      ] },
      { title: 'Scoring with a random pick', blocks: [
        ['list', [
          'A seat number lands under each team, or one number for the class. That student\'s board is the one that counts.',
          'Click the level the board got right, or ✗ for a miss.',
          'If that student is out of the room, press **Pick again** or P.',
          'In Class vs. game, a miss gives the game its points.'
        ]]
      ] },
      { title: 'Scoring by counting', blocks: [
        ['list', [
          'Tap a level once for each correct board. The tile shows the count.',
          'Tap the count to take one away.',
          'With **Plain count**, use − and + or type the number of correct boards.',
          'In Class vs. game, enter how many boards were right. The class wins the round when it reaches the goal.'
        ]]
      ] },
      { title: 'Scoring players', blocks: [
        ['p', 'With **Players**, each player has a row. Click the level that player got right, or ✗ for a miss. With **Plain count** there is one ✓ to click.']
      ] },
      { title: 'Solutions, mistakes and zoom', blocks: [
        ['list', [
          'After the reveal, point at a problem to show its **Solution** and **Mistake** buttons.',
          'Click a problem to zoom it to the full screen. Click again or press Esc to go back.',
          'O shows every solution and M shows every mistake note.'
        ]]
      ] },
      { title: 'The timer', blocks: [
        ['list', [
          'The pause button, or T, pauses and resumes.',
          '**+0:30**, or the + key, adds 30 seconds. After boards up it puts the room back to work.',
          'The gear turns the timer off for the rest of the game.'
        ]]
      ] },
      { title: 'The scoreboard', blocks: [
        ['list', [
          'The scoreboard runs along the bottom. The side in the lead is filled with its color.',
          'Click a side to rename it or fix its score.',
          '**Undo**, the curved arrow at the top left, takes back the last change. Ctrl + Z does the same.'
        ]]
      ] },
      { title: 'Settings, covering and stopping', blocks: [
        ['list', [
          'The **gear** opens Settings: the timer, reveal, solutions, text size, theme and sound, plus **Full screen**, **Help**, **Back to Setup** and **End game**.',
          'B or the period key covers the screen with a blank page. Press it again to come back.',
          '**End game** goes to the final scores now.',
          'A reload is safe. The start screen offers **Resume game**.'
        ]]
      ] },
      { title: 'The end of a game', blocks: [
        ['p', 'The final scores show every side, highest first. **Play again** starts a new game with the same set and settings. **New set** goes back to the start screen.'],
        ['p', 'Showdown keeps no record of the game once you leave this screen.']
      ] },
      { title: 'Keys', blocks: [
        ['keys', [
          ['Space, Enter, →, Page Down', 'The next step'],
          ['←, Page Up', 'Back one step'],
          ['1 to 5', 'While scoring: the level the board got right'],
          ['0 or X', 'While scoring: a miss'],
          ['Tab, ↑, ↓', 'While scoring: move to the next side'],
          ['P', 'Pick again'],
          ['T', 'Pause or resume the timer'],
          ['+', 'Add 30 seconds'],
          ['O', 'Show the solutions'],
          ['M', 'Show the mistake notes'],
          ['Z', 'Zoom a problem'],
          ['Ctrl + Z', 'Undo'],
          ['B or .', 'Cover the screen'],
          ['F', 'Full screen'],
          ['S', 'Settings'],
          ['?', 'Help'],
          ['Esc', 'Close what is open, or hide the scoring panel']
        ]]
      ] }
    ]
  };

  var api = { tabs: [sets, setup, play] };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ShowdownHelp = api;
})(this);
