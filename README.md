# VAR Room: you make the call

Every week brings the 5 most controversial incidents from the real gameweek. Each one is a top-down animated replay or a written match report, and you have **30 seconds** to answer the question VAR is checking. Some incidents show the question only after you click *Reveal question*, and the clock starts then.

- **Scored against the Laws of the Game.** A correct call is worth 100 points, plus up to 50 for speed. After each call you see the Law it hinges on and the reasoning.
- **Fan rage meter.** Every call goes against someone. Each fanbase's meter rises or falls with your decisions, and the end-of-week table shows who hates you most.
- **One puzzle a day, like Wordle.** Everyone gets the same puzzle on the same date, and your streak and past results are saved in your browser. Each puzzle is a single data file (`data/puzzles/2026-12-05.js`), with no code changes. See [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md).
- **Daily Laws quiz.** On days with no hand-made puzzle, the game picks 5 fictional incidents from `data/daily/pool.js` (40 so far, each used once per 8-day cycle). Add more in blocks of 5.
- **Leaderboard and fan split.** Same setup as the other Sportzine games: a Google Apps Script web app over a Google Sheet (`leaderboard/Code.gs`, setup steps at the top of that file). Paste its `/exec` URL into `js/config.js`. Empty turns both off.

## Run it

It's a static site with no build step and no dependencies.

```bash
npm run serve        # or: python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works.

### Deploy on GitHub Pages

Every push to `main` is validated and deployed by `.github/workflows/pages.yml` (Settings → Pages → Source: GitHub Actions). A week file with errors blocks the deploy. It is live at **https://var.thesportzine.com** (the `CNAME` file keeps the custom domain).

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Tests the leaderboard backend (`leaderboard/Code.gs`) against a fake Google Sheet |
| `npm run validate` | Checks every week file and the daily pool: schema, scoring, keyframes, offside-line zoom |
| `npm run build` | Writes `dist/var-room.html`, a single self-contained file |
| `npm run quiz` | Builds the 2026/27 quiz pages (`/pl2627`, `/gwN-pl2627`, `/<club>-pl2627`) into the repo root for a local preview. The deploy builds them into `_site`; they are not committed. Answers: `data/quiz/law-overrides.json` and `data/quiz/var-final.json` |

## Controls

<kbd>1</kbd>–<kbd>4</kbd> pick an answer · <kbd>L</kbd> draw offside lines · <kbd>Space</kbd> pause · <kbd>R</kbd> restart the replay · <kbd>Enter</kbd> next incident

## Layout

```
index.html            page shell. Add one <script> line per new week
css/style.css
js/engine.js          rules: calls, scoring, rage, ranks (no DOM; also used by the validator)
js/pitch.js           canvas renderer for top-down replays + offside-line freeze
js/app.js             screens: intro → 5 incidents → results
data/puzzles/*.js     one file per daily puzzle
scripts/              validator + single-file builder
```

Today's puzzle (`2026-12-05`) uses two real incidents from Arsenal 2–2 Manchester City (29 Nov 2026), written from match reporting. The fictional sample from the first build lives in `data/examples/` and isn't loaded.

Results are saved per puzzle in the browser (localStorage). Replaying a past puzzle from the archive doesn't change its saved score.
