/* Daily puzzle. Incidents are from the Arsenal 2–2 Manchester City match
 * (29 Nov 2026). Descriptions are written from match reporting; the verdicts
 * are the editorial reading of the Laws and should be reviewed before launch.
 */
VARRoom.addPuzzle({
  id: '2026-12-05',
  title: 'Arsenal 2–2 Manchester City',
  dates: '29 Nov 2026',
  sample: false,
  clubs: {
    ARS: { name: 'Arsenal', short: 'ARS', color: '#ef0107', gk: '#f9fafb', trim: '#111827' },
    MCI: { name: 'Manchester City', short: 'MCI', color: '#6cabdd', gk: '#facc15' },
  },

  incidents: [
    {
      id: '2026-12-05-1',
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

    {
      id: '2026-12-05-2',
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
