# Showdown: design plan

Showdown is a projector review game where every student answers every round. Problems come in chili heat levels (Mild, Medium, Spicy, and optionally Extra Spicy and Ghost Pepper). Each student picks a level, writes the answer on a whiteboard, and everyone shows their boards at once. Scoring takes one or two clicks a round.

Plan written December 8, 2026. Nothing is built yet. This file is the spec for the build: `CLAUDE.md` holds the working rules, and `README.md` becomes the teacher-facing guide once the game works.

## At a glance

| | |
| --- | --- |
| Players | Teams (2 to 6), the class against the game, or individual players (1 to 12) for small groups and 1-on-1 |
| Answers | Students write on mini whiteboards or scrap paper. No student devices. |
| Rounds | One problem per heat level, or a full board of problems (several per level). This is a setting. |
| Scoring | A random pick (one seat from every team, or one student from the class) or counting correct boards (weighted by heat, or a plain count). Both are settings. |
| Questions | One shared set format with Climb the Ladder: paste text or spreadsheet cells, or open a .txt or .csv file |
| Runs on | GitHub Pages at `https://aaronrausch.github.io/showdown/`. Plain HTML, CSS and JavaScript, no build step. Also works from a downloaded copy with no internet. |
| Look | Clean and white: white page, light gray rules, rounded cards, Lexend. Heat colors and small drawn chilis mark the levels. (Changed 2026-12-08: the teacher let go of the original chili slide.) |

## Decisions so far

These came from the teacher's answers while planning. Treat them as fixed unless the teacher changes them.

