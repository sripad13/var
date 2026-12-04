# Weekly content guide

Each daily puzzle is one data file. The game code never changes from day to day.

## Publishing a puzzle

The game has one puzzle per date. Today's puzzle appears on the home screen; past puzzles stay in the archive.

## The workflow

1. Pick 2–5 incidents people argued about most this weekend. Look for a mix: an offside, a handball or penalty shout, a red-card call, and at least one where the on-field call was right.
2. Copy last week's file to `data/puzzles/<YYYY-MM-DD>.js` (the date the puzzle goes live, for example `2026-12-12.js`).
3. For each incident, decide the format:
   - **replay**: a top-down animation you key-frame by hand (about 10 minutes for each incident once you're used to it; use a text report when you can't verify positions). Best for offsides, through balls and anything about positions.
   - **text**: a written match report plus a short list of key facts. Best for handballs, contact you can't see from above, and off-the-ball incidents.
4. Write the verdict straight from the Laws of the Game (theifab.com). Name the Law and section, and explain it in plain words.
5. Add one `<script src="data/weeks/<file>.js?v=dev"></script>` line in `index.html`, above `js/app.js`. Keep the `?v=dev`: the deploy swaps it for the commit id so players never get a stale copy.
6. Run `npm run validate`, then open `index.html` and play the week once yourself.
7. Commit and push. GitHub Pages serves the new week straight away.

> **Rights:** describe real incidents in your own words and draw your own top-down replays. Don't embed broadcast footage, stills or club crests. Use the clubs' real names and a colour swatch only.

## Week file

```js
VARRoom.addWeek({
  id: '2026-12-12',           // must match the file name (the puzzle date)
  title: 'Arsenal 2–2 Manchester City',
  dates: '29 Nov 2026',       // when the incidents happened
  sample: false,              // true shows the "sample week" notice
  clubs: {
    // id: { name, short, color (kit), gk (keeper kit), trim? (outline) }
    NOR: { name: 'Northvale', short: 'NOR', color: '#e23b3b', gk: '#facc15' },
  },
  incidents: [ /* exactly 5 */ ],
});
```

Pick kit colours that read well on green grass. For a dark kit, add `trim: '#e5e7eb'` so the player has a light outline.

## Incident

```js
{
  id: '2026-12-12-1',
  match: { home: 'NOR', away: 'HAR', minute: 88, score: '1–1' },
  title: 'Offside by an armpit?',            // the headline argument
  format: 'replay',                          // or 'text'
  onField: 'Goal disallowed. Flag up.',      // what the referee gave on the day
  brief: 'Optional hint shown under the replay.',

  // the VAR question, and 2–4 answers written for THIS incident
  question: 'Is Northvale #9 offside?',
  options: [
    // icon: goal | no-goal | penalty | red | yellow | offside | play-on
    { id: 'onside',    label: 'Onside: goal stands',  hint: 'Overturn the flag', icon: 'goal' },
    { id: 'offside',   label: 'Offside: no goal',     hint: 'The flag was right', icon: 'offside' },
    { id: 'too-close', label: 'Too close to overturn', hint: 'Stay with the on-field call', icon: 'no-goal' },
  ],

  // scoring: option id -> points (100 = correct; 1–99 = partial credit; missing = 0)
  points: { onside: 100 },

  // fan rage: how much each fanbase's meter moves for each answer.
  // Positive = angrier, negative = relief. Roughly 30–45 for "a call against us",
  // 50+ for an absurd call against us, -5 to -10 for relief.
  rage: {
    onside:      { home: -10, away: 38 },
    offside:     { home: 42, away: -8 },
    'too-close': { home: 34, away: -5 },
  },

  verdict: {
    headline: 'Onside: the goal stands',
    law: 'Law 11.1 — Offside position',
    explanation: 'Plain-English reasoning, with the restart if it matters.',
  },
}
```

### Writing good questions and answers

