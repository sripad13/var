// Builds the PL 2026/27 quiz pages from data/quiz/incidents-pl2627.json:
//   pl2627.html (hub), gw1-pl2627.html ... gw10-pl2627.html, <club>-pl2627.html
// Only penalties and red cards are used (incidents with a pl_detail field).
// Correct answers follow the IFAB Laws of the Game. By default the Laws answer is the
// final VAR outcome; data/quiz/law-overrides.json lists cases where the Laws say otherwise.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const all = JSON.parse(fs.readFileSync(path.join(root, 'data/quiz/incidents-pl2627.json'), 'utf8'));
const overrides = JSON.parse(fs.readFileSync(path.join(root, 'data/quiz/law-overrides.json'), 'utf8'));
const items = all.filter((x) => x.pl_detail);

const CLUBS = {
  'Arsenal': 'arsenal', 'Aston Villa': 'aston-villa', 'Bournemouth': 'bournemouth', 'Brentford': 'brentford',
  'Brighton & Hove Albion': 'brighton', 'Chelsea': 'chelsea', 'Coventry City': 'coventry', 'Crystal Palace': 'crystal-palace',
  'Everton': 'everton', 'Fulham': 'fulham', 'Hull City': 'hull', 'Ipswich Town': 'ipswich', 'Leeds United': 'leeds',
  'Liverpool': 'liverpool', 'Manchester City': 'man-city', 'Manchester United': 'man-utd', 'Newcastle United': 'newcastle',
  'Nottingham Forest': 'nottingham-forest', 'Sunderland': 'sunderland', 'Tottenham Hotspur': 'tottenham',
};

// Final VAR outcome for overturned incidents (log text is sometimes the on-field call, sometimes the result).
const OVERTURNED_FINAL = {
  'r01-015': true, 'r02-023': false, 'r06-010': true, 'r07-009': true, 'r07-011': false, 'r07-012': true,
  'r09-004': true, 'r09-010': true, 'r09-024': true, 'r09-027': true, 'r10-017': true,
};

const LAW = {
  handball: ['Law 12 · Handball', 'It is a handball offence if a player deliberately touches the ball with the hand or arm, or makes the body unnaturally bigger with the hand or arm. It is usually not an offence if the ball comes off the player\'s own body, or the arm is close to the body or in a position that is natural for that movement. The top of the arm counts from the bottom of the armpit.'],
  foul: ['Law 12 · Fouls', 'A direct free kick (a penalty inside the area) is given if a player kicks, trips, pushes, charges, jumps at, strikes or tackles an opponent in a way that is careless, reckless or uses excessive force. Holding an opponent, or impeding an opponent with contact, is also a direct free kick offence. Contact on its own is not a foul.'],
  red: ['Law 12 · Sending-off offences', 'A player is sent off for serious foul play (a challenge that endangers an opponent\'s safety or uses excessive force) or violent conduct (using excessive force or brutality against an opponent when not challenging for the ball). A reckless foul is a yellow card.'],
  dogso: ['Law 12 · DOGSO', 'A player is sent off for denying an obvious goal-scoring opportunity by an offence. The referee weighs the distance to goal, the direction of play, the chance of keeping or gaining control of the ball, and the position and number of defenders. Inside the area, a foul that is an attempt to play the ball is a yellow card instead.'],
  caution: ['Law 12 · Second caution', 'A second caution in the same match is a sending-off. Cautions include reckless fouls, stopping a promising attack, unsporting behaviour such as simulation, and delaying the restart of play.'],
  offside: ['Law 11 · Offside', 'A player in an offside position is penalised when they become involved in active play. If an offside offence happens first, any later offence in the same move is not penalised as a penalty.'],
};

function typeOf(x) {
  const d = x.decision;
  if (/second (caution|yellow)/i.test(d) || /^Second/i.test(d)) return 'second';
  if (/red card|sending off|DOGSO|^Red card/i.test(d)) return 'red';
  return 'pen';
}
const OPTIONS = { pen: ['Penalty', 'No penalty'], red: ['Red card', 'No red card'], second: ['Second yellow', 'No second yellow'] };

function varSaysYes(x) {
  if (x.overturned) return OVERTURNED_FINAL[x.id];
  return !/^(No |Penalty not awarded|Penalty overturned)/i.test(x.decision);
}

function lawKey(x, t) {
  if (/offside/i.test(x.pl_detail)) return 'offside';
  if (/DOGSO/i.test(x.decision)) return 'dogso';
  if (t === 'second') return 'caution';
  if (t === 'red') return 'red';
  if (/handball/i.test(x.decision)) return 'handball';
  return 'foul';
}