| Topic | Decision |
| --- | --- |
| Heat levels | Mild, Medium, Spicy, Extra Spicy, Ghost Pepper (1 to 5 chilis). A level means harder within one topic, not a grade level. Showdown uses 3 by default and allows up to 5. |
| Round layout | Both layouts, as a setting: **One per level** and **Board** |
| Counting correct | Both, as a setting: **By heat** (each correct board earns its level's points) and **Plain count** |
| Random pick | Both, as a setting: **One seat per team** and **One student from the class** |
| Competition | Team vs. team (up to 6 teams), class vs. the game, and individual players |
| Question sources | Paste text or cells, open a .txt file, open a .csv file. No Google Sheets link and no sets folder menu. |
| Look | Minimal, elegant and understated on a white background. Chilis drawn in SVG (not emoji), so they look the same on Chromebooks, Windows and Macs |
| Name and home | "Showdown", in the public repo `aaronrausch/showdown`, deployed with GitHub Pages like the teacher's other games |

## How a round works

The teacher runs everything with one main button (**Next**, also Space, Enter, the right arrow or a presentation clicker). The button's label always says what happens next.

### One per level

One problem per heat level sits side by side, one column per level. Each student picks one and writes the answer, with the level's first letter (or chili count) in the corner of the board.

| Step | On screen | Teacher does |
| --- | --- | --- |
| 1. Problems | One card per level, each with its header and chilis. The timer is full. | **Next** starts the timer (or it starts on its own, if that setting is on) |
| 2. Solving | The timer counts down. | Can pause, add 30 seconds or skip to the end |
| 3. Boards up | The timer ends with a sound, and a large **Boards up** banner sweeps across. | Looks around the room for a few seconds. **Next** reveals. |
| 4. Reveal | Each answer appears under its problem. **Show solution** and **Common mistake** buttons appear where the set has them. | **Next** opens scoring |
| 5. Score | The scoring panel slides up from the bottom. Problems and answers stay visible above it. | One or two clicks (see the next section). **Next** adds the points. |
| 6. Points | Points fly into the scoreboard. | **Next** starts the next round |

A round takes about a minute plus the timer. The game ends after the set number of rounds, when a level runs out of questions (a setting chooses which), or when the teacher presses **End game**.

### Board

The whole screen is one board: one column per level, each with several problems (1 to 6, default 3). Students solve as many as they can before one longer timer runs out. The steps are the same as above, except:

- The timer covers the whole board (default 8 minutes).
- The reveal can show all answers at once or one column at a time.
- Problems can be numbered small in the corner (a setting, off by default), so students can match their work to the problems.
- Scoring counts correct problems, not boards. Under **By heat**, each correct Mild problem earns Mild points, and so on.
- **Next board** deals new problems for every level. A game can be one board or several.

### Multiple-choice questions

If a question has options, they show as A, B, C… under the problem, and students write the letter. A setting (**Show options**) can hide them, so the question plays as open answer.

## Who plays and how points work

Pick who's playing, then how a round is scored. The panel always asks for the fewest clicks that method needs.

| Who's playing | Random pick | Count correct |
| --- | --- | --- |
| **Teams** (2 to 6) | **One seat per team:** the game shows a seat number under every team. For each team, click the level that seat's board got right, or ✗. **One student from the class:** the game shows one class number. Click the level (or ✗) under that student's team; the other teams get nothing this round. | **By heat:** under each team, tap a level once for each correct board (Mild +1, Medium +2 …). Tapping the count shows a − to fix a mistake. **Plain count:** under each team, tap + once per correct board, or type the number. |
| **Class vs. the game** | The game shows one class number. Click the level that board got right: the class earns those points. Click ✗: the game earns a point. (A setting makes the game earn the points of the level the student tried; then ✗ splits into one ✗ per level.) | Enter how many boards were right, as one number. If that reaches the target share of students present (default 80%), the class earns a point. If not, the game does. By heat doesn't apply here: this combination always uses a plain count. |
| **Players** (1 to 12) | Not offered. Each player is scored directly. | Each player has a row: click the level they got right, or ✗ (one per level layout), or tap levels once per correct problem (board layout). With one player, the game joins as an opponent and earns a point on each miss. A setting turns this off. |

Points per level default to 1 to 5 and can be changed. In **One per level** rounds a student answers one problem, so a correct board earns one level's points. In **Board** rounds, a board can earn points for several problems.

Every scoring step can be undone (**Undo**, `Ctrl+Z`). Clicking a team's score opens a small box to rename the team or fix its score, as in Quiz Board.

### The scoreboard

- **Teams:** a row of white team chips along the bottom, each with a team-color dot, the name and the score. The leader's whole chip fills with the team's color (ink for a player or the class). Nothing floats above the chips.
- **Class vs. the game:** two big numbers, Class and Game.
- **Players:** a compact row like the team chips, with names or numbers.

## Random pick

The pick shows that any board could count, so everyone writes something.

| Setting | Options | Default |
| --- | --- | --- |
| Pick | One seat per team, or one student from the class | One seat per team |
| Class size | 1 to 40 | 27 |
| Seats per team | 1 to 10, set per team (teams can differ) | Class size split evenly |
| Absent today | Tap numbers (or seats) on a grid to skip them. Cleared at the start of each new game, after a confirm. | None |
| No repeats | Each number comes up once before any number repeats (per team for seats) | On |
| Pick animation | Off, short (about 1 second), long (about 2 seconds) | Short |

Students number off at their table for seat picks (1, 2, 3, 4…). Class numbers are whatever the teacher already uses. The game never stores names for picks. **Pick again** redraws if the picked student is out of the room. That redraw doesn't count against **No repeats**.

During the pick, numbers flicker in a large ink circle, then land with a sound. Seat picks land under every team at once.

## Screens

| Screen | Holds |
| --- | --- |
| Start | The title, the big paste box, **Open file**, **Open in editor**, **AI instructions**, **Load example**, the recent-sets list, and the error list when a set has problems. **Next** goes to Setup. |
| Setup | One centered page in sections: Players, Levels, Rounds, Scoring, Timer, then a folded **More settings**. Every setting is one row on a shared grid: its label on the left, its control on the right, with thin rules between rows. A row appears only when it applies. **Back** and **Play** stay pinned at the bottom. Settings are remembered. |
| Play | The problem cards or the board on top, the step button and timer to the side, the scoreboard along the bottom. Nothing else on screen. |
| Scoring panel | Slides up over the bottom third of the Play screen and shows the controls for the chosen method. |
| Settings sheet | Opened from a small gear on Play (or `S`). Holds the in-game settings: timer, reveal, display, sound, full screen, back to Setup, **End game**. |
| End | Final scores, the winner, the chili celebration, **Play again** (same set, new shuffle) and **New set**. |
| Editor | Build or fix a set: questions grouped by level, with buttons for × ÷ − ≤ ≥ ≠ and fractions. **Play this set**, **Download .txt**, **Download .csv**. |
| AI instructions | The prompt builder (see Question sets). |

## Settings

Settings are saved in the browser and apply to the next game. Those marked "in game" can also change during play from the Settings sheet, which uses the same label-and-control rows as Setup.

Controls (2026-12-08 redesign): segmented controls, steppers, inputs and buttons all share one height (about 50 px at 1920 × 1080) and one text size, so a row never wraps. Each segmented control gives its options equal widths. A level is turned on or off with a check box beside its pill, with its points stepper in the same row.

| Group | Setting | Options | Default |
| --- | --- | --- | --- |
| Levels | Levels to use | Any of the levels found in the set | Up to three of the set's levels, starting from the mildest |
| Levels | Level names | Rename any level for this device (for example "Hot") | The names in the table under Question sets |
| Levels | Points per level | 0 to 10 each | 1, 2, 3, 4, 5 |
| Levels | Question order | In order, or shuffled within each level | Shuffled |
| Levels | When a level runs out | End the game, or keep playing with the other levels (empty columns show "Done") | Keep playing |
| Rounds | Layout | One per level, or Board | One per level |
| Rounds | Rounds per game (one per level) | 1 to 30, or until questions run out | 10 |
| Rounds | Problems per level (board) | 1 to 6 | 3 |
| Rounds | Boards per game (board) | 1 to 10, or until questions run out | 1 |
| Rounds | Number the problems (board) | On or off | Off |
| Rounds | Show options | Show multiple-choice options, or play them as open answers | Show |
| Timer | Timer | On or off (in game) | On |
| Timer | Round time (one per level) | 15 seconds to 10 minutes | 2 minutes |
| Timer | Board time (board) | 1 to 30 minutes | 8 minutes |
| Timer | Start | When the teacher presses Next, or as soon as problems appear | When the teacher presses Next |
| Timer | When time runs out | Boards up banner and stop, or keep counting into overtime (shown in coral) | Banner and stop |
| Players | Who's playing | Teams, Class vs. the game, Players | Teams |
| Players | Teams | 2 to 6. Name and color per team. | 4 teams: Red, Blue, Green, Gold |
| Players | Players | 1 to 12, by name or number | 4 |
| Players | Game joins one player | On or off | On |
| Scoring | Method | Random pick, or Count correct (Players always count) | Random pick |
| Scoring | Count (Teams and Players) | By heat, or Plain count | By heat |
| Scoring | Points per correct (plain count) | 1 to 5 | 1 |
| Scoring | Class target (class vs. game, count) | 50% to 100% of students present | 80% |
| Scoring | Game earns on a miss (class vs. game, pick) | 1 point, or the points of the level the student tried | 1 point |
| Random pick | See the Random pick table above | | |
| Reveal | Reveal | All answers at once, or one level at a time (in game) | All at once |
| Reveal | Solutions | Show the Show solution button when a question has one (in game) | On |
| Reveal | Common mistake | After the answer, show "Why might someone answer ___?" with the WHY note for the first wrong option that has one (in game) | Off |
| Display | Text size | Normal, Large, Extra large (in game) | Large |
| Display | Full screen | (in game) | Off |
| Display | Motion | Full, or reduced (fades only, no sweeps or confetti) (in game) | Full |
| Sound | Sound | On or off, and volume (in game) | On |
| Sound | Celebration | Chili celebration at the end, on or off | On |

**Restore defaults** sits at the bottom of Setup. Changing a setting mid-game never wipes scores.

## Question sets (shared format)

Showdown and Climb the Ladder read the same question-set format. A set written for one game works in the other. This section is identical in both plans: change it in both repos or in neither, and keep `js/sets.js` (the parser and validator) identical in both.

### Heat levels

Every question belongs to one heat level. A level means "harder within the same topic", not a grade level. In the slide that inspired the theme, Mild is 63 ÷ 9 and Spicy is 15,623 ÷ 124.

| Level | Name | Chilis | Header color | Header text | Default points |
| --- | --- | --- | --- | --- | --- |
| 1 | Mild | 1 | `#F7CD52` | black | 1 |
| 2 | Medium | 2 | `#F59B3C` | black | 2 |
| 3 | Spicy | 3 | `#E85A3A` | black | 3 |
| 4 | Extra Spicy | 4 | `#C22B45` | white | 4 |
| 5 | Ghost Pepper | 5 | `#45182E` (`#762950` in Dark) | cream `#FDF2D0` | 5 |

These colors were chosen on 2026-12-09, when the teacher asked for richer colors than the slide's pastels and then for them to be a little less vivid. They run from yellow through orange and red to a dark plum. Chilis on Spicy and above have a cream outline, and the chili body is `#CF2A1E`. A set may use any of the five levels, in any combination.

### Three ways to load a set

1. **Paste** text or spreadsheet cells into the big box on the start screen. The game tells which kind it is: text with tabs is spreadsheet cells; anything else is the text format.
2. **Open a .txt file** written in the text format.
3. **Open a .csv file** saved from Google Sheets or Excel.

All three run through the same parser and the same error list. The game also has an **editor** (to build or fix a set by hand, then download it as .txt or .csv) and **AI instructions** (a prompt builder, as in Quiz Board).

The last set loaded is kept in the browser, along with a short list of recent sets (up to 10, by title) that can be reopened or deleted. Both games keep that list under the same key, `chiliGames.sets.v1`. Both run from `aaronrausch.github.io`, so they share browser storage: a set loaded in one game shows up in the other's recent list. Sets hold no student information.

### The text format

```
# Lines that start with # are skipped. Blank lines are skipped.
TITLE: Long division

LEVEL: Mild
122 ÷ 10 | 12 R2
63 ÷ 9 | 7
155 ÷ 14 | 11 R1

LEVEL: Medium
852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12
  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.
  HINT: How many 8s are in 85?
623 ÷ 31 | 20 R3
1,151 ÷ 12 | 95 R11

LEVEL: Spicy
1,625 ÷ 22 | 73 R19
8,866 ÷ 78 | 113 R52
15,623 ÷ 124 | 125 R123
  SOLUTION: 124 × 125 = 15,500. 15,623 − 15,500 = 123.
```

**Set lines** (optional, at the top):

| Line | Does | Example |
| --- | --- | --- |
| `TITLE:` | Names the set. Shown on the start screen and the end screen. | `TITLE: Long division` |
| `SHUFFLE:` | `yes` (default) mixes the order of multiple-choice options. `no` keeps them as written. | `SHUFFLE: no` |

**Level lines.** `LEVEL: Mild` starts a level. Every question below it belongs to that level until the next `LEVEL:` line. Write the name (`Mild`, `Medium`, `Spicy`, `Extra Spicy`, `Ghost Pepper`, in any letter case) or the number (`LEVEL: 3`). Levels can appear in any order and more than once.

**Question lines.** Fields are separated by `|`. Spaces around `|` are ignored.

| Shape | Kind | What happens |
| --- | --- | --- |
| `question \| answer` | Open answer | Students write the answer. The teacher judges it. |
| `question \| answer \| wrong \| wrong …` | Multiple choice | The first field after the question is the correct answer. Every field after it is a wrong option. 1 to 5 wrong options (2 to 6 options in all). The game shows them as A, B, C… |

**Detail lines** add to the question just above them. They may be indented. Each one is optional.

| Line | Does | Example |
| --- | --- | --- |
| `HINT:` | A nudge. Used by the Hint lifeline in Climb the Ladder. | `HINT: How many 8s are in 85?` |
| `SOLUTION:` | A worked answer, shown after the reveal when the teacher asks for it. | `SOLUTION: 8 × 106 = 848, and 852 − 848 = 4.` |
| `WHY:` | The mistake behind each wrong option, in the same order as the wrong options, separated by `\|`. Leave a spot empty to skip one: `WHY: \| Left out the remainder.` | See the example above. |
| `IMAGE:` | A picture shown with the question: a full web address, or a file in the repo's `images/` folder. | `IMAGE: images/bar-model-3.png` |
| `TIME:` | Seconds for this question, in place of the usual timer. | `TIME: 240` |
| `ORDER: fixed` | Keeps this question's options as written (for "All of these" and similar). | `ORDER: fixed` |

**Writing math**

| Type | Shows | Notes |
| --- | --- | --- |
| `{3/4}` | A stacked fraction | Plain `3/4` stays as typed, so dates and ratios are safe. |
| `2{1/2}` | A mixed number | |
| `10^3`, `x^{12}` | Exponents | `^` takes the digits after it, or everything inside `{ }`. |
| `×` `÷` `−` `≤` `≥` `≠` `°` | Themselves | The editor has buttons for these. A lone `*` between numbers shows as `×`. |
| `\n` | A line break inside a question | |
| `\\|` | A pipe character inside a field (type a backslash, then the pipe) | |

Numbers keep their commas (`1,625`). In the text format that is safe, because only `|` separates fields.

### Spreadsheets and .csv files

Use one row per question and a header row. Headers can be in any order and any letter case. Only **Level**, **Question** and **Answer** are required, and other columns are ignored.

| Column | Holds |
| --- | --- |
| Level | `Mild` … `Ghost Pepper`, or 1 to 5 |
| Question | The question |
| Answer | The correct answer |
| Wrong 1 … Wrong 5 | Wrong options. Any filled-in Wrong column makes the question multiple choice. |
| Why 1 … Why 5 | The mistake behind Wrong 1 … Wrong 5 |
| Hint, Solution, Image, Time, Order | Same as the detail lines |

A row whose first cell starts with `TITLE:` or `SHUFFLE:` sets that line for the set. Rows with an empty Question are skipped.

In a .csv file, a cell with a comma in it must be in quotes: `"1,625 ÷ 22"`. Google Sheets and Excel add the quotes when they save a .csv, and copied cells use tabs, so this only matters when someone types a .csv by hand.

Without a header row, the columns are read in this order: Level, Question, Answer, Wrong 1, Wrong 2, Wrong 3, Wrong 4, Wrong 5.

### Errors and warnings

The parser checks the whole set before play and lists every problem with a line number (or a row number for spreadsheets). Clicking a line number jumps to that line in the paste box or the editor. Messages are plain sentences:

| Kind | Example message |
| --- | --- |
| Error | `Line 7: this question needs an answer after the \|.` |
| Error | `Line 3: "Hot" isn't a level. Use Mild, Medium, Spicy, Extra Spicy or Ghost Pepper, or 1 to 5.` |
| Error | `Line 12: HINT needs a question above it.` |
| Error | `Line 15: this question has 7 options. Use 6 or fewer.` |
| Warning | `Line 9: WHY has 3 notes, but the question has 2 wrong options. The extra note is skipped.` |
| Warning | `Spicy has 2 questions. This game needs 3.` (Each game adds its own checks like this one.) |

Errors block play. Warnings don't: the teacher can press **Play anyway**. A question before the first `LEVEL:` line is an error.

### How each game uses a question

| Field | Showdown | Climb the Ladder |
| --- | --- | --- |
| Open answer | Students write it. The teacher scores with the scoring panel. | The teacher clicks right or wrong. |
| Multiple choice | Options show under the problem, and students write the letter. A setting can hide the options. | The climber picks a letter, and the game checks it. |
| `HINT` | Not used | Hint lifeline |
| `SOLUTION` | **Show solution** after the reveal | **Show solution** after the reveal |
| `WHY` | **Common mistake** after the reveal (if turned on) | Shown when that wrong option is picked, and listed on the end screen and in the results file |
| `TIME` | Sets the round timer (the longest one on screen wins) | Sets that question's timer |

### AI instructions

The start screen's **AI instructions** button opens a short form: topic (or paste the text the class read), grade, which levels to use, how many questions per level, answer type (open, multiple choice or a mix), and whether to include hints, solutions and WHY notes. **Copy prompt** puts a full prompt on the clipboard. It explains the text format above with a short example and asks the chatbot to reply with only the set. The teacher pastes the reply into the big box.

The prompt asks for wrong options built on real mistakes students make, a WHY note for each one, and levels that each step up in difficulty within the same skill.

### Example sets

Each repo ships `sets/example.txt` (the long division set above) and the same set built into `js/sets.js`, so **Load example** works even offline.

## Look

Clean and white: minimal, elegant, understated. The heat colors and chilis carry the theme, used only where they mean something (which level, which answer, which tile). The Classroom system's writing rules apply: little text on screen, plain words, no metacommentary. (The first version of this plan copied the teacher's chili slide in `docs/inspiration-slide.png`. On 2026-12-08 the teacher asked to let that go for a white, clean design.)

