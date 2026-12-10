/*
 * Showdown: the words in Help, with no screen code.
 * Three tabs (Problem Sets, Setup, Gameplay), each a list of sections, each a list of blocks:
 *   ["p", text]  ["list", [text]]  ["steps", [text]]  ["code", text]
 *   ["table", { head: [text], rows: [[text]] }]  ["keys", [[key, what it does]]]
 * In text, **two stars** mark a button or setting by its name on screen, and `backticks` mark something to type.
 * Works in the browser (window.ShowdownHelp) and in Node (module.exports), so a test can check it.
 *
 * Voice: plain and neutral. Complete sentences that say what a thing does and, where it helps, why.
 * No jokes, no drama, no chatty asides, and no clipped fragments or label-style shorthand.
 */
(function (root) {
  "use strict";

  var EXAMPLE = [
    "TITLE: Long division",
    "",
    "LEVEL: Mild",
    "122 ÷ 10 | 12 R2",
    "63 ÷ 9 | 7",
    "",
    "LEVEL: Medium",
    "852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12",
    "  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.",
    "",
    "LEVEL: Spicy",
    "15,623 ÷ 124 | 125 R123",
    "  SOLUTION: 124 × 125 = 15,500. 15,623 − 15,500 = 123."
  ].join("\n");

  var sets = {
    id: "sets",
    title: "Problem Sets",
    sections: [
      { title: "What a set is", blocks: [
        ["p", "A problem set is a list of questions for one lesson, sorted by difficulty. The levels are named after chili heat: Mild, Medium, Spicy, Extra Spicy and Ghost Pepper."],
        ["p", "The levels are not grade levels. They are the same skill at increasing difficulty. In a long division set, a Mild question might be 63 ÷ 9 and a Spicy question might be 15,623 ÷ 124. A set does not need all five levels. The example set uses three."],
        ["p", "Each round shows one problem from each level, and each student chooses which one to answer. A level therefore needs one question for every round you plan to play. Ten rounds need ten Mild questions, ten Medium questions, and so on. Setup shows how many questions each level has."],
        ["p", "A set made for this game also works in Climb the Ladder."]
      ] },
      { title: "Loading a set", blocks: [
        ["p", "A set is loaded on the first screen. You can paste a set into the large box, either as text or as cells copied from a spreadsheet. The buttons on the right are other ways to load one."],
        ["list", [
          "**Open file** opens a `.txt` or `.csv` file from your computer.",
          "**Open in editor** opens a page where you type questions into boxes.",
          "**AI instructions** writes a prompt that you can give to a chatbot, so that the chatbot writes the set.",
          "**Load example** loads a small finished set. It is useful for trying the game."
        ]],
        ["p", "**Recent sets** lists the last ten sets used on this computer. Click a set to load it again. The × beside a set removes it from the list."],
        ["p", "When the set has no errors, its title and the number of questions in each level appear at the bottom of the screen. Press **Next** to go to Setup."]
      ] },
      { title: "Using a chatbot to write a set", blocks: [
        ["p", "A chatbot can write a first draft of a set. The game does not connect to any AI. It writes the prompt for you, so that the chatbot's reply is in a format the game can read."],
        ["steps", [
          "Press **AI instructions** on the start screen.",
          "Type the topic, or paste the passage the class read. Then choose the grade, the levels, the number of questions in each level, and whether the answers are open or multiple choice.",
          "Choose whether to ask for solutions, hints and WHY notes. A WHY note names the mistake behind a wrong option, and the **Mistake** button shows it after the reveal.",
          "Press **Copy prompt** and paste the prompt into a chatbot.",
          "Copy the chatbot's reply and paste it into the large box."
        ]],
        ["p", "Read the set before using it with students. Chatbots sometimes make arithmetic mistakes, so it is worth checking the answers."]
      ] },
      { title: "The editor", blocks: [
        ["p", "The editor is a page for writing a new set or correcting an existing one. **Open in editor** opens the set that is in the large box. If the box is empty, it opens a blank set with one row each in Mild, Medium and Spicy."],
        ["p", "Each question is a row with a **Question** box and an **Answer** box. An open question needs only those two. **More** opens the rest of the row, where you can add wrong options. Adding a wrong option makes the question multiple choice. Beside each wrong option there is a box for the mistake that leads to it. The same area has boxes for a hint, a worked solution, a picture and a time limit for that question."],
        ["list", [
          "The buttons at the top insert × ÷ − ≤ ≥ ≠ ° or a fraction at the cursor.",
          "**Add question** adds a row at the end of a level. The pills at the bottom of the page add a level the set does not have yet.",
          "Problems with a question are listed at the top of the page. Click a message to go to that row.",
          "**Download .txt** and **Download .csv** save the set as a file, which you can keep or share."
        ]],
        ["p", "**Play this set** goes to Setup. **Back** returns to the start screen and does not keep your changes, so download the set first if you want to keep it."]
      ] },
      { title: "Writing a set as text", blocks: [
        ["p", "A set can also be typed in any plain text program. Here is an example."],
        ["code", EXAMPLE],
        ["p", "The title is optional. Each `LEVEL:` line starts a level, and each line under it is one question. A question line has the question, then a `|`, then the answer."],
        ["table", { head: ["Line", "What it does"], rows: [
          ["`TITLE:`", "The name of the set. It can be left out."],
          ["`SHUFFLE: no`", "The game normally mixes the order of the options. This line keeps them in the order you wrote them."],
          ["`LEVEL: Mild`", "Starts a level. You can use the name or a number from 1 to 5. The questions below it belong to that level until the next `LEVEL:` line."],
          ["`question | answer`", "An open question. Students write the answer on their boards."],
          ["`question | answer | wrong | wrong`", "A multiple-choice question. Write the right answer first, followed by 1 to 5 wrong answers. On screen they are labeled A, B, C and so on, in a mixed order, and students write the letter."]
        ] }],
        ["p", "A question can have extra lines under it. All of them are optional, and they can be indented to make the set easier to read."],
        ["table", { head: ["Line", "What it does"], rows: [
          ["`SOLUTION:`", "The worked answer. The **Solution** button shows it after the reveal."],
          ["`WHY:`", "The mistake behind each wrong option, in the same order as the options and separated by `|`. The **Mistake** button shows it after the reveal."],
          ["`IMAGE:`", "A picture shown with the question. Use a web address, or the name of a file in the `images` folder."],
          ["`TIME: 90`", "The number of seconds this question needs. When the problems on screen have different times, the round uses the longest one."],
          ["`ORDER: fixed`", "Keeps the options for this question in the order you wrote them. This is needed for an option such as \"All of these\"."],
          ["`HINT:`", "A hint for the question. Climb the Ladder uses it. Showdown does not, and the line can stay in the set."]
        ] }],
        ["p", "Blank lines are ignored. Lines that start with `#` are also ignored, so they can be used for notes."]
      ] },
      { title: "Writing math", blocks: [
        ["p", "Most math can be typed as you would normally write it. The table shows the cases that need special typing."],
        ["table", { head: ["Type", "What is shown"], rows: [
          ["`{3/4}`", "A stacked fraction. A plain `3/4` is not changed, so dates and ratios are not turned into fractions."],
          ["`2{1/2}`", "A mixed number."],
          ["`10^3` or `x^{12}`", "An exponent. Use braces when the exponent is more than plain digits."],
          ["`×` `÷` `−` `≤` `≥` `≠` `°`", "The symbol as typed. A `*` between two numbers is shown as ×."],
          ["`\\n`", "A new line inside a question."],
          ["`\\|`", "A | character inside a question or an answer."]
        ] }],
        ["p", "Commas in large numbers are not changed. 1,625 is shown as 1,625."]
      ] },
      { title: "Using a spreadsheet", blocks: [
        ["p", "A set can be kept in Google Sheets or Excel. Use a header row and put one question on each row. Select the cells, copy them, and paste them into the large box. You can also save the sheet as a `.csv` file and open that file."],
        ["table", { head: ["Column", "What goes in it"], rows: [
          ["Level", "Mild through Ghost Pepper, or a number from 1 to 5"],
          ["Question", "The question"],
          ["Answer", "The right answer"],
          ["Wrong 1 to Wrong 5", "Wrong options. A question with at least one wrong option is multiple choice."],
          ["Why 1 to Why 5", "The mistake behind each wrong option"],
          ["Hint, Solution, Image, Time, Order", "The same as the extra lines described above"]
        ] }],
        ["p", "Only the Level, Question and Answer columns are required. The other columns can be left out, and the columns can be in any order."]
      ] },
      { title: "Problems with a set", blocks: [
        ["p", "The game checks the whole set before a game can start. Each problem it finds is listed under the large box with a line number, for example `Line 9: this question needs an answer after the |`. Click the line number to move the cursor to that line."],
        ["p", "There are two kinds of message. Red messages are errors, and **Next** stays off until they are fixed. Gray messages are warnings. The most common warning appears in Setup and says that a level has fewer questions than the game needs. **Play anyway** starts the game, and a setting in Setup controls what happens when that level has no questions left."]
      ] }
    ]
  };

  var setup = {
    id: "setup",
    title: "Setup",
    sections: [
      { title: "Who's playing", blocks: [
        ["p", "The first setting in Setup is who earns the points."],
        ["table", { head: ["Who's playing", "How it works"], rows: [
          ["**Teams**", "From 2 to 6 teams. Type a name for each team. Click the colored dot beside a name to change the team's color."],
          ["**Class vs. game**", "The whole class plays as one side against the game. The game earns points when the class misses."],
          ["**Players**", "Up to 12 players, each with a name or a number. When there is one player, **The game plays too** adds the game as an opponent."]
        ] }],
        ["p", "The game does not need student names. The team and player names you type are kept in this browser and are not sent anywhere."]
      ] },
      { title: "Levels and points", blocks: [
        ["p", "Each level in the set has a row. Tick a level to include it. A level that is not ticked is left out of every round."],
        ["p", "The stepper beside a level sets its points, from 0 to 10. Harder levels start with more points, so a student who answers a harder problem correctly earns more. The number on the right is how many questions the set has for that level."]
      ] },
      { title: "Rounds", blocks: [
        ["p", "**Layout** sets how many problems are shown at once."],
        ["table", { head: ["Layout", "What a round shows"], rows: [
          ["**One per level**", "One problem from each level, side by side. **Rounds** sets the number of rounds. **All** continues until the questions are used up."],
          ["**Board**", "Several problems from each level at the same time, for a longer period of work. **Problems per level** and **Boards** set the size. **Number the problems** adds a number to each problem, so students can say which one they answered."]
        ] }]
      ] },
      { title: "Scoring", blocks: [
        ["p", "There are two scoring methods. They differ in how many boards you check each round."],
        ["table", { head: ["Method", "How points are earned"], rows: [
          ["**Random pick**", "The game picks a number and you check that student's board. The student's side earns the points for the level they answered correctly. Only one board is checked for each side, and students do not know in advance who will be picked."],
          ["**Count correct**", "You count the boards that are correct. **By heat** counts them for each level. **Plain count** counts every correct board the same, at the value set in **Points each**."]
        ] }],
        ["p", "The remaining settings in this section depend on those choices, so only some of them are shown at one time."],
        ["list", [
          "**Pick** chooses between one seat number in each team and one number from the whole class.",
          "**Class size** is the highest student number in the class. When one seat is picked in each team, the number of seats in a team is shown beside its name.",
          "**Absent today** opens a grid of numbers. The numbers you tap there are not picked.",
          "**No repeats** means a number is not picked a second time until every number has been picked once.",
          "**Pick animation** sets how long the number changes before it stops.",
          "In Class vs. game with Count correct, **Class wins the round at** is the share of boards that must be correct.",
          "In Class vs. game with Random pick, **On a miss, the game earns** is either 1 point or the points of the level that was missed."
        ]]
      ] },
      { title: "The timer", blocks: [
        ["p", "**Round time** is the time students have to work in each round. In the Board layout it is called **Board time** and is set in minutes."],
        ["p", "**Starts** sets whether the timer waits for you to press the button or starts when the problems appear. **When time's up** has two choices, and both call boards up. With **Stop**, the timer ends. With **Overtime**, it keeps counting so you can see how much extra time was used."],
        ["p", "A question with a `TIME:` line in the set uses that time in place of the round time. When several problems on screen have one, the round uses the longest."]
      ] },
      { title: "More settings", blocks: [
        ["p", "These settings are under **More settings** at the bottom of Setup."],
        ["list", [
          "**Question order** either shuffles the questions in each level or asks them in the order they were written.",
          "**When a level runs out** sets whether the game continues with the levels that still have questions, or ends.",
          "**Multiple-choice options** shows A, B, C under a problem. Hide them if you want students to solve the problem without seeing the choices.",
          "**Reveal** shows all the answers together or one level at a time.",
          "**Solutions** and **Common mistake** add buttons to a revealed problem, when the set has those notes.",
          "**Celebration** is the burst of chilis shown for the winner."
        ]]
      ] },
      { title: "This computer", blocks: [
        ["p", "These settings are also under **More settings**."],
        ["list", [
          "**Theme** sets the colors to Light, Paper or Dark. Climb the Ladder uses the same choice.",
          "**Text size** makes the problems larger or smaller.",
          "**Motion** set to Reduced replaces the slides and bursts with short fades.",
          "**Sound** turns the sounds on or off. The slider beside it sets the volume.",
          "**Level names** lets you give a level a different name. For example, Mild could be renamed \"Warm-up\"."
        ]],
        ["p", "Settings are saved in this browser on this computer, so they are still there the next time you open the game. **Restore defaults** returns the game settings to their original values and does not change the five settings in this section."]
      ] }
    ]
  };

  var play = {
    id: "play",
    title: "Gameplay",
    sections: [
      { title: "The steps of a round", blocks: [
        ["p", "A round is run with the large button at the top right. Its label shows the next step. Space, Enter, the right arrow key and a presentation clicker all press it."],
        ["steps", [
          "The problems appear, one for each level. Each student chooses a level and works the problem on a whiteboard.",
          "**Start** starts the timer.",
          "**Boards up** stops the timer, and all students hold up their boards.",
          "**Reveal** shows the answers.",
          "**Score** opens the scoring panel, where you mark the boards.",
          "**Add points** adds the points to the scoreboard.",
          "**Next round** shows new problems. After the last round, the button reads **Final scores**."
        ]],
        ["p", "The small arrow to the left of the button goes back one step. It is available until the points have been added."]
      ] },
      { title: "Scoring with a random pick", blocks: [
        ["p", "When scoring opens, a seat number appears under each team, or one number appears for the whole class. You check only that student's board."],
        ["p", "Click the level the board answered correctly, or the ✗ if the answer was wrong. If the picked student is not in the room, **Pick again** or the P key picks another number. In Class vs. game, the game earns points when the picked board is wrong."]
      ] },
      { title: "Scoring by counting", blocks: [
        ["p", "Tap a level once for each board that answered it correctly. The tile shows the count. Tap the count to take one away."],
        ["p", "With **Plain count**, each team has a − and a + button, and you can also type the number. In Class vs. game, you enter the number of correct boards, and the class wins the round if that number reaches the goal shown beside it."]
      ] },
      { title: "Scoring players", blocks: [
        ["p", "With **Players**, each player has a row. Click the level the player answered correctly, or the ✗ for a miss. With **Plain count**, each row has only a ✓."]
      ] },
      { title: "Solutions, mistakes and zoom", blocks: [
        ["p", "After the reveal, moving the pointer over a problem shows its **Solution** and **Mistake** buttons, when the set has those notes. The O key opens every solution, and the M key opens every mistake note."],
        ["p", "Click a problem to enlarge it to the full screen. Click it again or press Esc to return to the round."]
      ] },
      { title: "The timer during a round", blocks: [
        ["p", "The pause button beside the timer, or the T key, pauses the timer and starts it again. **+0:30**, or the + key, adds 30 seconds. Time can also be added after boards have been called up, which returns the round to working time."],
        ["p", "The timer can be turned off from the gear during a game."]
      ] },
      { title: "The scoreboard", blocks: [
        ["p", "The scores are shown along the bottom of the screen, and the side in the lead is filled with its color. Click a team or player to change its name or correct its score."],
        ["p", "**Undo** is the curved arrow at the top left, and Ctrl + Z does the same thing. It takes back the last change."]
      ] },
      { title: "Settings, covering the screen and stopping", blocks: [
        ["p", "The **gear** opens Settings during a game. It has the timer, reveal, solutions, text size, theme and sound settings, and the **Full screen**, **Help**, **Back to Setup** and **End game** buttons. **End game** goes to the final scores."],
        ["p", "The B key or the period key covers the screen with a blank page, and pressing it again shows the game. If the page is reloaded during a game, the start screen shows a **Resume game** button that continues it."]
      ] },
      { title: "The end of a game", blocks: [
        ["p", "The final scores list every side from highest to lowest. **Play again** starts a new game with the same set and settings. **New set** returns to the start screen."],
        ["p", "Showdown does not keep a record of the game after you leave this screen. Write the scores down first if you need them."]
      ] },
      { title: "Keyboard shortcuts", blocks: [
        ["p", "Every step of a game can be done from the keyboard."],
        ["keys", [
          ["Space, Enter, →, Page Down", "The next step"],
          ["←, Page Up", "Back one step"],
          ["1 to 5", "While scoring, the level the board answered correctly"],
          ["0 or X", "While scoring, a miss"],
          ["Tab, ↑, ↓", "While scoring, move to the next side"],
          ["P", "Pick again"],
          ["T", "Pause or continue the timer"],
          ["+", "Add 30 seconds"],
          ["O", "Show the solutions"],
          ["M", "Show the mistake notes"],
          ["Z", "Enlarge a problem"],
          ["Ctrl + Z", "Undo"],
          ["B or .", "Cover the screen"],
          ["F", "Full screen"],
          ["S", "Settings"],
          ["?", "Help"],
          ["Esc", "Close what is open, or hide the scoring panel"]
        ]]
      ] }
    ]
  };

  var api = { tabs: [sets, setup, play] };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ShowdownHelp = api;
})(this);
