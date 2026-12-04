/* Daily puzzle: five real Premier League incidents from November 2026.
 * Ground truth = the Premier League's independent Key Match Incidents (KMI)
 * panel outcomes. Where press reporting disagrees with the panel, the panel's
 * verdict is used and the dissent is noted in the verdict text.
 * Teams are from match reports; scores and exact minutes were not confirmed
 * for every match, so the header shows "v" and omits them where unknown.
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
      question: 'Should Arsenal have been awarded a penalty?',
      options: [
        { id: 'pen', label: 'Penalty to Arsenal', hint: 'Holding came before any offside', icon: 'penalty' },
        { id: 'no-pen', label: 'No penalty: Havertz offside', hint: 'The on-field call', icon: 'offside' },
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
        headline: 'Penalty should have been given',
        law: 'Law 11 — Offside, and Law 12 — Holding',
        explanation:
          'A player in an offside position is only penalised once he becomes involved in active play. ' +
          'Here Mendy’s holding came before Havertz was offside, so the chronology favours a penalty. ' +
          'The Premier League’s KMI panel voted 5–0 that both the referee and VAR got it wrong.',
      },
    },

    // ------------------------------------------------------------ 2
    {
      id: '2026-12-05-2',
      match: { home: 'EVE', away: 'COV', minute: '38', score: null },
      title: 'Tarkowski’s hair pull',
      format: 'text',
      onField: 'No penalty. Play on.',
      question: 'What should the referee have given?',
      options: [
        { id: 'pen-yellow', label: 'Penalty and yellow card', hint: 'Hair pull under the 2026/27 guidance', icon: 'yellow' },
        { id: 'pen', label: 'Penalty only', hint: 'Right decision, no card', icon: 'penalty' },
        { id: 'none', label: 'No penalty', hint: 'Play on', icon: 'play-on' },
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
      points: { 'pen-yellow': 100, pen: 50 },
      rage: {
        'pen-yellow': { home: 40, away: -10 },
        pen: { home: 30, away: -5 },
        none: { home: -10, away: 45 },
      },
      verdict: {
        headline: 'Penalty and yellow card',
        law: 'Law 12 — Holding and hair pulling (2026/27 guidance)',
        explanation:
          'The panel said Tarkowski held Yirenkyi’s hair as the attacker challenged for the ball, which is punishable. ' +
          'Under the hair-pulling guidance that means a penalty and a yellow card. The panel voted 5–0 that VAR should have intervened.',
      },
    },

    // ------------------------------------------------------------ 3
    {
      id: '2026-12-05-3',
      match: { home: 'LIV', away: 'MUN', minute: 'first 13', score: null },
      title: 'Yoro’s early red card',
      format: 'text',
      onField: 'Red card for Leny Yoro.',
      question: 'Was Yoro’s red card correct?',
      options: [
        { id: 'red', label: 'Red card stands', hint: 'Denied an obvious chance', icon: 'red' },
        { id: 'yellow', label: 'Yellow card instead', hint: 'Not a DOGSO foul', icon: 'yellow' },
        { id: 'no-card', label: 'No card at all', hint: 'Clean challenge', icon: 'play-on' },
      ],
      text: [
        'Within the first 13 minutes at Anfield, Manchester United’s Leny Yoro is sent off for a professional foul on Alexander Isak.',
        'The referee, Sam Barrott, shows the red card. The FA regulatory commission later overturns it.',
      ],
      facts: [
        'Sent off in the first 13 minutes',
        'Professional foul on Isak',
        'The FA overturned the red card',
        'Panel: 5–0 that the red card was right',
      ],
      points: { red: 100 },
      rage: {
        red: { home: -10, away: 55 },
        yellow: { home: 5, away: 15 },
        'no-card': { home: 30, away: -5 },
      },
      verdict: {
        headline: 'Red card: DOGSO',
        law: 'Law 12 — Denying an obvious goal-scoring opportunity',
        explanation:
          'The KMI panel voted 5–0 that the referee and VAR were right to send Yoro off, even though the FA had overturned the card. ' +
          'Keith Hackett, a former PGMOL head, argues the DOGSO criteria were not met because Isak had a heavy touch and the keeper would likely have reached the ball. ' +
          'This one is contested, and the official panel is the answer used here.',
      },
    },

    // ------------------------------------------------------------ 4
    {
      id: '2026-12-05-4',
      match: { home: 'ARS', away: 'MCI', minute: '90+', score: '2–2' },
      title: 'Gyokeres’s arm in stoppage time',
      format: 'text',
      onField: 'No handball. Play on.',
      question: 'Was Gyokeres’s arm a handball?',
      options: [
        { id: 'play-on', label: 'No handball: play on', hint: 'Arms in a natural position', icon: 'play-on' },
        { id: 'pen', label: 'Penalty to Man City', hint: 'Arm away from the body', icon: 'penalty' },
        { id: 'pen-yellow', label: 'Penalty and yellow card', hint: 'Deliberate handball', icon: 'yellow' },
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
        headline: 'No handball: play on',
        law: 'Law 12 — Handling the ball',
        explanation:
          'A handball needs deliberate movement of the arm towards the ball, clear additional arm movement, or an arm position that makes the body unjustifiably bigger. ' +
          'Here the arms were out from the body, but the review found them in a natural position with no deliberate movement, so play on. ' +
          'This one is close, and reasonable people split on it.',
      },
    },

    // ------------------------------------------------------------ 5
    {
      id: '2026-12-05-5',
      match: { home: 'ARS', away: 'MCI', minute: '83', score: '1–2' },
      title: 'Timber’s equaliser',
      format: 'text',
      onField: 'Goal to Arsenal. 2–2.',
      question: 'Should Timber’s equaliser stand?',
      options: [
        { id: 'goal', label: 'Goal stands', hint: 'No foul, no handball', icon: 'goal' },
        { id: 'hand', label: 'Disallowed: Timber handball', hint: 'Ball struck his arm', icon: 'no-goal' },
        { id: 'foul', label: 'Disallowed: foul on Donnarumma', hint: 'Keeper put off', icon: 'no-goal' },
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
        law: 'Law 12 — Handball and fouls',
        explanation:
          'Timber did not move his arm towards the ball, and the ball hit him after the keeper’s punch, so there is no handball. ' +
          'The review found no foul on the keeper. The open question is the challenge from Gabriel’s elbow: ' +
          'a careless elbow that puts the keeper off is a foul, but reviewers did not act on it. The goal stands.',
      },
    },
  ],
});
