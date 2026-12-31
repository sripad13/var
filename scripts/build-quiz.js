// Builds the PL 2026/27 quiz pages:
//   pl2627.html (hub), gw1-pl2627.html ... gw10-pl2627.html, <club>-pl2627.html
// Inputs: data/varlog/mwNN.js (incidents), data/quiz/kmi-details.txt (what happened, per the
// PL KMI reports), data/quiz/var-final.json and data/quiz/law-overrides.json.
// Only penalties and red cards are used. The Laws answer is VAR's final call unless
// law-overrides.json says the Laws say otherwise. Any mismatch in the data stops the build.
// Usage: node scripts/build-quiz.js [outputDir]   (default: repo root; the deploy uses _site)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const outDir = path.resolve(process.argv[2] || root);
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

function fail(msg) { throw new Error('build-quiz: ' + msg); }

// ---- incidents from the VAR log
const rounds = [];
global.VARLog = { addRound: (r) => rounds.push(r) };
const logDir = path.join(root, 'data/varlog');
for (const f of fs.readdirSync(logDir).filter((f) => /^mw\d+\.js$/.test(f)).sort()) require(path.join(logDir, f));
const incidents = [];
for (const r of rounds.sort((a, b) => a.round - b.round)) {
  r.incidents.forEach((i, n) => incidents.push({
    id: `r${String(r.round).padStart(2, '0')}-${String(n + 1).padStart(3, '0')}`,
    round: r.round, home: i.home, away: i.away, time: i.time, kind: i.kind,
    decision: i.text, note: i.note || "", overturned: !!i.overturned, source: r.source.url,
  }));
}
const isRed = (d) => /red card|sending off|DOGSO|second yellow|second caution/i.test(d);
const items = incidents.filter((x) => !/offside/i.test(x.decision) && (x.kind === 'penalty' || x.kind === 'card' || isRed(x.decision)));

// ---- what happened, from kmi-details.txt (round|home|time[#2]|player|lead|description)
const normTime = (t) => t.replace(/\s/g, '').replace(/^(45|90)\+/, '$1:00+').replace(/\+0?(\d+):/, '+$1:');
const details = fs.readFileSync(path.join(root, 'data/quiz/kmi-details.txt'), 'utf8').split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => {
    const [r, home, t, player, lead, text] = l.split('|');
    return { round: +r, home, time: normTime(t.replace('#2', '')), second: t.includes('#2'), player, lead, text, used: false };
  });
const seen = {};
for (const x of items) {
  const t = normTime(x.time);
  const k = `${x.round}|${x.home}|${t}`;
  seen[k] = (seen[k] || 0) + 1;
  const d = details.find((r) => !r.used && r.round === x.round && x.home.startsWith(r.home) && r.time === t && r.second === (seen[k] > 1));
  if (!d) fail(`no kmi-details line for ${x.id} (${x.home} ${x.time} ${x.decision})`);
  if (!x.decision.includes(d.player)) fail(`kmi-details player "${d.player}" does not match ${x.id}: ${x.decision}`);
  d.used = true;
  x.detail = d.text;
  x.lead = d.lead;
}

// ---- checked lookup tables
function checkedTable(file) {
  const t = readJSON(file);
  delete t._about;
  for (const [id, e] of Object.entries(t)) {
    const x = incidents.find((i) => i.id === id);
    if (!x) fail(`${file}: ${id} is not in the VAR log`);
    if (x.time !== e.time || !x.decision.includes(e.match)) fail(`${file}: ${id} expected "${e.match}" at ${e.time}, log has "${x.decision}" at ${x.time}`);
  }
  return t;
}
const varFinal = checkedTable('data/quiz/var-final.json');
const overrides = checkedTable('data/quiz/law-overrides.json');