function title(x) {
  const d = x.decision.replace(/^[^:]+:\s*/, '');
  let m = d.match(/(?:challenge by|actions of)\s+([^()]+?)\s*(?:\([A-Z]{3}\))?\s+on\s+([^()]+?)\s*(?:\([A-Z]{3}\))?(?:,|$)/i);
  if (m) return `${m[1].trim()} on ${m[2].trim()}`;
  m = d.match(/handball appeal (?:vs|against)\s+([^()]+)/i);
  if (m) return `${m[1].trim()} handball`;
  m = d.match(/actions of\s+([^()]+)/i);
  if (m) return `${m[1].trim()}`;
  m = d.match(/^([^:]+?)\s+on\s+([^-]+)$/);
  if (m) return `${m[1].trim()} on ${m[2].trim()}`;
  return d;
}

function minute(t) {
  const m = t.replace(/\s/g, '').match(/^(\d+)(?::\d+)?(?:\+(\d+))?/);
  if (!m) return t;
  const base = parseInt(m[1], 10);
  if (m[2] !== undefined) return `${base}+${parseInt(m[2], 10) + 1}'`;
  return `${base + 1}'`;
}

// Neutral pre-pick text: keep factual sentences, drop ones that give away the call.
function setup(x) {
  const give = /VAR|yellow|red card|threshold|no further detail|penalty|second caution|booked|upgraded|overturn|check|PL sheet|log says|reviewed|considered|offside|outside the area|exaggerat/i;
  const s = x.pl_detail.split(/(?<=\.)\s+/).filter((p) => !give.test(p));
  return s.join(' ');
}

function finalText(t, yes) {
  return { pen: yes ? 'Penalty given' : 'No penalty', red: yes ? 'Red card given' : 'No red card', second: yes ? 'Second yellow given' : 'No second yellow' }[t];
}

