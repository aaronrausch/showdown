# Showdown

A chili-themed review game for a 5th grade class, played on a classroom projector. Every student answers every round on a whiteboard, picking a heat level (Mild, Medium, Spicy, and optionally Extra Spicy and Ghost Pepper). Scoring takes one or two clicks a round.

Live at https://aaronrausch.github.io/showdown/ (GitHub Pages, deployed from `main`, repo root). A push to `main` updates the live site a minute or two later.

## Status

Built and live since 2026-12-08. Themes (Light, Paper, Dark, one choice shared with Climb the Ladder under `chiliGames.theme.v1`) and Help (a full page with Problem Sets, Setup and Gameplay tabs, words in `js/help.js`) were added on 2026-12-09; see Themes and Help in `PLAN.md`. `PLAN.md` is the full spec: rounds, who plays, scoring, random picks, screens, settings, the shared question-set format, the look, controls, technical plan, build order and tests. Follow it. If something in it turns out not to work, ask before changing the design.

## Working style

Before a medium or large change, ask questions until the request is clear, then restate it in your own words before starting.

## Rules that don't change

- Plain HTML, CSS and JavaScript. No build step, no dependencies, no frameworks, no `fetch`. It must run from GitHub Pages and from a downloaded copy opened as a file.
- `js/levels.js` and `js/sets.js` are shared with `aaronrausch/climb-the-ladder` and must stay identical in both repos. Whichever game is built first writes them; the other copies them. A fix to either goes into both.
- The repo is public. No student names or student information, ever.
- The look is clean and white: minimal, elegant, understated (see Look in `PLAN.md`), and Light is the default theme. Paper and Dark change colors only, through the tokens in `css/style.css`; a new color is a token with a value in all three themes. The Light look: off-white page, white sheets, near-black text, Lexend. Levels share one sheet split by thin light gray rules (columns for 1 to 3, a grid for 4 and 5), every level laid out the same way. Text follows one type scale (see Look): five interface sizes and a ladder of problem sizes, never smaller than 24 px at 1920 × 1080; when something won't fit, change the layout before shrinking text. Depth is the faintest grain, shadows and sheen. Settings are aligned label-and-control rows. The heat colors `#F7CD52` / `#F59B3C` / `#E85A3A` (plus Extra Spicy and Ghost Pepper; richer than the slide's pastels, chosen 2026-12-09) and small chilis drawn in SVG (never emoji) appear only where they mean something: level pills, answer highlights, scoring tiles. No heavy ink outlines, visible drop shadows or gradients. Little text on screen. The teacher let go of the original chili slide (`docs/inspiration-slide.png`) on 2026-12-08: don't copy it.
- Copy `fonts/` (Lexend variable woff2 and OFL.txt) from `aaronrausch/treasure-hunt`. Team colors and segmented-control style also match Treasure Hunt.

## Testing

Serve the folder (`python3 -m http.server`) and check it at 1920 × 1080, 1366 × 768, 1280 × 800 and 1024 × 768. Run `node tests/sets.test.js` and `node tests/help.test.js`. The full checklist is in `PLAN.md`.