const CLUBS = {
  'Arsenal': 'arsenal', 'Aston Villa': 'aston-villa', 'Bournemouth': 'bournemouth', 'Brentford': 'brentford',
  'Brighton & Hove Albion': 'brighton', 'Chelsea': 'chelsea', 'Coventry City': 'coventry', 'Crystal Palace': 'crystal-palace',
  'Everton': 'everton', 'Fulham': 'fulham', 'Hull City': 'hull', 'Ipswich Town': 'ipswich', 'Leeds United': 'leeds',
  'Liverpool': 'liverpool', 'Manchester City': 'man-city', 'Manchester United': 'man-utd', 'Newcastle United': 'newcastle',
  'Nottingham Forest': 'nottingham-forest', 'Sunderland': 'sunderland', 'Tottenham Hotspur': 'tottenham',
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
const SHORT = { 'Brighton & Hove Albion': 'Brighton', 'Tottenham Hotspur': 'Tottenham' };
const short = (n) => SHORT[n] || n;

const HEADER = fs.readFileSync(path.join(root, 'partials/tsz-header.html'), 'utf8').trim();

// Clips and photos per incident: data/quiz/media.json,
// { "<id>": [{ "reddit": "<post url>" } | { "x": "<post url>" } | { "img": "<url>", "alt": "...", "credit": "..." }] }
// Reddit uses the video-only player (redditmedia.com/mediaembed/<post id>): no post title or card.
const media = readJSON('data/quiz/media.json');
delete media._about;
for (const id of Object.keys(media)) if (!incidents.some((i) => i.id === id)) fail(`data/quiz/media.json: ${id} is not in the VAR log`);
function mediaHTML(list) {
  return list.map((m) => m.reddit
    ? (() => {
      const id = (String(m.reddit).match(/comments\/([a-z0-9]+)/i) || String(m.reddit).match(/^([a-z0-9]{5,10})$/i) || [])[1];
      if (!id) fail(`data/quiz/media.json: cannot read a Reddit post id from ${m.reddit}`);
      return `<div class="clip"><iframe src="https://www.redditmedia.com/mediaembed/${id}" title="Clip of the incident" loading="lazy" allow="fullscreen" allowfullscreen scrolling="no"></iframe></div>`;
    })()
    : m.x
    ? `<div class="embed"><blockquote class="twitter-tweet" data-dnt="true"><a href="${esc(m.x.replace('x.com', 'twitter.com'))}">View the clip on X</a></blockquote></div>`
    : `<figure class="shot"><img src="${esc(m.img)}" alt="${esc(m.alt || '')}" loading="lazy">${m.credit ? `<figcaption>${esc(m.credit)}</figcaption>` : ''}</figure>`).join('');
}

const OPTIONS = { pen: ['Penalty', 'No penalty'], red: ['Red card', 'No red card'], second: ['Second yellow', 'No second yellow'] };

function varSaysYes(x) {
  if (x.overturned) {
    if (!varFinal[x.id]) fail(`${x.id} is overturned but has no entry in data/quiz/var-final.json: ${x.decision}`);
    return varFinal[x.id].final;
  }
  return !/^(No |Penalty not awarded|Penalty overturned)/i.test(x.decision);
}

function lawKey(x, t) {
  if (/offside/i.test(x.detail)) return 'offside';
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
  m = d.match(/handball (?:appeal (?:vs|against)|by)\s+([^()]+)/i);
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
  const s = x.detail.split(/(?<=\.)\s+/).filter((p) => !give.test(p));
  return s.join(' ');
}

function finalText(t, yes) {
  return { pen: yes ? 'Penalty given' : 'No penalty', red: yes ? 'Red card given' : 'No red card', second: yes ? 'Second yellow given' : 'No second yellow' }[t];
}

const HEAD_TAGS = '<script defer src="https://kliqbaits.falsewinger.com/k.js" data-site="site_var"></script>\n<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-7S4YVGSWV6"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag(\'js\',new Date());gtag(\'config\',\'G-7S4YVGSWV6\');</script>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5258499980991150" crossorigin="anonymous"></script>\n';
const AD = `
  <div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-5258499980991150" data-ad-slot="1466607799" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ROUNDS = [...new Set(items.map((x) => x.round))].sort((a, b) => a - b);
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
    overturned: x.overturned,
    varText: finalText(t, varYes) + (x.overturned ? ' (changed after a VAR review)' : ''),
    detail: x.detail, lawTitle: LAW[key][0], lawText: LAW[key][1],
    reason: ov ? ov.reason : '',
    media: media[x.id] || [],
    source: x.source,
    lawKeyUsed: key,
  };
});


function page({ file, heading, sub, list, title, html, bare, share, h1, script, boardJs, ogImage, desc }) {
  const gwNav = ROUNDS.map((r) => r - 1).map((i) => `<a href="gw${i + 1}-pl2627"${file === `gw${i + 1}-pl2627` ? ' class="on"' : ''}>GW${i + 1}</a>`).join('');
  const clubNav = Object.entries(CLUBS).map(([n, s]) => `<a href="${s}-pl2627"${file === `${s}-pl2627` ? ' class="on"' : ''}>${esc(short(n))}</a>`).join('');
  const body = list.map((c, i) => `
  <section class="card" data-i="${i}">
    <p class="label">GW${c.round} · <span class="match">${esc(short(c.home))} v ${esc(short(c.away))}</span></p>
    <h2>${esc(c.title)} <span class="min">${esc(c.min)}</span></h2>
    ${c.setup ? `<p class="setup">${esc(c.setup)}</p>` : ''}
    ${mediaHTML(c.media)}
    <p class="label">Your call</p>
    <div class="choices">
      <button data-pick="yes">${esc(c.options[0])}</button>
      <button data-pick="no">${esc(c.options[1])}</button>
    </div>
    <div class="reveal">
      <p class="result" data-role="result"></p>
      <p class="label">What VAR said</p>
      <blockquote>${esc(c.varYes ? c.options[0] : c.options[1])}</blockquote>
      <div class="verdict" data-role="verdict"></div>
    </div>
  </section>${(i + 1) % 3 === 0 && i + 1 < list.length ? AD : ''}`).join('');
  const data = list.map((c) => ({ id: c.id, v: c.varYes, l: c.lawYes, o: c.options, r: c.reason }));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title || `${heading}: VAR Room | The Sportzine`)}</title>
<meta name="description" content="${esc(desc || `${heading}${/[?!]$/.test(heading) ? "" : ":"} Premier League 2026/27 penalty and red card calls, judged against the IFAB Laws of the Game.`)}">
${ogImage ? `<meta property="og:title" content="${esc(title || heading)}">
<meta property="og:description" content="${list.length || 11} penalty calls Premier League VAR got wrong in 2026/27. Can you get them right?">
<meta property="og:image" content="https://var.thesportzine.com/${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="https://var.thesportzine.com/${file}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://var.thesportzine.com/${ogImage}">
` : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/tsz.css?v=dev">
<link rel="stylesheet" href="css/quiz.css?v=dev">
${HEAD_TAGS}</head>
<body>
${HEADER}
<main class="wrap">
  <div>
    <span class="status">PL 2026/27</span>
    <h1>${h1 || `${esc(heading)}: <em>${esc(sub)}</em>`}</h1>
  </div>
  ${list.length ? `<p class="score" id="score">${share && share.board ? `0 of ${list.length} called` : 'You 0 · VAR 0'}</p>` : ''}
  ${html || body || '<p>No penalty or red card decisions here yet.</p>'}
${bare ? '' : `  <h3>By decision</h3><nav class="nav"><a href="penalties-pl2627"${file === 'penalties-pl2627' ? ' class="on"' : ''}>Penalties</a><a href="red-cards-pl2627"${file === 'red-cards-pl2627' ? ' class="on"' : ''}>Red cards</a><a href="var-mistakes-pl2627"${file === 'var-mistakes-pl2627' ? ' class="on"' : ''}>VAR mistakes</a></nav>
  <h3>GWs</h3><nav class="nav">${gwNav}</nav>
  <h3>Clubs</h3><nav class="nav">${clubNav}</nav>
  <p class="foot">Back to <a href="./">VAR Room</a> · <a href="pl2627">all 2026/27 pages</a>. Not affiliated with any league or governing body.</p>
`}</main>
${share && share.board ? `<div class="submit-bar" id="submit-bar" hidden><button type="button" disabled>Submit answers</button></div>
<div class="pop" id="submit-pop" role="dialog" aria-modal="true" aria-labelledby="sub-t" hidden>
  <div class="pop-card">
    <button class="pop-x" data-role="sub-close" aria-label="Close">×</button>
    <p class="label">All ${list.length} called</p>
    <h2 id="sub-t">Submit your answers?</h2>
    <p class="pop-sub">You can close this and change any answer first. Once you submit, your answers are final.</p>
    <div data-role="sub-body"></div>
  </div>
</div>` : ''}
${share ? `<div class="pop" id="share-pop" role="dialog" aria-modal="true" aria-labelledby="pop-t" hidden>
  <div class="pop-card">
    <button class="pop-x" data-role="pop-close" aria-label="Close">×</button>
    <p class="label" data-role="pop-k">Quiz complete</p>
    <h2 id="pop-t" data-role="pop-title"></h2>
    <p class="pop-score" data-role="pop-score"></p>
    <pre class="pop-text" data-role="pop-text" hidden></pre>
    <div class="pop-actions">
      <a class="pop-btn x" data-role="pop-x" target="_blank" rel="noopener">Post on X</a>
      <button class="pop-btn" data-role="pop-share" type="button">Share</button>
    </div>
    <button class="pop-btn see" data-role="pop-see" type="button">See my right and wrong answers</button>
    <div class="pop-board" id="pop-board" hidden></div>
  </div>
</div>` : ''}
<script src="js/tsz.js?v=dev"></script>
<script src="js/config.js?v=dev"></script>
<script src="js/votes.js?v=dev"></script>
${share || boardJs ? '<script src="js/board.js?v=dev"></script>\n' : ''}${list.some((c) => c.media.some((m) => m.x)) ? '<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>\n' : ''}<script>
  const DATA = ${JSON.stringify(data)};
  let you = 0, varScore = 0, done = 0;
  const SHARE = ${JSON.stringify(share || null)};
  const score = document.getElementById('score');
  // Pages with a board (the VAR mistakes quiz) hold the answers back until the end, and remember
  // the player's picks so a refresh shows their finished quiz instead of a fresh one.
  const HOLD = !!(SHARE && SHARE.board);
  const KEY = HOLD ? 'varroom:quiz:' + SHARE.board : null;
  const saved = (() => { try { return KEY ? JSON.parse(localStorage.getItem(KEY) || 'null') || { picks: {} } : null; } catch (e) { return { picks: {} }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* this visit only */ } };
  const cards = [...document.querySelectorAll('.card[data-i]')];

  // Shows right/wrong, VAR's call and the Law for one card.
  function judge(card, pickYes) {
    const d = DATA[card.dataset.i];
    const reveal = card.querySelector('.reveal');
    const lawLabel = d.l ? d.o[0] : d.o[1];
    card.querySelectorAll('.choices button').forEach((b) => {
      b.disabled = true;
      b.classList.remove('picked');
      if ((b.dataset.pick === 'yes') === d.l) b.classList.add('right');
      else if ((b.dataset.pick === 'yes') === pickYes) b.classList.add('wrong');
    });
    const res = reveal.querySelector('[data-role="result"]');
    const ver = reveal.querySelector('[data-role="verdict"]');
    const userRight = pickYes === d.l, varRight = d.v === d.l;
    if (userRight && varRight) {
      res.textContent = 'You are right!'; res.className = 'result win';
      ver.innerHTML = '<b>What Law says: ' + lawLabel + '.</b> VAR got this one right too.';
    } else if (userRight) {
      res.textContent = 'You are smarter than VAR!'; res.className = 'result win';
      ver.innerHTML = '<b>What Law says: ' + lawLabel + '.</b> VAR got it wrong. ' + d.r;
    } else if (varRight) {
      res.textContent = 'VAR won this one.'; res.className = 'result lose';
      ver.innerHTML = '<b>What Law says: ' + lawLabel + '.</b>';
    } else {
      res.textContent = 'You and VAR both missed it.'; res.className = 'result lose';
      ver.innerHTML = '<b>What Law says: ' + lawLabel + '.</b> ' + d.r;
    }
    reveal.classList.add('show');
  }

  // Fan split on each button (needs the Apps Script backend in js/config.js; silent when off).
  function fans(card, pickYes) {
    const d = DATA[card.dataset.i];
    if (!window.VARVotes || !VARVotes.enabled || card.dataset.fans) return;
    card.dataset.fans = '1';
    VARVotes.submit('pl2627', d.id, pickYes ? 'yes' : 'no').then((rows) => {
      if (!rows || !rows.length) return;
      const total = rows.reduce((n, r) => n + r.votes, 0);
      card.querySelectorAll('.choices button').forEach((b) => {
        const v = (rows.find((r) => r.option_id === b.dataset.pick) || { votes: 0 }).votes;
        const pct = document.createElement('span');
        pct.className = 'pct';
        pct.textContent = Math.round((v / total) * 100) + '%';
        b.appendChild(pct);
      });
      const n = document.createElement('p');
      n.className = 'votes';
      n.textContent = total + (total === 1 ? ' fan has' : ' fans have') + ' made this call.';
      card.querySelector('.choices').after(n);
    }).catch(() => {});
  }

  function tally(pickYes, d) {
    if (pickYes === d.l) you++;
    if (d.v === d.l) varScore++;
    done++;
  }

  // Hold mode: a pick only highlights the button; it can be changed until the answers are submitted.
  function mark(card, pickYes) {
    card.querySelectorAll('.choices button').forEach((b) => b.classList.toggle('picked', (b.dataset.pick === 'yes') === pickYes));
  }
  const count = () => cards.filter((c) => saved.picks[DATA[c.dataset.i].id] !== undefined).length;
  const bar = document.getElementById('submit-bar');
  function progress() {
    const n = count();
    if (score) score.textContent = n + ' of ' + DATA.length + ' called';
    if (bar) {
      bar.hidden = saved.done || n === 0;
      bar.querySelector('button').disabled = n < DATA.length;
      bar.querySelector('button').textContent = n < DATA.length ? 'Submit answers (' + n + '/' + DATA.length + ')' : 'Submit my answers';
    }
  }

  // Submit popup: sign-up fields (first time only), then the answers are final.
  function openSubmit() {
    const box = document.getElementById('submit-pop');
    if (!box || saved.done) return;
    const body = box.querySelector('[data-role="sub-body"]');
    const B = window.VARBoard;
    const go = () => { box.hidden = true; finalize(); };
    if (B && B.enabled && !B.profile()) {
      body.innerHTML = B.formHTML(null, 'Submit my answers');
      B.bindForm(body.querySelector('form'), go);
      setTimeout(() => body.querySelector('input[name="name"]').focus(), 30);
    } else {
      const who = B && B.enabled && B.profile() ? '<p class="vr-note">Submitting as <b>' + B.profile().name + '</b>.</p>' : '';
      body.innerHTML = who + '<button class="vr-go" type="button">Submit my answers</button>';
      body.querySelector('button').onclick = go;
    }
    box.hidden = false;
  }

  // Answers are final: lock every card, score it, show the result.
  function finalize() {
    cards.forEach((card) => {
      const d = DATA[card.dataset.i];
      const p = saved.picks[d.id];
      if (p === undefined) return;
      tally(p, d);
      card.querySelectorAll('.choices button').forEach((b) => { b.disabled = true; });
    });
    saved.done = true;
    save();
    progress();
    setTimeout(showShare, 200);
  }

  function showAnswers() {
    cards.forEach((card) => {
      const d = DATA[card.dataset.i];
      const p = saved.picks[d.id];
      if (p === undefined) return;
      judge(card, p);
      fans(card, p);
    });
    if (score) score.textContent = 'You ' + you + ' · VAR ' + varScore;
    if (cards[0]) cards[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  cards.forEach((card) => {
    const d = DATA[card.dataset.i];
    card.querySelectorAll('.choices button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickYes = btn.dataset.pick === 'yes';
        if (!HOLD) {
          tally(pickYes, d);
          judge(card, pickYes);
          fans(card, pickYes);
          if (score) score.textContent = 'You ' + you + ' · VAR ' + varScore;
          return;
        }
        if (saved.done) return;
        const first = count() < DATA.length;
        saved.picks[d.id] = pickYes;
        save();
        mark(card, pickYes);
        progress();
        if (first && count() === DATA.length) setTimeout(openSubmit, 300);
      });
    });
  });

  // Coming back: restore the picks (still changeable); a submitted quiz shows its result.
  if (HOLD) {
    const sp = document.getElementById('submit-pop');
    if (sp) {
      sp.querySelector('[data-role="sub-close"]').onclick = () => { sp.hidden = true; };
      sp.onclick = (e) => { if (e.target === sp) sp.hidden = true; };
    }
    if (bar) bar.querySelector('button').onclick = openSubmit;
    cards.forEach((card) => {
      const p = saved.picks[DATA[card.dataset.i].id];
      if (p !== undefined) mark(card, p);
    });
    progress();
    if (saved.done) {
      cards.forEach((card) => {
        const d = DATA[card.dataset.i];
        const p = saved.picks[d.id];
        if (p !== undefined) tally(p, d);
        card.querySelectorAll('.choices button').forEach((b) => { b.disabled = true; });
      });
      showAnswers();
      setTimeout(() => showShare(true), 300);
    }
  }

  // This page's own leaderboard, shown in the end-of-quiz popup (separate from the daily game board).
  function popBoard() {
    const el = document.getElementById('pop-board');
    if (!el || !window.VARBoard || !VARBoard.enabled) return;
    const B = VARBoard, n = DATA.length;
    const link = '<a class="pb-link" href="' + SHARE.board + '-leaderboard">See the full leaderboard →</a>';
    el.hidden = false;
    const post = () => {
      el.innerHTML = '<p class="pb-msg">Saving your score…</p>';
      B.submitSet(SHARE.board, you, n).then((d) => {
        el.innerHTML = '<p class="pb-msg">' + (d.already
          ? 'Your first go counts: ' + d.mine.correct + '/' + d.mine.answered + ', <b>#' + d.rank + '</b> on the leaderboard.'
          : 'You’re <b>#' + d.rank + '</b> on the leaderboard with ' + you + '/' + n + '.') + '</p>' + link;
        if (typeof gtag === 'function') gtag('event', 'leaderboard_submit', { board: SHARE.board, correct: you });
      }).catch(() => {
        el.innerHTML = '<p class="pb-msg">Could not save your score. <button type="button" class="pb-retry">Retry</button></p>' + link;
        el.querySelector('.pb-retry').onclick = post;
      });
    };
    if (B.profile()) { post(); return; }
    el.innerHTML = B.formHTML(null, 'Post my score');
    B.bindForm(el.querySelector('form'), post);
  }

  // End-of-quiz share popup (pages built with a share option).
  function showShare(again) {
    const n = DATA.length, won = you > varScore;
    const head = won ? "I'm smarter than @premierleague VAR" : 'I took on @premierleague VAR';
    const text = head + '!\\n\\n' + SHARE.what + ': I got ' + you + '/' + n + '.\\n\\nTest yourself at: ' + SHARE.url + '\\n\\nPowered by @TheSportzine';
    const box = document.getElementById('share-pop');
    box.querySelector('[data-role="pop-title"]').textContent = won ? 'You’re smarter than VAR!' : (you === varScore ? 'Level with VAR' : 'VAR won this time');
    box.querySelector('[data-role="pop-score"]').textContent = 'You ' + you + '/' + n + ' · VAR ' + varScore + '/' + n;
    box.querySelector('[data-role="pop-text"]').textContent = text;
    box.querySelector('[data-role="pop-x"]').href = 'https://x.com/intent/post?text=' + encodeURIComponent(text);
    const sh = box.querySelector('[data-role="pop-share"]');
    sh.onclick = async () => {
      try {
        if (navigator.share) { await navigator.share({ text }); return; }
        await navigator.clipboard.writeText(text);
        sh.textContent = 'Copied ✓';
      } catch (e) { if (!e || e.name !== 'AbortError') sh.textContent = 'Copy the text above'; }
    };
    box.querySelector('[data-role="pop-k"]').textContent = again ? 'You’ve played this quiz' : 'Quiz complete';
    const see = box.querySelector('[data-role="pop-see"]');
    see.hidden = !!again;
    see.onclick = () => { box.hidden = true; showAnswers(); };
    box.hidden = false;
    box.querySelector('[data-role="pop-x"]').focus();
    popBoard();
    if (typeof gtag === 'function') gtag('event', 'quiz_finished', { page: SHARE.url, you, var_score: varScore });
  }
  const pop = document.getElementById('share-pop');
  if (pop) {
    const close = () => { pop.hidden = true; };
    pop.querySelector('[data-role="pop-close"]').onclick = close;
    pop.onclick = (e) => { if (e.target === pop) close(); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }
</script>
${script ? `<script>${script}</script>\n` : ''}</body>
</html>
`;
}