const HEAD_TAGS = '<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-7S4YVGSWV6"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag(\'js\',new Date());gtag(\'config\',\'G-7S4YVGSWV6\');</script>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5258499980991150" crossorigin="anonymous"></script>\n';
const AD = `
  <div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-5258499980991150" data-ad-slot="1466607799" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const cards = items.map((x) => {
  const t = typeOf(x);
  const varYes = varSaysYes(x);
  const ov = overrides[x.id];
  const lawYes = ov ? ov.law === 'yes' : varYes;
  const key = (ov && ov.lawKey) || lawKey(x, t);
  return {
    id: x.id, round: x.round, home: x.home, away: x.away, t, min: minute(x.time),
    title: title(x), setup: setup(x),
    options: OPTIONS[t], varYes, lawYes,
    varText: finalText(t, varYes) + (x.overturned ? ' (changed after a VAR review)' : ''),
    detail: x.pl_detail, lawTitle: LAW[key][0], lawText: LAW[key][1],
    reason: ov ? ov.reason : '',
    source: x.source_round,
  };
});

const CSS = fs.readFileSync(path.join(root, 'chelsea-liverpool-pl2627.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1] + `
  .nav { display:flex; flex-wrap:wrap; gap:8px; }
  .nav a { background:#fff; color:var(--ink); border:2px solid var(--ink); box-shadow:3px 3px 0 var(--ink); padding:6px 10px; font-weight:900; font-size:13px; text-decoration:none; }
  .nav a.on { background:var(--yellow); }
  .score { position:sticky; top:46px; z-index:5; justify-self:start; background:var(--yellow); color:var(--ink); border:3px solid var(--ink); box-shadow:3px 3px 0 var(--ink); padding:6px 12px; font-weight:900; }
  .match { font-weight:900; }
  .setup { color:#333; }
  button.wrong { background:#ffd1d4; }
  .result.win { color:#15803d; } .result.lose { color:var(--red); }
  .ad { min-height:100px; }
  h3 { font:400 15px 'Archivo Black', sans-serif; text-transform:uppercase; margin:10px 0 0; color:#fff; }
`;

function page({ file, heading, sub, list, navKind }) {
  const gwNav = Array.from({ length: 10 }, (_, i) => `<a href="gw${i + 1}-pl2627"${file === `gw${i + 1}-pl2627` ? ' class="on"' : ''}>GW${i + 1}</a>`).join('');
  const clubNav = Object.entries(CLUBS).map(([n, s]) => `<a href="${s}-pl2627"${file === `${s}-pl2627` ? ' class="on"' : ''}>${esc(n)}</a>`).join('');
  const body = list.map((c, i) => `
  <section class="card" data-i="${i}">
    <p class="label">Gameweek ${c.round} · <span class="match">${esc(c.home)} v ${esc(c.away)}</span></p>
    <h2>${esc(c.title)} <span class="min">${esc(c.min)}</span></h2>
    ${c.setup ? `<p class="setup">${esc(c.setup)}</p>` : ''}
    <p class="label">Your call</p>
    <div class="choices">
      <button data-pick="yes">${esc(c.options[0])}</button>
      <button data-pick="no">${esc(c.options[1])}</button>
    </div>
    <div class="reveal">
      <p class="result" data-role="result"></p>
      <p class="label">What VAR did</p>
      <blockquote>${esc(c.varText)}. ${esc(c.detail)}</blockquote>
      <div class="rule"><b>${esc(c.lawTitle)}</b>${esc(c.lawText)}</div>
      <div class="verdict" data-role="verdict"></div>
    </div>
  </section>${(i + 1) % 3 === 0 && i + 1 < list.length ? AD : ''}`).join('');
  const data = list.map((c) => ({ v: c.varYes, l: c.lawYes, o: c.options, r: c.reason }));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(heading)}: VAR Room | The Sportzine</title>
<meta name="description" content="${esc(heading)}: Premier League 2026/27 penalty and red card calls, judged against the IFAB Laws of the Game.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@500;700;900&display=swap" rel="stylesheet">
<style>${CSS}</style>
${HEAD_TAGS}</head>
<body>
<header class="bar">
  <a href="https://thesportzine.com" aria-label="The Sportzine home"><img src="img/sportzine-logo.png" alt="The Sportzine"></a>
  <a class="fpl" href="https://fpl.thesportzine.com">FPL Tips</a>
</header>
<main class="wrap">
  <div>
    <span class="status">PL 2026/27</span>
    <h1>${esc(heading)}: <em>${esc(sub)}</em></h1>
  </div>
  ${list.length ? '<p class="score" id="score">You 0 · VAR 0</p>' : ''}
  ${body || '<p>No penalty or red card decisions here yet.</p>'}
  <h3>Gameweeks</h3><nav class="nav">${gwNav}</nav>
  <h3>Clubs</h3><nav class="nav">${clubNav}</nav>
  <details class="card">
    <summary>Sources and limits</summary>
    <p>Incidents and what happened: Premier League Key Match Incidents reports for each round (${[...new Set(list.map((c) => c.round))].map((r) => `<a href="${esc(list.find((c) => c.round === r).source)}">GW${r}</a>`).join(', ')}). Descriptions are summaries; panel votes and correct/incorrect ratings are left out.</p>
    <p>Answers are scored against the IFAB Laws of the Game 2026/27, not the Premier League panel.</p>
  </details>
  <p class="foot">Back to <a href="./">VAR Room</a> · <a href="pl2627">all 2026/27 pages</a>. Not affiliated with any league or governing body.</p>
</main>
<script>
  const DATA = ${JSON.stringify(data)};
  let you = 0, varScore = 0;
  const score = document.getElementById('score');
  document.querySelectorAll('.card[data-i]').forEach((card) => {
    const d = DATA[card.dataset.i];
    const reveal = card.querySelector('.reveal');
    card.querySelectorAll('.choices button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickYes = btn.dataset.pick === 'yes';
        const lawLabel = d.l ? d.o[0] : d.o[1];
        card.querySelectorAll('.choices button').forEach((b) => {
          b.disabled = true;
          if ((b.dataset.pick === 'yes') === d.l) b.classList.add('right');
        });
        if (pickYes !== d.l) btn.classList.add('wrong');
        const res = reveal.querySelector('[data-role="result"]');
        const ver = reveal.querySelector('[data-role="verdict"]');
        const userRight = pickYes === d.l, varRight = d.v === d.l;
        if (userRight) you++;
        if (varRight) varScore++;
        if (userRight && varRight) {
          res.textContent = 'You are right!'; res.className = 'result win';
          ver.innerHTML = '<b>Laws: ' + lawLabel + '.</b> VAR got this one right too.';
        } else if (userRight) {
          res.textContent = 'You are smarter than VAR!'; res.className = 'result win';
          ver.innerHTML = '<b>Laws: ' + lawLabel + '.</b> VAR got it wrong. ' + d.r;
        } else if (varRight) {
          res.textContent = 'VAR won this one.'; res.className = 'result lose';
          ver.innerHTML = '<b>Laws: ' + lawLabel + '.</b>';
        } else {
          res.textContent = 'You and VAR both missed it.'; res.className = 'result lose';
          ver.innerHTML = '<b>Laws: ' + lawLabel + '.</b> ' + d.r;
        }
        if (score) score.textContent = 'You ' + you + ' · VAR ' + varScore;
        reveal.classList.add('show');
      });
    });
  });
</script>
</body>
</html>
`;
}

const written = [];
function out(file, html) { fs.writeFileSync(path.join(root, file + '.html'), html); written.push(file); }

for (let r = 1; r <= 10; r++) {
  out(`gw${r}-pl2627`, page({ file: `gw${r}-pl2627`, heading: `Gameweek ${r}`, sub: 'penalty or not?', list: cards.filter((c) => c.round === r) }));
}
for (const [name, slug] of Object.entries(CLUBS)) {
  out(`${slug}-pl2627`, page({ file: `${slug}-pl2627`, heading: name, sub: 'every big call', list: cards.filter((c) => c.home === name || c.away === name) }));
}
out('pl2627', page({ file: 'pl2627', heading: 'Premier League 2026/27', sub: 'pick a page', list: [] }).replace('<p>No penalty or red card decisions here yet.</p>', `<p>${cards.length} penalty and red card calls from Gameweeks 1–10. Pick a gameweek or a club.</p>`));
console.log(`${cards.length} cards, ${written.length} pages, ${Object.keys(overrides).length} Laws overrides`);
