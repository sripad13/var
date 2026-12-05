/* Daily puzzle: five real Premier League incidents from November 2026.
 * Ground truth = the Laws of the Game (IFAB, 2026/27), applied to the facts
 * in match reporting from the sources listed on each incident.
 * The Premier League's Key Match Incidents panel is not used for verdicts.
 * Partial credit (points below 100) is used where the Laws leave room for judgement.
 */
VARRoom.addPuzzle({
  id: '2026-12-05',
  title: 'Premier League weekend, November 2026',
  dates: 'Nov 2026',
  sample: false,
  clubs: {
    ARS: { name: 'Arsenal', short: 'ARS', color: '#ef0107', gk: '#f9fafb', trim: '#111827' },
    HUL: { name: 'Hull City', short: 'HUL', color: '#f5a623', gk: '#111827' },
    EVE: { name: 'Everton', short: 'EVE', color: '#2b5ea7', gk: '#facc15' },
    COV: { name: 'Coventry City', short: 'COV', color: '#59cbe8', gk: '#1e293b' },
    LIV: { name: 'Liverpool', short: 'LIV', color: '#c8102e', gk: '#fde047' },
    MUN: { name: 'Manchester United', short: 'MUN', color: '#da291c', gk: '#111827' },
    MCI: { name: 'Manchester City', short: 'MCI', color: '#6cabdd', gk: '#facc15' },
  },

  incidents: [
    // ------------------------------------------------------------ 1
    {
      id: '2026-12-05-1',
      match: { home: 'ARS', away: 'HUL', minute: '42', score: null },
      title: 'Havertz brought down in the box',
      format: 'text',
      onField: 'No penalty. Offside.',
      reveal: true,
      media: 'videos/2026-12-05-1.mp4',
      replay: {
        view: { x: 74, y: 22, w: 28, h: 24 }, duration: 3.6,
        entities: [
          { id: 'H29', side: 'home', num: '29', highlight: true, track: [[0, 82, 30], [1.0, 88.5, 33], [1.6, 89.2, 34], [3.6, 90, 35]] },
          { id: 'M32', side: 'away', num: '32', track: [[0, 84, 37], [1.0, 88, 35.4], [1.6, 89, 34.5], [3.6, 90.5, 35]] },
          { id: 'D', side: 'away', track: [[0, 93, 30], [3.6, 94, 31]] },
        ],
        ball: [[0, 74, 36], [2.2, 91, 35], [3.6, 91, 36]],
        captions: [[0, 'Havertz runs into the box'], [1.6, 'Mendy holds him back'], [2.6, 'Holding comes before any offside offence']],
      },
      question: 'Penalty to Arsenal?',
      options: [
        { id: 'pen', label: 'Penalty', icon: 'penalty' },
        { id: 'no-pen', label: 'No penalty (offside)', icon: 'offside' },
      ],
      text: [
        'At 42 minutes Kai Havertz is in the penalty area when Hull City’s Nobel Mendy holds him back.',
        'The referee gives no penalty, judging Havertz to be offside. A pitchside review is requested and still no penalty is given.',
      ],
      facts: [
        'Mendy’s holding action came in the box',
        'Havertz was in an offside position in the build-up',
        'The holding came before any offside offence by Havertz',
        'Pitchside review: no penalty',
      ],
      points: { pen: 100 },
      rage: {
        pen: { home: -10, away: 40 },
        'no-pen': { home: 45, away: -10 },
      },
      sources: [
        { name: 'Daily Cannon (quoting BBC analysis)', url: 'https://dailycannon.com/2026/11/arsenal-hull-city-havertz-penalty/' },
        { name: 'Irish News (PA)', url: 'https://irishnews.com/sport/soccer/kai-havertz-should-have-had-penalty-when-fouled-in-offside-position-panel-finds-S4ZEKH7QKJOQLBEEVOKE54BTYY/' },
      ],
      verdict: {
        headline: 'Penalty',
        law: 'Law 11 — Offside, and Law 12 — Holding',
        explanation:
          'Being in an offside position is not an offence. An offside player is only penalised once he becomes involved in active play. ' +
          'Here the holding came before any offside offence by Havertz, so the foul is the offence that counts, and it is a penalty in the box. ' +
          'Offside isn’t the answer, because the offside did not come first.',
      },
    },

    // ------------------------------------------------------------ 2
    {
      id: '2026-12-05-2',
      match: { home: 'EVE', away: 'COV', minute: '38', score: null },
      title: 'Tarkowski’s hair pull',
      format: 'text',
      onField: 'No penalty. Play on.',
      reveal: true,
      media: 'videos/2026-12-05-2.mp4',
      replay: {
        view: { x: 78, y: 24, w: 22, h: 22 }, duration: 3.2,
        entities: [
          { id: 'T', side: 'home', highlight: true, track: [[0, 84, 36], [1.2, 86, 35], [3.2, 86.5, 35]] },
          { id: 'Y', side: 'away', track: [[0, 88, 33], [1.2, 88.6, 34], [3.2, 89, 35]] },
        ],
        ball: [[0, 90, 30], [1.8, 92, 34], [3.2, 96, 36]],
        captions: [[0, 'Both players go for the high ball'], [1.4, 'Tarkowski holds Yirenkyi’s hair'], [2.6, 'No penalty given']],
      },
      question: 'What should the outcome be?',
      options: [
        { id: 'pen-yellow', label: 'Penalty and yellow', icon: 'yellow' },
        { id: 'pen', label: 'Penalty only', icon: 'penalty' },
        { id: 'pen-red', label: 'Penalty and red', icon: 'red' },
      ],
      text: [
        'At 38 minutes Everton’s James Tarkowski holds Coventry’s Caleb Yirenkyi by the hair as the attacker goes for the ball.',
        'No penalty is given, and VAR does not intervene.',
      ],
      facts: [
        'Tarkowski held Yirenkyi’s hair during the challenge',
        'Yirenkyi was challenging for the ball',
        'No penalty and no VAR intervention',
      ],
      points: { 'pen-yellow': 100, pen: 60, 'pen-red': 40 },
      rage: {
        'pen-yellow': { home: 40, away: -10 },
        pen: { home: 40, away: -10 },
        'pen-red': { home: 50, away: -10 },
      },
      sources: [
        { name: 'Sky Sports', url: 'https://www.skysports.com/share/13609067' },
      ],
      verdict: {
        headline: 'Penalty and yellow',
        law: 'Law 12 — Holding an opponent, and the caution and sending-off criteria',
        explanation:
          'Holding an opponent is a direct free kick, and inside the penalty area that is a penalty. ' +
          'A caution applies to a reckless challenge: one that shows disregard for the opponent’s safety. Pulling hair while the opponent challenges for the ball is reckless. ' +
          'A sending-off requires excessive force or brutality. The reports do not show either, so red is not supported by the Laws on these facts, though it is the view many fans take. ' +
          'Sky Sports’ breakdown quotes the same excessive-force threshold.',
      },
    },

    // ------------------------------------------------------------ 3
    {
      id: '2026-12-05-3',
      match: { home: 'LIV', away: 'MUN', minute: '8', score: null },
      title: 'Yoro’s early red card',
      format: 'text',
      onField: 'Red card for Leny Yoro.',
      reveal: true,
      media: 'videos/2026-12-05-3.mp4',
      replay: {
        view: { x: 60, y: 14, w: 45, h: 40 }, duration: 3.4,
        entities: [
          { id: 'I', side: 'home', highlight: true, track: [[0, 80, 34], [2.0, 92, 34], [3.4, 94, 34]] },
          { id: 'Y', side: 'away', track: [[0, 76, 30], [1.6, 88, 33], [2.2, 90, 33.5], [3.4, 91, 34]] },
          { id: 'GK', side: 'away', role: 'gk', track: [[0, 99, 34], [3.4, 100, 34]] },
        ],
        ball: [[0, 84, 34], [1.6, 92, 34.6], [3.4, 96, 34]],
        captions: [[0, 'Isak races towards goal'], [1.8, 'Yoro brings him down'], [2.6, 'Red card, later overturned']],
      },
      question: 'Is the red card right?',
      options: [
        { id: 'red', label: 'Red card stands', icon: 'red' },
        { id: 'yellow', label: 'Yellow card instead', icon: 'yellow' },
        { id: 'no-card', label: 'No card', icon: 'play-on' },
      ],
      text: [
        'Eight minutes into the match at Anfield, Manchester United’s Leny Yoro is sent off for fouling Alexander Isak as he runs towards goal.',
        'The referee, Sam Barrott, shows the red card. The FA’s independent regulatory commission later overturns the dismissal.',
      ],
      facts: [
        'Sent off in the 8th minute',
        'Foul on Isak as he raced towards goal',
        'Isak had a heavy touch on the ball',
        'Goalkeeper Lammens was likely to reach the ball first',
      ],
      points: { yellow: 100 },
      rage: {
        red: { home: -10, away: 55 },
        yellow: { home: 0, away: 15 },
        'no-card': { home: 30, away: -5 },
      },
      sources: [
        { name: 'Irish News (FA written reasons)', url: 'https://www.irishnews.com/sport/soccer/written-reasons-released-behind-refs-obvious-error-of-sending-off-leny-yoro-S44C2643DBIAJICZOTXQOZNM4I/' },
        { name: 'Express & Star (Howard Webb)', url: 'https://www.expressandstar.com/uk-sports/leny-yoros-red-card-ban-removed-but-howard-webb-backs-referees-decision-9371495' },
      ],
      verdict: {
        headline: 'Yellow card',
        law: 'Law 12 — Denying an obvious goal-scoring opportunity',
        explanation:
          'A red card for denying an obvious goal-scoring opportunity needs the chance to be obvious when judged on the listed factors: distance to goal, direction of play, likelihood of keeping or gaining control, and the location and number of defenders and attackers. ' +
          'Isak’s heavy touch and the goalkeeper’s likely claim on the ball weaken the control factor. ' +
          'The FA’s independent commission found the referee made an obvious error, so the red card was wrong on the Laws. A foul like this, without the obvious chance, is a caution. ' +
          'Howard Webb has said the red card was not clearly wrong, so this is contested.',
      },
    },

    // ------------------------------------------------------------ 4
    {
      id: '2026-12-05-4',
      match: { home: 'ARS', away: 'MCI', minute: '90+', score: '2–2' },
      title: 'Gyokeres’s arm in stoppage time',
      format: 'text',
      onField: 'No handball. Play on.',
      reveal: true,
      media: 'videos/2026-12-05-4.mp4',
      replay: {
        view: { x: 80, y: 20, w: 25, h: 28 }, duration: 3.4,
        entities: [
          { id: 'G', side: 'away', highlight: true, track: [[0, 90, 36], [1.0, 97, 33], [1.6, 99, 32], [3.4, 99, 32]] },
          { id: 'Y', side: 'home', track: [[0, 96, 30], [1.6, 100, 31], [3.4, 100, 31]] },
        ],
        ball: [[0, 92, 36], [1.4, 100, 32], [1.8, 98, 36], [3.4, 96, 40]],
        captions: [[0, 'Corner into the box'], [1.6, 'Gvardiol heads goal-bound'], [2.2, 'Ball hits Gyökeres’s raised arm'], [2.9, 'VAR: arm in a natural position']],
      },
      question: 'Handball by Gyokeres?',
      options: [
        { id: 'play-on', label: 'No handball', icon: 'play-on' },
        { id: 'pen', label: 'Penalty', icon: 'penalty' },
        { id: 'pen-red', label: 'Penalty and red', icon: 'red' },
      ],
      text: [
        'Deep into stoppage time, Viktor Gyokeres is in the box when Josko Gvardiol heads a goal-bound ball from a corner.',
        'Gyokeres blocks it with his arm raised up by his neck. The ball strikes his arm and is cleared. The officials judge his arm to be in a natural position and the contact not deliberate, so there is no handball.',
      ],
      facts: [
        'Gvardiol’s header was goal-bound from close range',
        'Gyokeres’s arm was raised up by his neck',
        'Referee: no handball; VAR: natural position, not deliberate',
        'Manchester City appealed for a penalty',
      ],
      points: { pen: 100, 'pen-red': 40 },
      rage: {
        'play-on': { home: -10, away: 40 },
        pen: { home: 45, away: -10 },
        'pen-red': { home: 55, away: -10 },
      },
      sources: [
        { name: 'ESPN', url: 'https://www.espn.co.uk/football/story?id=50634488' },
        { name: 'Sky Sports', url: 'https://www.skysports.com/share/13618120' },
        { name: 'Sports Mole (Dermot Gallagher)', url: 'https://www.sportsmole.co.uk/football/man-city/news/easier-to-give-a-penalty-former-pl-referee-baffled-by-gyokeres-var-error_610216.html' },
      ],
      verdict: {
        headline: 'Penalty',
        law: 'Law 12 — Handling the ball',
        explanation:
          'The test is whether the hand or arm makes the body unnaturally bigger, meaning the position is not a consequence of, or justified by, the body movement in that situation. ' +
          'Gyokeres’s arm was raised up by his neck while he blocked a goal-bound header, which is not a natural result of that movement. So the Laws give a penalty. ' +
          'A red card needs a deliberate handball that denies a goal. The officials judged the contact not deliberate, so the penalty stands alone.',
      },
    },

    // ------------------------------------------------------------ 5
    {
      id: '2026-12-05-5',
      match: { home: 'ARS', away: 'MCI', minute: '83', score: '1–2' },
      title: 'Timber’s equaliser',
      format: 'text',
      onField: 'Goal to Arsenal. 2–2.',
      reveal: true,
      media: 'videos/2026-12-05-5.mp4',
      replay: {
        view: { x: 80, y: 18, w: 25, h: 30 }, duration: 3.6,
        entities: [
          { id: 'E', side: 'home', track: [[0, 105, 0], [3.6, 105, 0]] },
          { id: 'T', side: 'home', highlight: true, track: [[0, 96, 26], [1.8, 100, 28], [3.6, 101, 28]] },
          { id: 'GA', side: 'home', track: [[0, 98, 34], [3.6, 99, 34]] },
          { id: 'D', side: 'away', role: 'gk', track: [[0, 103, 30], [1.3, 104, 32], [3.6, 104, 32]] },
        ],
        ball: [[0, 105, 0], [1.2, 99, 30], [1.9, 101, 28], [3.2, 105, 33]],
        captions: [[0, 'Corner from Eze'], [1.2, 'Donnarumma misses the ball'], [2.2, 'Ball off Timber, into the net'], [3.0, 'VAR checks; goal stands']],
      },
      question: 'Does the goal stand?',
      options: [
        { id: 'goal', label: 'Goal stands', icon: 'goal' },
        { id: 'hand', label: 'Disallowed: handball', icon: 'no-goal' },
        { id: 'foul', label: 'Disallowed: keeper foul', icon: 'no-goal' },
      ],
      text: [
        'At the 83rd minute Arsenal take a corner from Eberechi Eze. Manchester City goalkeeper Gianluigi Donnarumma tries to intercept the ball and misses it.',
        'Jurrien Timber gets to the far post and bundles the ball in. City appeal for handball and for a foul on the keeper, and VAR checks both.',
      ],
      facts: [
        'Score 1–2 to City before the goal',
        'Donnarumma missed the ball after a slight push from Gabriel',
        'Reports differ on where the ball hit Timber: hip, thigh or hand',
        'VAR checked for handball and a possible foul; the goal was allowed',
      ],
      points: { goal: 100 },
      rage: {
        goal: { home: -10, away: 40 },
        hand: { home: 50, away: -10 },
        foul: { home: 45, away: -10 },
      },
      sources: [
        { name: 'Goal via LiveScore', url: 'https://www.livescore.com/en/news/football/premier-league/jurrien-timber-scores-hugely-important-goal-in-nail-biting-clash-with-man-city-goal/' },
        { name: 'TimesLIVE', url: 'https://www.timeslive.co.za/sport/soccer/2026-11-29-var-drama-as-arsenal-and-man-city-settle-for-2-2-draw/' },
        { name: 'Irish News', url: 'https://www.irishnews.com/sport/soccer/enzo-maresca-waiting-for-apology-over-decision-in-man-citys-draw-at-arsenal-SGML2CGWXFMMNCO3C3HX2DHDV4/' },
      ],
      verdict: {
        headline: 'Goal stands',
        law: 'Law 12 — Handling the ball, and Law 12 — Fouls and misconduct',
        explanation:
          'A handball needs the hand or arm to be deliberately moved towards the ball, or to be in an unnatural position. The reports describe the ball hitting Timber after Donnarumma missed it, which points to accidental contact, so there is no handball. ' +
          'On the keeper, the reported contact is a slight push by Gabriel. If that did not stop Donnarumma reaching the ball, it is not a foul and the goal stands. If it did impede him, it would be a foul and the goal would be disallowed. The reports do not settle that.',
      },
    },
  ],
});