const written = [];
fs.mkdirSync(outDir, { recursive: true });
function out(file, html) { fs.writeFileSync(path.join(outDir, file + '.html'), html); written.push(file); }

for (const r of ROUNDS) {
  out(`gw${r}-pl2627`, page({ file: `gw${r}-pl2627`, heading: `GW${r}`, sub: 'penalty or not?', list: cards.filter((c) => c.round === r) }));
}
for (const [name, slug] of Object.entries(CLUBS)) {
  out(`${slug}-pl2627`, page({ file: `${slug}-pl2627`, heading: short(name), sub: 'every big call', list: cards.filter((c) => c.home === name || c.away === name) }));
}
out('penalties-pl2627', page({ file: 'penalties-pl2627', heading: 'Every penalty call', sub: 'pen or not?', list: cards.filter((c) => c.t === 'pen') }));
out('red-cards-pl2627', page({ file: 'red-cards-pl2627', heading: 'Every red card call', sub: 'right or wrong?', title: 'Every red card call: right or wrong? | The Sportzine', list: cards.filter((c) => c.t !== 'pen') }));
const mistakes = cards.filter((c) => c.varYes !== c.lawYes);
out('var-mistakes-pl2627', page({ file: 'var-mistakes-pl2627', heading: 'Are you smarter than Premier League VAR?', sub: '', h1: 'Are you <em>smarter</em> than Premier League VAR?', list: mistakes, title: 'Are you smarter than Premier League VAR? | The Sportzine', bare: true, ogImage: 'img/share-var-mistakes.png',
  share: { url: 'https://var.thesportzine.com/var-mistakes-pl2627', what: 'On the calls VAR got wrong in 2026/27', board: 'var-mistakes-pl2627' } }));

