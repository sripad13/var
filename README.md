# VAR Room: you make the call

Every week brings the 5 most controversial incidents from the real gameweek. Each one is a top-down animated replay or a written match report, and you have **20 seconds** to answer the question VAR is checking: *Is he offside? Should the penalty stand? Yellow or red?* Each incident comes with its own answers.

- **Scored against the Laws of the Game.** A correct call is worth 100 points, plus up to 50 for speed. After each call you see the Law it hinges on and the reasoning.
- **Fan rage meter.** Every call goes against someone. Each fanbase's meter rises or falls with your decisions, and the end-of-week table shows who hates you most.
- **New content every week, no new code.** A gameweek is a single data file (`data/weeks/2026-w49.js`). See [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md).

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
| `npm run validate` | Checks every week file: schema, scoring, keyframes, offside-line zoom |
| `npm run build` | Writes `dist/var-room.html`, a single self-contained file |

## Controls

<kbd>1</kbd>–<kbd>4</kbd> pick an answer · <kbd>L</kbd> draw offside lines · <kbd>Space</kbd> pause · <kbd>R</kbd> restart the replay · <kbd>Enter</kbd> next incident

## Layout

```
index.html            page shell. Add one <script> line per new week
css/style.css
js/engine.js          rules: calls, scoring, rage, ranks (no DOM; also used by the validator)
js/pitch.js           canvas renderer for top-down replays + offside-line freeze
js/app.js             screens: intro → 5 incidents → results
data/weeks/*.js       one file per gameweek
scripts/              validator + single-file builder
```

The included week (`2026-w49`) is a **sample** with made-up clubs. It covers each format: an offside decided by an arm, a handball, simulation, DOGSO and a keeper screened in an offside position.

Results are saved per week in the browser (localStorage). Replaying a finished week counts as practice.
