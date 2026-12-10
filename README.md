# Showdown

A chili-heat review game for the projector. Each round shows one problem per heat level: Mild, Medium and Spicy (and, if you like, Extra Spicy and Ghost Pepper). Every student picks a level, writes the answer on a whiteboard, and the whole room shows their boards at once. Scoring takes one or two clicks.

It is a small web page with no accounts and no internet needed once it has loaded. It keeps nothing about students. Question sets, settings and scores stay in the browser on the computer you play on.

## 1. Put it online with GitHub Pages

1. In this repository on GitHub, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set the branch to **`main`** and the folder to **`/ (root)`**, then press **Save**.
4. Wait a minute or two, then refresh the page. GitHub shows the site link at the top.

On a free GitHub account the repository has to be **public**, so anyone can see the site and the files in it. Don't put anything private in this repository, such as student names.

## 2. Your link

```
https://aaronrausch.github.io/showdown/
```

Bookmark it on the classroom computer.

## 3. Make a question set

1. On the start screen, press **AI instructions**.
2. Type the topic (or paste the text the class read), the grade, the levels, and how many questions per level.
3. Press **Copy prompt**, paste it into any AI chatbot, and copy the set it writes back.
4. Paste the set into the big box on the start screen and press **Next**.

If something in the set is off, Showdown lists the lines to fix, like `Line 9: this question needs an answer after the |`. Click a line number to jump to it.

You can also press **Open file** (a `.txt` or `.csv`), or **Open in editor** to build a set by hand with buttons for × ÷ − ≤ ≥ ≠ ° and fractions, then **Play this set**, **Download .txt** or **Download .csv**. **Load example** shows a small finished set. The last ten sets you used are listed under **Recent sets**.

### The set format

```
TITLE: Long division

LEVEL: Mild
122 ÷ 10 | 12 R2
63 ÷ 9 | 7

LEVEL: Medium
852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12
  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.

LEVEL: Spicy
15,623 ÷ 124 | 125 R123
  SOLUTION: 124 × 125 = 15,500. 15,623 − 15,500 = 123.
```

- `LEVEL:` starts a level: `Mild`, `Medium`, `Spicy`, `Extra Spicy`, `Ghost Pepper`, or 1 to 5.
- Each question is `question | answer`. Add wrong answers after the right one (`question | answer | wrong | wrong`) to make it multiple choice, shown as A, B, C…
- Optional lines under a question: `SOLUTION:` (a worked answer), `WHY:` (the mistake behind each wrong answer), `HINT:`, `IMAGE:`, `TIME:` (seconds for that question).
- Math: `{3/4}` is a stacked fraction, `2{1/2}` a mixed number, `10^3` and `x^{12}` exponents.
- Blank lines and lines that start with `#` are skipped.

The full format is in [PLAN.md](PLAN.md). The same sets work in Climb the Ladder.

### From a spreadsheet

Make columns **Level, Question, Answer** (and, if you like, **Wrong 1** to **Wrong 5**, **Why 1** to **Why 5**, **Hint**, **Solution**). Select the cells in Google Sheets or Excel, copy, and paste into the box. A saved `.csv` file works too.

## 4. If github.io is blocked at school

1. On this repository's GitHub page, press **Code**, then **Download ZIP**, and save it to a USB drive or the computer.
2. Unzip it and double-click `index.html`. It opens in the browser and works without the internet.

## Playing

- **Setup** picks who's playing (teams, the class against the game, or up to 12 players), the levels, one problem per level or a full board, scoring, and the timer.
- **Next** (or Space, Enter, →, or a presentation clicker) runs each round: start the timer, **Boards up**, reveal the answers, score, add the points.
- **Random pick:** a seat number lands under each team (or one class number). Click the level that board got right, or ✗. **P** picks again if that student is out of the room. Mark absent numbers in Setup under **Absent today**.
- **Count correct:** tap a level once for each correct board. Tap the count to take one away.
- Hover over a problem to show **Solution** or **Mistake**. Click a problem to zoom it.
- Click a team at the bottom to rename it or fix its score. **Ctrl+Z** undoes.
- **T** pauses the timer, **+** adds 30 seconds, **B** blanks the screen, **F** is full screen, **S** opens settings.
- **Theme** (Light, Paper or Dark) is in Setup under **More settings** and in the in-game settings. Climb the Ladder uses the same choice.
- **Help** on the start screen, in Setup and in the in-game settings (or the **?** key) opens the full guide inside the game: Problem Sets, Setup and Gameplay.
- The game saves itself in the browser, so a reload picks up where you left off.
