/* Daily puzzle: five real Premier League incidents from November 2026.
 * Ground truth = the Laws of the Game (IFAB, 2026/27), applied to the facts
 * reported in match coverage. The Premier League's KMI panel is NOT used.
 * Where a fact is not fully reported, the verdict says so and the answer
 * scoring allows partial credit where the Laws leave room for judgement.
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
        'The referee judged Havertz offside',
        'Pitchside review: no penalty',
      ],
      points: { pen: 100 },
      rage: {
        pen: { home: -10, away: 40 },
        'no-pen': { home: 45, away: -10 },
      },
      verdict: {
        headline: 'Penalty',
        law: 'Law 11 — Offside, and Law 12 — Holding',
        explanation:
          'Under the offside Law, an offside player is only penalised once he becomes involved in active play. ' +
          'Where an offside player is fouled before that point, while moving towards the ball, the foul is the offence that gets penalised. ' +
          'Holding in the box is a direct free kick, so it is a penalty. The reports do not say whether Havertz was already playing the ball, so this rests on the reported sequence.',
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
      question: 'What should the outcome be?',
      options: [
        { id: 'pen', label: 'Penalty only', icon: 'penalty' },
        { id: 'pen-yellow', label: 'Penalty and yellow', icon: 'yellow' },
        { id: 'none', label: 'No penalty', icon: 'play-on' },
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
      points: { pen: 100, 'pen-yellow': 80 },
      rage: {
        pen: { home: 40, away: -10 },
        'pen-yellow': { home: 40, away: -10 },
        none: { home: -10, away: 45 },
      },
      verdict: {
        headline: 'Penalty',
        law: 'Law 12 — Holding an opponent, and the caution criteria',
        explanation:
          'Holding an opponent is a direct free kick, and inside the penalty area that is a penalty. Pulling Yirenkyi’s hair while he challenged for the ball is holding. ' +
          'A caution needs reckless or unsporting conduct, which means acting with disregard for the danger to the opponent. ' +
          'The reports do not show how hard or how deliberate the pull was, so the yellow card is a judgement call. A penalty alone is the strongest reading of the Laws on these facts.',
      },
    },

    // ------------------------------------------------------------ 3
    {
      id: '2026-12-05-3',
      match: { home: 'LIV', away: 'MUN', minute: 'first 13', score: null },
      title: 'Yoro’s early red card',
      format: 'text',
      onField: 'Red card for Leny Yoro.',
      reveal: true,
      question: 'Is the red card right?',
      options: [
        { id: 'red', label: 'Red card stands', icon: 'red' },
        { id: 'yellow', label: 'Yellow card instead', icon: 'yellow' },
        { id: 'no-card', label: 'No card', icon: 'play-on' },
      ],
      text: [
        'Within the first 13 minutes at Anfield, Manchester United’s Leny Yoro is sent off for a professional foul on Alexander Isak.',
        'The referee, Sam Barrott, shows the red card. The FA regulatory commission later overturns it.',
      ],
      facts: [
        'Sent off in the first 13 minutes',
        'Professional foul on Isak',
        'Isak had a heavy touch on the ball',
        'The goalkeeper was likely to win the ball',
      ],
      points: { yellow: 100 },
      rage: {
        red: { home: -10, away: 55 },
        yellow: { home: 0, away: 15 },
        'no-card': { home: 30, away: -5 },
      },
      verdict: {
        headline: 'Yellow card',
        law: 'Law 12 — Denying an obvious goal-scoring opportunity',
        explanation:
          'A red card for denying an obvious goal-scoring opportunity needs the listed factors to point to a clear chance: distance to goal, the direction of play, the likelihood of keeping or gaining control of the ball, and the location and number of defenders and attackers. ' +
          'Isak had a heavy touch, and the goalkeeper was likely to win the ball, so the chance was not clearly one that would be lost to the foul. ' +
          'A professional foul that does not meet that test is a caution. This verdict rests on the match reports rather than footage.',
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
      question: 'Handball by Gyokeres?',
      options: [
        { id: 'play-on', label: 'No handball', icon: 'play-on' },
        { id: 'pen', label: 'Penalty', icon: 'penalty' },
        { id: 'pen-yellow', label: 'Penalty and yellow', icon: 'yellow' },
      ],
      text: [
        'Deep into stoppage time, Viktor Gyokeres is in the box when Josko Gvardiol heads a goal-bound ball at close range.',
        'Gyokeres blocks it near the goal line. The ball appears to strike his arms, which are held out from his body.',
        'The ball drops and is cleared. The officials judge his arms to be in a natural position and the contact not deliberate, so there is no handball.',
      ],
      facts: [
        'Header from Gvardiol at close range, on the goal line',
        'Arms held out from the body',
        'Referee: natural arm position, contact not deliberate',
        'VAR review: no handball, left arm tucked in',
      ],
      points: { 'play-on': 100 },
      rage: {
        'play-on': { home: -10, away: 40 },
        pen: { home: 45, away: -10 },
        'pen-yellow': { home: 50, away: -10 },
      },
      verdict: {
        headline: 'No handball',
        law: 'Law 12 — Handling the ball',
        explanation:
          'The test is whether the hand or arm makes the body unnaturally bigger, meaning the position is not justified by the body movement for that situation. ' +
          'Arms held out while he jumped to block a close header are a body movement made to meet the ball, so on the reported facts the position is justified. ' +
          'Because the test is about the situation, this is a close call.',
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
      question: 'Does the goal stand?',
      options: [
        { id: 'goal', label: 'Goal stands', icon: 'goal' },
        { id: 'hand', label: 'Disallowed: handball', icon: 'no-goal' },
        { id: 'foul', label: 'Disallowed: keeper foul', icon: 'no-goal' },
      ],
      text: [
        'At the 83rd minute Arsenal have a corner. Manchester City keeper Gianluigi Donnarumma comes to punch the ball clear but misses it.',
        'The ball strikes Jurrien Timber, who knocks it into the net at the far post.',
        'VAR checks for a foul on the keeper and a handball by Timber. It finds no foul and no conclusive evidence of a handball, so the goal stands.',
      ],
      facts: [
        'Corner kick to Arsenal, 83rd minute',
        'Donnarumma’s punch missed the ball',
        'Ball struck Timber before it went in',
        'Gabriel’s elbow was on Donnarumma’s neck as the keeper went for the ball; no decision on it is reported',
      ],
      points: { goal: 100 },
      rage: {
        goal: { home: -10, away: 40 },
        hand: { home: 50, away: -10 },
        foul: { home: 45, away: -10 },
      },
      verdict: {
        headline: 'Goal stands',
        law: 'Law 12 — Handling the ball, and Law 12 — Fouls',
        explanation:
          'Timber did not move his arm towards the ball; it struck him after Donnarumma’s punch. The handball test needs the arm to make the body unnaturally bigger, and the reports do not show that. ' +
          'Donnarumma’s punch was a fair attempt at the ball. Gabriel’s elbow on the keeper’s neck is the open question: careless contact is not punished, and reckless or excessive force is not shown on the reported facts. The goal stands.',
      },
    },
  ],
});