### Colors

| Role | Value |
| --- | --- |
| Page background | `#FFFFFF` |
| Card body | `#FFFFFF` |
| Ink (text) | `#16181D` |
| Muted text | `#686C73` |
| Rules (card edges, dividers) | `rgba(22, 24, 29, 0.13)` |
| Tints (controls, chips) | `rgba(22, 24, 29, 0.045)` to `0.15` |
| Chili body | `#CF2A1E` |
| Chili cap and stem | `#50AC5F` |
| Chili highlight | `#FFFFFF` |
| Heat colors | See the heat level table under Question sets |
| Team colors | Red `#D55E00`, Blue `#0072B2`, Green `#009E73`, Gold `#E69F00`, Purple `#8A5BB0`, Sky `#56B4E9` (Treasure Hunt, color-blind friendly) |

A heat level is always shown by its name, its chili count and its color together, never by color alone.

### Shapes and type

- **One sheet, not boxes.** On the play screen the levels share one white sheet, split by thin light gray rules (no box around each). With 1 to 3 levels they are columns. With 4 they sit two by two. With 5 they sit three on top and two wider ones below. Every level has the same parts in the same places: the level pill at the top left, the problem under it, and the options or answer along the bottom. All pills on screen share one size. The zoomed problem is a white card. No colored header bands and no heavy ink outlines.
- **Chilis** are small inline SVG: a curved red pod, a green cap and stem, and two short white highlight strokes. A level shows as many chilis as its number. On Extra Spicy and Ghost Pepper, chilis get a thin cream outline so they stand out.
- **Lexend** everywhere (bundled `fonts/`, Verdana as the fallback). Level names and problems use weight 700. Labels use 400 to 500.
- **One type scale** (sizes at 1920 × 1080; everything scales with `vh`). Interface text uses five sizes and nothing else: 24 px text (buttons, labels, settings), 32 px names (level pills, teams, section titles), 48 px headings and answers, 78 px display (timer, wordmark) and one 130 px big number. Nothing is set smaller than 24 px. Setup, the settings sheet and pop-ups are sized in `vh` too, so their rows wrap the same way on every screen.
- **Problem sizes** snap to a ladder (119, 97, 78, 60, 48, 39, 32 px; a board adds 28 and 24 px). Expressions like 1,625 ÷ 22 share the largest step at which each fits on one line, and never wrap. Word problems share one smaller reading step (60 px at most), wrap with even line spacing, and keep at least about 16 characters to a line. On one screen expressions are never more than twice the reading size. When something still won't fit at the smallest step, the layout changes before the text shrinks; the last resort is one problem shrinking on its own, and zoom shows it full size.
- **Options and answers** sit along the bottom of every level. Answers use one size on every problem (48 px), and their room is held from the start, so nothing moves or resizes at the reveal. Options match the answer size under expressions and sit one step under the text for word problems. Short options go two to a row (A B / C D); where that doesn't fit they go one to a row before anything shrinks. An open answer is a highlight the width of the answer, in the level's heat color (ink text, or cream on Ghost Pepper). For multiple choice, the right option is highlighted the same way and the others fade.
- **Solution and Mistake** buttons stay hidden until the pointer is over a problem (and always show in the zoomed problem), so the cards stay clean.
- **Scoring tiles** are large rounded tiles in the heat color showing only the level's chilis (the name is the tooltip and the spoken label), all one size. The chosen tile gets a thin ink ring and the team's other tiles fade. Picked numbers sit in a thin ink ring.
- **The answer key.** When more than three problems are on screen (four or five levels, or a board), scoring replaces them with an answer key: each level's pill and its answers, large, and the scoring tiles take the room. A board's key keeps the board's rows. The problems come back when the points are added, or when the panel is hidden. With up to three problems they stay on screen and drop one size step at most.
- **The timer** is a large mm:ss in the top strip with a thin bar that drains. In the last 10 seconds, both turn chili red.
- **Boards up** is a wide ink band with white text that sweeps across the middle of the screen, then settles.
- **The celebration** on the end screen is the one flourish: small SVG chilis burst from the winner's chip and fall. Reduced motion swaps it for a fade.
- **Depth is barely there** (asked for on 2026-12-09): the page is a hair off white with a paper grain you only notice up close; sheets, chips and buttons are white with soft shadows a few percent strong; tracks and text boxes are set in slightly; heat colors get a whisper of sheen. Never a visible drop shadow or gradient. No emoji or decorative icons beyond the chilis. Controls are at least 44 px tall.
- Layouts are checked at 16:9, 16:10 and 4:3. On 4:3 with five levels, the shared size gets smaller rather than breaking an expression across lines. Zoom shows any single problem full screen.
- Tapping a problem (or pressing `Z` with a column focused) zooms it to fill the screen. Tap again to go back. This is mainly for board layouts on small projectors.