const LB_SCRIPT = `
  (function () {
    const el = document.getElementById('lb');
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    if (!window.VARBoard || !VARBoard.enabled) { el.innerHTML = '<li class="pb-empty">The leaderboard is off right now.</li>'; return; }
    VARBoard.topSet('var-mistakes-pl2627').then((rows) => {
      el.innerHTML = rows.map((r, i) => '<li><span>' + (i + 1) + '</span><span class="pb-who"><b>' + esc(r.name) + '</b><small>' + esc(r.country) +
        (r.x ? ' · <a href="https://x.com/' + encodeURIComponent(r.x) + '" target="_blank" rel="noopener">@' + esc(r.x) + '</a>' : '') + '</small></span><em>' + r.correct + '/' + r.answered + '</em></li>').join('')
        || '<li class="pb-empty">No one yet. <a href="var-mistakes-pl2627">Be the first.</a></li>';
    }).catch(() => { el.innerHTML = '<li class="pb-empty">Could not load the leaderboard. Try again in a moment.</li>'; });
  })();`;
out('var-mistakes-pl2627-leaderboard', page({ file: 'var-mistakes-pl2627-leaderboard', heading: 'VAR mistakes leaderboard', sub: '', h1: 'Smarter than VAR: <em>the leaderboard</em>', list: [], title: 'Smarter than Premier League VAR: the leaderboard | The Sportzine', bare: true, boardJs: true, ogImage: 'img/share-var-mistakes.png',
  html: '<section class="card lb-page"><p class="pb-sub">Calls right on the <a href="var-mistakes-pl2627">VAR mistakes quiz</a>. Each player’s first full go counts; ties go to whoever got there first. Top 50.</p><ol class="pb-list" id="lb"><li class="pb-empty">Loading…</li></ol><p><a class="pb-link" href="var-mistakes-pl2627">Take the quiz →</a></p></section>',
  script: LB_SCRIPT }));
