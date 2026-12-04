/* SAMPLE WEEK — fictional clubs and incidents that show off every format.
 * Copy this file to data/weeks/<year>-w<NN>.js, swap in the weekend's real
 * talking points, add a <script> tag in index.html, and run `npm run validate`.
 * Schema: docs/CONTENT_GUIDE.md
 */
VARRoom.addPuzzle({
  id: '2026-w49',
  title: 'Gameweek 14',
  dates: '5–7 Dec 2026',
  sample: true,
  clubs: {
    NOR: { name: 'Northvale', short: 'NOR', color: '#e23b3b', gk: '#facc15' },
    HAR: { name: 'Harbour City', short: 'HAR', color: '#60c3f5', gk: '#111827', trim: '#0b3a5c' },
    BRP: { name: 'Brindle Park', short: 'BRP', color: '#f472b6', gk: '#a3e635' },
    FEN: { name: 'Fenwick United', short: 'FEN', color: '#f8fafc', gk: '#f97316' },
    KIN: { name: 'Kingsmere', short: 'KIN', color: '#a78bfa', gk: '#fde047' },
    ASH: { name: 'Ashford Rovers', short: 'ASH', color: '#fbbf24', gk: '#1e293b' },
    EAS: { name: 'Eastbrook', short: 'EAS', color: '#1e3a8a', gk: '#f472b6', trim: '#e5e7eb' },
    WES: { name: 'Westport Albion', short: 'WES', color: '#fb923c', gk: '#22d3ee' },
    THN: { name: 'Thornbury', short: 'THN', color: '#9f1239', gk: '#a3e635', trim: '#fecdd3' },
    CAL: { name: 'Calder Vale', short: 'CAL', color: '#2dd4bf', gk: '#7c3aed' },
  },

  incidents: [
    // ------------------------------------------------------------------ 1
    {
      id: 'w49-1',
      match: { home: 'NOR', away: 'HAR', minute: 88, score: '1–1' },
      title: 'Offside by an armpit?',
      format: 'replay',
      onField: 'Goal disallowed. The assistant raises the flag against Northvale #9.',
      brief: 'Watch #9 when #8 releases the pass. Use “Draw lines” to freeze the moment the ball is played.',
      replay: {
        view: { x: 60, y: 14, w: 45, h: 36 },
        duration: 3.1,
        entities: [
          { id: 'M8', side: 'home', num: '8', track: [[0, 64, 22], [1.0, 66.5, 23], [3.1, 71, 25]] },
          { id: 'S9', side: 'home', num: '9', highlight: true, zoomTag: 'NOR #9',
            track: [[0, 85.0, 33.5], [1.0, 87.62, 33.2], [2.0, 93, 30.6], [2.5, 95.2, 31.2], [3.1, 96.5, 32]] },
          { id: 'W7', side: 'home', num: '7', track: [[0, 81, 47], [1.0, 85.5, 46], [3.1, 92, 43]] },
          { id: 'D4', side: 'away', num: '4', track: [[0, 86.0, 27.5], [1.0, 86.9, 28], [2.0, 89.5, 29.6], [3.1, 93.5, 31]] },
          { id: 'D5', side: 'away', num: '5', zoomTag: 'HAR #5 (2nd-last defender)',
            track: [[0, 87.2, 38.2], [1.0, 87.72, 36.8], [2.0, 91, 36], [3.1, 95, 34]] },
          { id: 'D3', side: 'away', num: '3', track: [[0, 84.5, 48], [1.0, 86, 46.5], [3.1, 90, 44]] },
          { id: 'D6', side: 'away', num: '6', track: [[0, 70, 25], [1.0, 69, 24.5], [3.1, 76, 27]] },
          { id: 'GK', side: 'away', role: 'gk', num: '1', track: [[0, 101.5, 34], [2.0, 101, 32.5], [2.5, 100.6, 32], [3.1, 101.6, 34.6]] },
          { id: 'REF', role: 'ref', track: [[0, 74, 37], [3.1, 80, 35]] },
        ],
        ball: [[0, 64.8, 22.4], [1.0, 67.2, 23.2], [2.0, 92.4, 30.6], [2.5, 94.6, 31.0], [3.0, 105.4, 36.0], [3.1, 105.6, 36.1]],
        captions: [
          [0, 'Northvale #8 looks up on the half-turn'],
          [1.0, 'Through ball — #9 is level with the last line'],
          [2.0, '#9 takes one touch'],
          [2.5, 'Shot, low across the keeper'],
          [3.0, 'In the net — but the flag is up'],
        ],
        offsideCheck: {
          t: 1.0,
          zoom: { x: 84, y: 31.8, w: 8, h: 6.4 },
          lines: [
            { x: 88.35, label: '#9 left arm', kind: 'ignored' },
            { x: 88.0, label: 'HAR #5 heel (2nd-last defender)', kind: 'defender' },
            { x: 87.92, label: '#9 left shoulder', kind: 'attacker' },
            { x: 87.7, label: '#9 right foot', kind: 'attacker' },
          ],
        },
      },
      question: 'Is Northvale #9 offside?',
      options: [
        { id: 'onside', label: 'Onside: goal stands', hint: 'Overturn the flag', icon: 'goal' },
        { id: 'offside', label: 'Offside: no goal', hint: 'The flag was right', icon: 'offside' },
        { id: 'too-close', label: 'Too close to overturn', hint: 'Stay with the on-field call', icon: 'no-goal' },
      ],
      points: { onside: 100 },
      rage: {
        onside: { home: -10, away: 38 },
        offside: { home: 42, away: -8 },
        'too-close': { home: 34, away: -5 },
      },
      verdict: {
        headline: 'Onside — the goal stands',
        law: 'Law 11.1 — Offside position',
        explanation:
          'Only the head, body and feet count for offside. Arms do not, and the arm starts at the bottom of the armpit. ' +
          '#9’s arm is ahead of the second-last defender, but his shoulder and right foot are not. So he is level or behind, and onside. ' +
          'Offside is a matter of fact, so the “clear and obvious” threshold doesn’t apply. VAR should overturn the flag and award the goal.',
      },
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'w49-2',
      match: { home: 'BRP', away: 'FEN', minute: 62, score: '0–0' },
      title: 'Arm up, cross blocked',
      format: 'text',
      onField: 'Corner kick to Fenwick. The referee was unsighted.',
      text: [
        'A Fenwick winger whips a first-time cross from the right edge of the Brindle Park penalty area.',
        'A Brindle centre-back, about 9 metres away and facing the ball, jumps to block with his left arm raised above shoulder height.',
        'The ball hits his upper arm, well below the armpit, and goes behind for a corner.',
      ],
      facts: [
        'Distance to the crosser: about 9 m',
        'Arm position: above the shoulder, away from the body',
        'Contact point: upper arm, below the armpit',
        'No attacker had a clear run on goal',
      ],
      question: 'Is this a handball penalty?',
      options: [
        { id: 'pen', label: 'Penalty', hint: 'Handball offence', icon: 'penalty' },
        { id: 'pen-red', label: 'Penalty and red card', hint: 'Handball that denied a goal', icon: 'red' },
        { id: 'corner', label: 'No handball', hint: 'The corner stands', icon: 'play-on' },
      ],
      points: { pen: 100, 'pen-red': 40 },
      rage: {
        pen: { home: 40, away: -10 },
        'pen-red': { home: 60, away: -10 },
        corner: { home: -5, away: 34 },
      },
      verdict: {
        headline: 'Penalty to Fenwick',
        law: 'Law 12.1 — Handling the ball',
        explanation:
          'A player commits a handball offence when the hand or arm makes the body unnaturally bigger. ' +
          'An arm above shoulder height usually counts as that. At 9 metres the defender had time to see the cross coming. ' +
          'It is a direct free-kick offence inside his own area, so it is a penalty. ' +
          'It is not a red card, because the cross did not deny an obvious goal-scoring opportunity.',
      },
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'w49-3',
      match: { home: 'KIN', away: 'ASH', minute: 71, score: '2–1' },
      title: 'Down too easily?',
      format: 'replay',
      onField: 'Penalty to Ashford Rovers.',
      brief:
        'Close-up angle (not shown): Kingsmere #4 pulls his right leg back before any contact. ' +
        'Ashford #11’s trailing foot clips his own standing leg.',
      replay: {
        view: { x: 74, y: 13, w: 31, h: 32 },
        duration: 2.8,
        entities: [
          { id: 'A11', side: 'away', num: '11', highlight: true, down: 1.85,
            track: [[0, 79.5, 21.5], [1.0, 85.8, 24.6], [1.6, 89.9, 27.6], [1.85, 91.0, 28.5], [2.8, 91.6, 29]] },
          { id: 'D4', side: 'home', num: '4',
            track: [[0, 88.5, 31.5], [1.0, 89.2, 30.4], [1.5, 90.1, 30.1], [1.85, 90.4, 30.4], [2.8, 90.6, 30.6]] },
          { id: 'D2', side: 'home', num: '2', track: [[0, 84, 18], [1.0, 86.5, 21.5], [2.8, 89.5, 25.5]] },
          { id: 'D5', side: 'home', num: '5', track: [[0, 93, 38.5], [1.85, 92, 35], [2.8, 92.2, 34]] },
          { id: 'A9', side: 'away', num: '9', track: [[0, 90, 40], [1.85, 94.5, 37], [2.8, 95, 36]] },
          { id: 'GK', side: 'home', role: 'gk', num: '1', track: [[0, 102, 34], [1.85, 100.4, 32.2], [2.8, 99.4, 31.4]] },
          { id: 'REF', role: 'ref', track: [[0, 79, 39], [1.85, 83.5, 37], [2.8, 86, 35.5]] },
        ],
        ball: [[0, 80.4, 21.9], [1.0, 86.7, 25.1], [1.6, 90.8, 28.0], [1.85, 92.2, 28.9], [2.8, 99.0, 31.2]],
        captions: [
          [0, 'Ashford #11 drives into the box'],
          [1.2, 'Kingsmere #4 shapes to tackle, then pulls out'],
          [1.85, '#11 goes down. The referee points to the spot'],
          [2.3, 'The ball runs through to the keeper'],
        ],
      },
      question: 'Should the penalty stand?',
      options: [
        { id: 'stands', label: 'Penalty stands', hint: 'Foul by Kingsmere #4', icon: 'penalty' },
        { id: 'sim', label: 'No penalty, yellow for #11', hint: 'Simulation', icon: 'yellow' },
        { id: 'no-pen', label: 'No penalty, no card', hint: 'Just a fall', icon: 'play-on' },
      ],
      points: { sim: 100, 'no-pen': 50 },
      rage: {
        stands: { home: 40, away: -10 },
        sim: { home: -10, away: 40 },
        'no-pen': { home: -5, away: 30 },
      },
      verdict: {
        headline: 'No penalty — simulation',
        law: 'Law 12.3 — Unsporting behaviour (simulation)',
        explanation:
          'There was no contact from the defender, so there is no foul. VAR should recommend an on-field review and cancel the penalty. ' +
          'Trying to deceive the referee by pretending to be fouled is a caution, so #11 gets a yellow card. ' +
          'Play restarts with an indirect free kick to Kingsmere.',
      },
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'w49-4',
      match: { home: 'EAS', away: 'WES', minute: 34, score: '0–0' },
      title: 'Last man, shirt in hand',
      format: 'replay',
      onField: 'Free kick to Westport, 23 m out. Yellow card to Eastbrook #5.',
      brief: 'Watch where the holding starts and ends, and how many Eastbrook outfield players can get back.',
      replay: {
        view: { x: 54, y: 12, w: 51, h: 42 },
        duration: 3.4,
        entities: [
          { id: 'P6', side: 'away', num: '6', track: [[0, 56, 41], [0.6, 57.6, 40.4], [3.4, 60, 40]] },
          { id: 'A10', side: 'away', num: '10', highlight: true, down: 2.75,
            track: [[0, 62, 30], [0.6, 64.5, 30.8], [1.6, 72.2, 32.4], [2.4, 78.8, 33.2], [2.75, 80.6, 33.4], [3.4, 81.2, 33.6]] },
          { id: 'D5', side: 'home', num: '5',
            track: [[0, 64.2, 33.6], [0.6, 66, 34], [1.6, 72.4, 34.4], [2.4, 78.4, 34.6], [2.75, 79.8, 34.8], [3.4, 80.6, 35.2]] },
          { id: 'D3', side: 'home', num: '3', track: [[0, 60, 52], [1.6, 64, 50], [3.4, 70, 47]] },
          { id: 'D8', side: 'home', num: '8', track: [[0, 55, 30], [1.6, 60, 31], [3.4, 66, 32]] },
          { id: 'GK', side: 'home', role: 'gk', num: '1', track: [[0, 100.5, 34], [2.0, 98, 34], [3.4, 96.6, 33.8]] },
          { id: 'REF', role: 'ref', track: [[0, 54.5, 26], [3.4, 70, 30]] },
        ],
        ball: [[0, 56.7, 41.2], [0.6, 58.3, 40.4], [1.6, 73.2, 32.4], [2.4, 79.9, 33.1], [2.75, 82.4, 33.4], [3.4, 86.0, 33.7]],
        links: [{ a: 'D5', b: 'A10', t0: 2.05, t1: 2.75, label: 'shirt pull' }],
        captions: [
          [0, 'Westport #6 has time on the ball'],
          [0.6, 'Through ball over the top'],
          [1.6, '#10 takes it in stride and is clear of the covering defender'],
          [2.05, 'Eastbrook #5 grabs a handful of shirt'],
          [2.75, '#10 goes down, 24 m out and central'],
        ],
      },
      question: 'What should Eastbrook #5 get?',
      options: [
        { id: 'yellow', label: 'Yellow card', hint: 'Keep the on-field call', icon: 'yellow' },
        { id: 'red', label: 'Red card', hint: 'Denying an obvious goal-scoring chance', icon: 'red' },
        { id: 'pen-red', label: 'Penalty and red card', hint: 'Foul in the box', icon: 'penalty' },
        { id: 'no-foul', label: 'No foul', hint: 'Play on', icon: 'play-on' },
      ],
      points: { red: 100, 'pen-red': 40 },
      rage: {
        yellow: { home: 0, away: 35 },
        red: { home: 45, away: -10 },
        'pen-red': { home: 60, away: -5 },
        'no-foul': { home: -5, away: 45 },
      },
      verdict: {
        headline: 'Red card — DOGSO',
        law: 'Law 12.3 — Denying an obvious goal-scoring opportunity',
        explanation:
          'The pull happens outside the penalty area, so it cannot be a penalty. #10 was running straight at goal with the ball under control, ' +
          'and no other defender could catch him. That is an obvious goal-scoring opportunity. ' +
          'Holding is not an attempt to play the ball, so the punishment is a sending-off, not a yellow. ' +
          'VAR upgrades the card, and Westport keep the free kick.',
      },
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'w49-5',
      match: { home: 'THN', away: 'CAL', minute: 78, score: '1–1' },
      title: 'Screen in front of the keeper',
      format: 'text',
      onField: 'Goal to Calder Vale.',
      text: [
        'Calder Vale #8 shoots from 25 metres. The ball skids into the bottom corner.',
        'Teammate #19 is in an offside position when the shot is struck. He is standing about 2 metres in front of the Thornbury goalkeeper, directly between him and the ball.',
        '#19 never touches the ball and doesn’t move. The keeper only reacts once the ball has passed #19.',
      ],
      facts: [
        '#19 was in an offside position when #8 shot',
        'No touch from #19',
        '#19 stood in the keeper’s line of sight',
        'The keeper’s reaction was visibly delayed',
      ],
      question: 'Should the goal stand?',
      options: [
        { id: 'goal', label: 'Goal stands', hint: '#19 didn’t touch the ball', icon: 'goal' },
        { id: 'offside', label: 'Offside: no goal', hint: '#19 blocked the keeper’s view', icon: 'offside' },
        { id: 'foul', label: 'Foul on the keeper: no goal', hint: 'Free kick to Thornbury', icon: 'no-goal' },
      ],
      points: { offside: 100 },
      rage: {
        goal: { home: 40, away: -10 },
        offside: { home: -10, away: 42 },
        foul: { home: -5, away: 40 },
      },
      verdict: {
        headline: 'Offside — no goal',
        law: 'Law 11.2 — Interfering with an opponent',
        explanation:
          'A player in an offside position commits an offence if he stops an opponent from playing the ball by clearly blocking his line of vision. ' +
          'He doesn’t have to touch the ball. #19 stood in the keeper’s eyeline and the keeper’s reaction was visibly delayed. ' +
          'VAR should disallow the goal, and Thornbury restart with an indirect free kick.',
      },
    },
  ],
});