## Themes and Help

Added 2026-12-09, in both chili games.

**Themes.** Three looks, chosen with **Theme** in Setup's display settings and in the in-game Settings: **Light** (the white look above, and the default), **Paper** (a warm off-white page and sheets, warm near-black text) and **Dark** (a near-black page, sheets one step lighter, light text). Every theme keeps the same layout, type and depth. The heat colors stay the same in all three, because they carry meaning; only Ghost Pepper is lifted to a dark red in Dark so it still stands out from the page.

- The choice is one key, `chiliGames.theme.v1`, shared by both games on the same site, so setting it in one sets it in the other.
- `index.html` sets `data-theme` on the page before the first paint, so a dark page never flashes white.
- Each theme is a block of color tokens in `css/style.css`. A new color goes in as a token with a value in all three themes, never as a fixed color in a rule.
- On the screens checked (Start, Setup, a Teams round with random picks, Class vs. game by count, the Settings sheet, zoom, the end screen, the editor, AI instructions and Help), text reads at 4.5:1 or better in every theme. The exceptions are parts dimmed on purpose (disabled buttons, the tiles a side did not choose, levels switched off). The Board layout and the Players panel were not checked this way.

**Help.** A **Help** button on Start, Setup, the editor and the in-game Settings (or the `?` key) opens a full page over whatever is on screen, and closing it returns to the same spot. It has three tabs: **Problem Sets**, **Setup** and **Gameplay**. Each tab lists its sections down the left (a row of chips on a narrow window) and jumps to one when clicked. It opens on the tab that matches the screen it was opened from.