- Keep the question under about 40 characters and each answer under about 26, so it reads at a glance. The validator warns when these are exceeded.
- Set `reveal: true` on any incident that needs a detailed report. The player reads the report first, then clicks *Reveal question*, and the 30-second clock starts on that click. Short incidents, such as a replay where the question is obvious, can leave `reveal` out and start the clock immediately.

- Ask the question VAR is actually checking: "Is #9 offside?", "Should the penalty stand?", "Yellow or red?"
- Every answer should be something a fan would honestly argue for. Use real alternatives, not filler: the on-field call, the overturn, and the tempting wrong answer (such as "Penalty and red card" when the foul was outside the box).
- Combined outcomes are a single answer, for example `Penalty and red card` or `No penalty, yellow for #11`.
- Use partial credit for an answer that is nearly right, such as the right card but the wrong restart: `points: { red: 100, 'pen-red': 40 }`.
- Keep labels short enough to fit on a phone, and put the reason in `hint`.

### Text format

```js
format: 'text',
text: ['Paragraph one…', 'Paragraph two…'],
facts: ['Short fact VAR can see', '…'],      // optional bullet list
```

### Replay format

Coordinates are **metres** on a 105 × 68 pitch. `x = 0` is the left goal line and `x = 105` the right one. `y = 0` is the top touchline. **Always draw the attack going left to right**, toward `x = 105`.

Useful landmarks near the right-hand goal:

| Landmark | x | y |
|---|---|---|
| Penalty-area edge | 88.5 | 13.84 – 54.16 |
| Six-yard box edge | 99.5 | 24.84 – 43.16 |
| Penalty spot | 94 | 34 |
| Goal posts | 105 | 30.34 / 37.66 |
| Halfway line | 52.5 | – |

```js
replay: {
  view: { x: 60, y: 14, w: 45, h: 36 },   // the part of the pitch to show (metres)
  duration: 3.1,                           // seconds; loops after a short pause
  entities: [
    // side: 'home' | 'away' (which club's kit), role: 'gk' | 'ref' (optional)
    // track: [[time, x, y], ...]  keyframes in time order; the game fills in the frames between
    { id: 'S9', side: 'home', num: '9', highlight: true,
      track: [[0, 85, 33.5], [1.0, 87.6, 32], [2.0, 93, 30.6]] },
    { id: 'A10', side: 'away', num: '10', down: 2.75, track: [...] },  // falls over at 2.75 s
    { id: 'REF', role: 'ref', track: [[0, 74, 37], [3.1, 80, 35]] },
  ],
  ball: [[0, 64.8, 22.4], [1.0, 67.2, 23.2], [2.0, 92.4, 30.6]],
  captions: [[0, 'Text from t=0'], [1.0, 'Text from t=1.0']],
  links: [{ a: 'D5', b: 'A10', t0: 2.05, t1: 2.75, label: 'shirt pull' }],  // optional

  // optional: adds the "Draw lines" button and freezes on this moment after the call
  offsideCheck: {
    t: 1.0,                                 // the moment the ball is played
    zoom: { x: 85.4, y: 30.2, w: 4.4, h: 3.52 }, // must keep the same aspect ratio as view
    lines: [
      { x: 88.0, label: '2nd-last defender', kind: 'defender' },
      { x: 87.92, label: '#9 shoulder', kind: 'attacker' },
      { x: 88.35, label: '#9 arm', kind: 'ignored' },  // dashed: doesn't count
    ],
  },
}
```

Tips:

- Key-frame only the moments that matter (the pass, the touch, the contact). The game fills in the movement between them.
- Keep the ball about 0.8 m in front of whoever is dribbling, so it looks like it's at their feet.
- Keep replays under 4 seconds. The player has 30 seconds to answer each question.
- The validator warns about anything off the pitch, keyframes out of order, and a zoom whose aspect ratio doesn't match the view.