out('pl2627', page({ file: 'pl2627', heading: 'Premier League 2026/27', sub: 'pick a page', list: [] }).replace('<p>No penalty or red card decisions here yet.</p>', `<p>${cards.length} penalty and red card calls from GW1–GW${ROUNDS[ROUNDS.length - 1]}. Pick a type of decision, a GW or a club, or see the PL table <a href="pl-table-without-var">without VAR</a> and <a href="pl-table-without-var-mistakes">without VAR mistakes</a>.</p>`));
// Every card needs an answer of each kind.
for (const c of cards) if (typeof c.varYes !== 'boolean' || typeof c.lawYes !== 'boolean') fail(`${c.id} has no answer`);

// ---- real incidents for the daily quiz (data/daily/real.js), mixed with fictional ones by js/engine.js
const KIT = {
  'Arsenal': ['ARS', '#ef0107', '#f9fafb'], 'Aston Villa': ['AVL', '#670e36', '#95bfe5'], 'Bournemouth': ['BOU', '#da291c', '#111827'],
  'Brentford': ['BRE', '#e30613', '#fde047'], 'Brighton & Hove Albion': ['BHA', '#0057b8', '#facc15'], 'Chelsea': ['CHE', '#034694', '#fde047'],
  'Coventry City': ['COV', '#59cbe8', '#1e293b'], 'Crystal Palace': ['CRY', '#1b458f', '#c4122e'], 'Everton': ['EVE', '#2b5ea7', '#facc15'],
  'Fulham': ['FUL', '#f8fafc', '#111827'], 'Hull City': ['HUL', '#f5a623', '#111827'], 'Ipswich Town': ['IPS', '#3a64a3', '#f97316'],
  'Leeds United': ['LEE', '#f8fafc', '#facc15'], 'Liverpool': ['LIV', '#c8102e', '#fde047'], 'Manchester City': ['MCI', '#6cabdd', '#facc15'],
  'Manchester United': ['MUN', '#da291c', '#111827'], 'Newcastle United': ['NEW', '#241f20', '#a3e635'], 'Nottingham Forest': ['NFO', '#dd0000', '#111827'],
  'Sunderland': ['SUN', '#eb172b', '#111827'], 'Tottenham Hotspur': ['TOT', '#f8fafc', '#132257'],
};
const ICON = { pen: ['penalty', 'play-on'], red: ['red', 'play-on'], second: ['red', 'play-on'] };
const QUESTION = { pen: 'Penalty?', red: 'Red card?', second: 'Second yellow, sent off?' };
function realPool() {
  const clubs = {};
  const used = cards.filter((c) => c.setup && c.setup.length >= 30);
  const incidents = used.map((c) => {
    [c.home, c.away].forEach((n) => { if (!KIT[n]) fail(`no kit colours for ${n}`); const [code, color, gk] = KIT[n]; clubs[code] = { name: short(n), short: code, color, gk }; });
    const yes = c.options[0], no = c.options[1];
    const right = c.lawYes ? 'yes' : 'no';
    // VAR did not overturn → the on-field call was VAR's final call; overturned → the opposite.
    const onFieldYes = c.overturned ? !c.varYes : c.varYes;
    return {
      id: c.id,
      match: { home: KIT[c.home][0], away: KIT[c.away][0], minute: c.min.replace(/'$/, ''), score: null },
      title: c.title,
      format: 'text',
      reveal: true,
      onField: onFieldYes ? yes : no,
      question: QUESTION[c.t],
      options: [{ id: 'yes', label: yes, icon: ICON[c.t][0] }, { id: 'no', label: no, icon: ICON[c.t][1] }],
      text: [`Real incident: GW${c.round}, ${short(c.home)} v ${short(c.away)}.`, c.setup],
      points: { [right]: 100 },
      sources: [{ name: `Premier League Key Match Incidents report, GW${c.round}`, url: c.source }, { name: `IFAB Laws of the Game, ${c.lawTitle}`, url: 'https://www.theifab.com/laws/latest/fouls-and-misconduct/' }],
      verdict: {
        headline: c.lawYes ? yes : no,
        law: c.lawTitle,
        explanation: `${c.reason || c.lawText} VAR's final call: ${c.varText.replace(/ \(changed after a VAR review\)/, ', after a review')}. ${c.varYes === c.lawYes ? 'VAR got this one right.' : 'By the Laws, VAR got this one wrong.'}`,
      },
    };
  });
  return { kind: 'real', clubs, incidents };
}
// ---- What-if tables: /pl-table-without-var-mistakes and /pl-table-without-var
// The real table is worked out from data/table/results-pl2627.txt. Each correction moves a score by
// one goal for one club; then results and points are worked out again. A penalty that should have
// stood counts as scored. Card changes can't be turned into goals, so they are listed only.
{
  const T = readJSON('data/table/pl2627.json');
  const CODE = Object.fromEntries(Object.entries(KIT).map(([n, k]) => [k[0], n]));
  const results = {};
  for (const l of fs.readFileSync(path.join(root, 'data/table/results-pl2627.txt'), 'utf8').split('\n')) {
    if (!l.trim() || l.startsWith('#')) continue;
    const [home, code, sc] = l.split('|');
    const away = CODE[code];
    if (!KIT[home] || !away || !/^\d+-\d+$/.test(sc)) fail(`results: bad line "${l}"`);
    results[`${home}|${away}`] = sc.split('-').map(Number);
  }
  const PTS = { w: 3, d: 1, l: 0 };
  const res = (a, b) => (a > b ? 'w' : a < b ? 'l' : 'd');
  const sortT = (a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.team.localeCompare(b.team);
  function standings(scores) {
    const rows = Object.fromEntries(Object.keys(KIT).map((n) => [n, { team: n, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
    for (const [k, [h, a]] of Object.entries(scores)) {
      const [home, away] = k.split('|');
      for (const [t, f, g] of [[home, h, a], [away, a, h]]) { const r = rows[t]; r.p++; r[res(f, g)]++; r.gf += f; r.ga += g; r.pts += PTS[res(f, g)]; }
    }
    return Object.values(rows).sort(sortT);
  }
  const real = standings(results);
  if (real.some((r) => r.p !== T.playedTo)) fail(`results: every club should have played ${T.playedTo}`);
  const lastGW = ROUNDS[ROUNDS.length - 1];
  const gd = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
  const sign = (d) => (d > 0 ? '+' : '−') + Math.abs(d);

  // fixes: [{ x (incident), forTeam, delta, what }] → page html
  function whatIf(fixes) {
    const scores = Object.fromEntries(Object.entries(results).map(([k, v]) => [k, [...v]]));
    const before = {};
    for (const f of fixes) {
      if (f.delta === null) continue;
      const k = `${f.x.home}|${f.x.away}`;
      if (!scores[k]) fail(`results: no score for ${f.x.home} v ${f.x.away} (${f.x.id})`);
      if (f.forTeam !== f.x.home && f.forTeam !== f.x.away) fail(`${f.x.id}: "for" must be ${f.x.home} or ${f.x.away}`);
      if (!before[k]) before[k] = [...scores[k]];
      scores[k][f.forTeam === f.x.home ? 0 : 1] += f.delta;
      if (scores[k].some((g) => g < 0)) fail(`${f.x.id}: score below zero`);
    }
    const table = standings(scores);
    const realPos = Object.fromEntries(real.map((r, i) => [r.team, i + 1]));
    const realPts = Object.fromEntries(real.map((r) => [r.team, r.pts]));
    const move = (r, i) => { const d = realPos[r.team] - (i + 1); return d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : '<span class="same">–</span>'; };
    const tableHTML = `<section class="card tbl-card">
    <p class="label">Table after GW${T.playedTo} · calls from GW1–GW${lastGW} changed</p>
    <div class="tbl-scroll"><table class="tbl">
      <thead><tr><th>#</th><th></th><th class="club">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th><th title="Points change">+/−</th></tr></thead>
      <tbody>${table.map((r, i) => { const d = r.pts - realPts[r.team]; return `<tr${d ? ' class="chg"' : ''}><td>${i + 1}</td><td class="mv">${move(r, i)}</td><td class="club">${esc(short(r.team))}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${gd(r.gf - r.ga)}</td><td class="pts">${r.pts}</td><td class="pd">${d ? `<span class="${d > 0 ? 'up' : 'down'}">${sign(d)}</span>` : ''}</td></tr>`; }).join('')}</tbody>
    </table></div>
    <p class="tbl-note">▲▼ places up or down on the real table. +/− points won or lost.</p>
  </section>`;
    // one entry per match, in GW order
    const byMatch = [];
    for (const f of fixes) {
      const k = `${f.x.home}|${f.x.away}`;
      let m = byMatch.find((b) => b.k === k);
      if (!m) byMatch.push(m = { k, x: f.x, items: [] });
      m.items.push(f);
    }
    byMatch.sort((a, b) => a.x.round - b.x.round);
    const fixHTML = byMatch.map((m) => {
      const { home, away, round } = m.x;
      const was = before[m.k], now = scores[m.k];
      let line = '';
      if (was && (was[0] !== now[0] || was[1] !== now[1])) {
        const pts = [[home, 0], [away, 1]].map(([t, i]) => { const d = PTS[res(now[i], now[1 - i])] - PTS[res(was[i], was[1 - i])]; return d ? `${esc(short(t))} ${sign(d)} pt${Math.abs(d) > 1 ? 's' : ''}` : ''; }).filter(Boolean).join(', ');
        line = `<p class="fx">${esc(short(home))} ${was[0]}–${was[1]} ${esc(short(away))} → <b>${now[0]}–${now[1]}</b> · ${pts ? `<span class="fx-pts">${pts}</span>` : 'no points change'}</p>`;
      } else if (results[m.k]) {
        line = `<p class="fx">${esc(short(home))} ${results[m.k][0]}–${results[m.k][1]} ${esc(short(away))} · score unchanged</p>`;
      }
      return `<li><p class="label">GW${round} · ${esc(short(home))} v ${esc(short(away))}</p>${m.items.map((f) => `<p>${f.what}</p>`).join('')}${line}</li>`;
    }).join('');
    const changed = table.filter((r) => r.pts !== realPts[r.team]).length;
    return { tableHTML, fixHTML, matches: byMatch.length, changed };
  }
  const shell = (file, h1, title, desc, lede, w, listTitle, how, cta) => out(file, page({
    file, heading: title, sub: '', h1, list: [], bare: true, title: `${title} | The Sportzine`, desc,
    html: `<p class="lede">${lede}</p>
  ${w.tableHTML}${AD}
  <section class="card"><h2>${listTitle}</h2><ol class="fix-list">${w.fixHTML}</ol>${cta}</section>
  <section class="card"><h2>How it works</h2>${how}</section>
  <p class="foot">Also see: <a href="pl-table-without-var">table without VAR</a> · <a href="pl-table-without-var-mistakes">table without VAR mistakes</a> · <a href="var-mistakes-pl2627">VAR mistakes quiz</a> · <a href="./">VAR Room</a>. Not affiliated with any league or governing body.</p>`,
  }));
  const byId = Object.fromEntries(incidents.map((x) => [x.id, x]));
  const card = Object.fromEntries(cards.map((c) => [c.id, c]));
  const clean = (t) => {
    const c = t.replace(/\s*\([A-Z]{3}\)/g, '').replace(/^(challenge by|actions of) /, '').replace(/^handball appeal (?:against|vs) (.+)$/, '$1 handball').replace(/, offside decision$/, ' (offside)');
    return c[0].toUpperCase() + c.slice(1);
  };

  // 1. VAR mistakes put right (penalty calls the Laws answer differently)
  const mFix = mistakes.map((c) => {
    const m = T.varMistakes[c.id];
    if (!m) fail(`table: VAR mistake ${c.id} (${c.home} v ${c.away}) needs an entry in data/table/pl2627.json varMistakes`);
    const x = byId[c.id];
    if (c.t !== 'pen') return { x, delta: null, what: `<b>${esc(c.title)} ${esc(c.min)}</b>: by the Laws, ${c.lawYes ? 'a red card' : 'no red card'}. A card can’t be turned into a score, so the table doesn’t move.` };
    if (c.varYes && typeof m.scored !== 'boolean') fail(`table: ${c.id} needs "scored"`);
    return c.varYes
      ? { x, forTeam: m.for, delta: m.scored ? -1 : 0, what: `<b>${esc(c.title)} ${esc(c.min)}</b>. Penalty given to ${esc(short(m.for))}, but by the Laws it wasn’t one.${m.scored ? ' The goal comes off.' : ' It was missed.'}` }
      : { x, forTeam: m.for, delta: 1, what: `<b>${esc(c.title)} ${esc(c.min)}</b>. ${esc(short(m.for))} should have had a penalty. We count it as scored.` };
  });
  const wm = whatIf(mFix);
  shell('pl-table-without-var-mistakes', 'The PL table <em>without VAR mistakes</em>', 'Premier League 2026/27 table without VAR mistakes',
    'The Premier League 2026/27 table with every penalty call VAR got wrong put right, judged against the IFAB Laws of the Game.',
    `What the table would look like if VAR had followed the Laws of the Game on every penalty call. ${mFix.length} calls put right.`,
    wm, `The ${mFix.length} calls we changed`,
    `<p>We start from the real table after GW${T.playedTo} (matches up to ${esc(T.asOf)}). For each penalty call where VAR’s final decision went against the Laws, we change the score by one goal: a penalty that should have been given counts as scored, and a wrongly given penalty that was scored comes off. Then the result and points are worked out again.</p>
    <p>It’s a what-if. Not every penalty goes in, and a different score changes how the rest of a game is played. Red card calls are not counted, and neither are offside or goal calls. Calls run to GW${lastGW}, the latest Key Match Incidents report.</p>`,
    '<p><a class="pb-link" href="var-mistakes-pl2627">Think you’d have got them right? Take the quiz →</a></p>');

  // 2. No VAR at all: every on-field call VAR changed goes back to the on-field call
  const overturned = incidents.filter((x) => x.overturned);
  for (const id of Object.keys(T.noVar)) if (!byId[id] || !byId[id].overturned) fail(`table: noVar ${id} is not a VAR overturn in the log`);
  const nFix = overturned.map((x) => {
    const n = T.noVar[x.id];
    if (!n) fail(`table: VAR overturn ${x.id} (${x.home} v ${x.away}: ${x.decision}) needs an entry in data/table/pl2627.json noVar`);
    const who = `<b>${esc(clean(x.decision.replace(/^[^:]*:\s*/, '')))} ${esc(minute(x.time))}</b>`;
    const club = n.for && esc(short(n.for));
    switch (n.change) {
      case 'card': return { x, delta: null, what: `${who}. VAR ${/red|second yellow/i.test(x.note) ? 'gave a red card the referee hadn’t shown' : 'changed a card'}. A card can’t be turned into a score, so the table doesn’t move.` };
      case 'goal-given': return { x, forTeam: n.for, delta: -1, what: `${who}. VAR gave ${club} a goal the referee had ruled out. Without VAR, it comes off.` };
      case 'goal-ruled-out': return { x, forTeam: n.for, delta: 1, what: `${who}. VAR ruled out a goal for ${club}. Without VAR, it stands.` };
      case 'pen-cancelled': return { x, forTeam: n.for, delta: 1, what: `${who}. VAR cancelled a penalty for ${club}. Without VAR, it stands and we count it as scored.` };
      case 'pen-given':
        if (typeof n.scored !== 'boolean') fail(`table: ${x.id} needs "scored"`);
        return { x, forTeam: n.for, delta: n.scored ? -1 : 0, what: `${who}. VAR gave ${club} a penalty.${n.scored ? ' Without VAR, the goal comes off.' : ' It was missed, so the score stays.'}` };
      default: fail(`table: ${x.id} has unknown change "${n.change}"`);
    }
  });
  const wn = whatIf(nFix);
  shell('pl-table-without-var', 'The PL table <em>without VAR</em>', 'Premier League 2026/27 table without VAR',
    'The Premier League 2026/27 table if VAR had never changed a call: every goal, penalty and card VAR overturned goes back to the referee’s on-field decision.',
    `What the table would look like with no VAR: every call VAR changed goes back to the referee’s on-field decision. ${nFix.length} VAR changes across ${wn.matches} matches.`,
    wn, `Every call VAR changed`,
    `<p>We start from the real table after GW${T.playedTo} (matches up to ${esc(T.asOf)}). For each decision VAR overturned, we go back to what the referee gave on the pitch and change the score by one goal: a goal VAR ruled out stands, a goal VAR gave comes off, a penalty VAR gave comes off if it was scored, and a penalty VAR cancelled counts as scored. Then results and points are worked out again.</p>
    <p>It’s a what-if. Not every penalty goes in, and a different score changes how the rest of a game is played. Red cards VAR gave or took away are listed but can’t move the score. Calls VAR checked and left alone don’t change anything here. VAR changes run to GW${lastGW}, the latest Key Match Incidents report.</p>`,
    '');
}
fs.mkdirSync(path.join(outDir, 'data/daily'), { recursive: true });
const real = realPool();
fs.writeFileSync(path.join(outDir, 'data/daily/real.js'), `/* Generated by scripts/build-quiz.js from the 2026/27 quiz data. Do not edit. */\nVARRoom.addPool(${JSON.stringify(real)});\n`);
console.log(`${real.incidents.length} real daily incidents`);
console.log(`${cards.length} cards, ${written.length} pages, ${Object.keys(overrides).length} Laws overrides`);