- The words live in `js/help.js` as plain data (paragraphs, lists, steps, tables, a keys list), so they can be edited without touching screen code. A test checks the structure and that the example set in Problem Sets is a set the game accepts.
- Help names buttons and settings exactly as they read on screen. When a label changes, change Help with it.
- In Showdown the round timer keeps running while Help is open, because the class is still working.

## Controls

The teacher can run the whole game from a presentation clicker, the keyboard, a mouse or a touch board.

| Key | Does |
| --- | --- |
| Space, Enter, →, Page Down | Next step |
| ←, Page Up | Back one step (until points are added) |
| `T` | Pause or resume the timer |
| `+` | Add 30 seconds |
| `P` | Pick again |
| `O` | Show solution |
| `M` | Common mistake |
| `1` to `5` | In the scoring panel: the focused team's board got that level right |
| `0` or `X` | In the scoring panel: the focused team missed |
| Tab, ↓ | In the scoring panel: next team |
| `Ctrl` + `Z` | Undo |
| `B` or `.` | Cover the screen (paper only). Press again to come back. Many clickers send these keys. |
| `F` | Full screen |
| `S` | Settings sheet |
| `Esc` | Close the panel, sheet or zoom |

## Technical plan

Plain HTML, CSS and JavaScript with no build step and no dependencies, like Treasure Hunt.

```
index.html          Start, Setup, Play, End screens, Settings sheet, Editor, AI instructions
css/style.css       All styles. Sizes in vh so the game fills a projector.
js/levels.js        Heat level data and the chili SVG (identical in both chili games)
js/sets.js          Set parser, validator, math formatting, example set (identical in both chili games)
js/sound.js         Web Audio sounds
js/help.js          The words in Help
js/showdown.js      State, rules, rendering
fonts/              Lexend variable woff2 + OFL.txt (copy from treasure-hunt)
sets/example.txt    The example set, for teachers to copy
images/             Pictures used by IMAGE lines
tests/sets.test.js  Parser tests, run with `node tests/sets.test.js` (no packages)
tests/help.test.js  Checks the Help words, run with `node tests/help.test.js`
docs/inspiration-slide.png  The original chili slide (history only; the look no longer follows it)
README.md  CLAUDE.md  PLAN.md  .nojekyll
```

- **State:** one state object, rendered from scratch on each change. Undo keeps a history of states in memory.
- **Saved in the browser** (each read and write wrapped in try/catch): `showdown.settings.v1` (game settings), `showdown.prefs.v1` (this device: sound, motion, text size), `showdown.game.v1` (the current game, so a reload offers **Resume game**) and the shared `chiliGames.sets.v1` (recent sets; see Question sets). The current game is cleared when the end screen is left.
- **No network after load and no `fetch`**, so a downloaded copy works from a USB drive (`file://`). The example set is built into `js/sets.js`.
- **Safety:** set text is shown with `textContent` or escaped before the math formatter builds its spans. Nothing from a set is passed to `innerHTML` raw.
- **Privacy:** the game asks for no student names. Picks are numbers. Team and player names are whatever the teacher types, and they stay in this browser. No analytics, no accounts. The repo is public, so it holds no student information.
- **Parsing:** `parseSet(text, {kind})` returns `{set, errors, warnings}`. Kind is `text`, `tsv` (pasted cells) or `csv`. CSV parsing handles quotes, doubled quotes, CRLF line endings and a leading byte-order mark.

## Build order

Each step ends with something the teacher can open and try.

1. Skeleton, fonts, colors, chili SVG and a static One per level screen.
2. `sets.js` with the parser, validator, math formatting and tests.
3. Start screen: paste, open .txt and .csv, example, error list with line jumps, recent sets.
4. Setup screen and saved settings.
5. One per level rounds: steps, timer, Boards up, reveal, solution, common mistake.
6. Scoring for every combination in the table, the scoreboard and undo.
7. Random pick: absent numbers, no repeats, animation, pick again.
8. Board layout.
9. End screen, celebration, sounds, Resume game.
10. Editor with downloads, and AI instructions.
11. `README.md` written for the teacher (in the style of Quiz Board's), then a pass at every screen size.

## Testing

- Serve the folder (`python3 -m http.server`) and check at 1920 × 1080, 1366 × 768, 1280 × 800 and 1024 × 768 (older 4:3 projectors). Also open `index.html` straight from a downloaded copy.
- Play every combination of who's playing × scoring method × layout, with 3 levels and with 5.
- Check multiple choice shown and hidden, IMAGE, TIME, a level running out, ties, **Pick again**, absent numbers, undo after each step, and a reload in the middle of a round.
- Run `node tests/sets.test.js`: every error and warning message, the example set, CSV with quoted commas, cells pasted from Google Sheets, a file with a byte-order mark, and Windows line endings.
- Stand at the back of the room (or zoom out to match): every problem and answer must be easy to read.
- Play a set that mixes short sums with long word problems and multiple choice, at 3, 4 and 5 levels and on a board: sizes come from the type scale, nothing is cut off, and the answer key shows while scoring.
- The console shows no errors.

## Later ideas (not in the first version)

- A Chromebook answer mode with automatic scoring. It would be a different kind of game, and the class uses devices sparingly on purpose.
- Sharing a set as a link.
- A phone as a remote control.
