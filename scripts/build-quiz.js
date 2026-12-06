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
    decision: i.text, overturned: !!i.overturned, source: r.source.url,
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

// Clips and photos per incident: data/quiz/media.json, { "<id>": [{ "x": "<post url>" } | { "img": "<url>", "alt": "...", "credit": "..." }] }
const media = readJSON('data/quiz/media.json');
delete media._about;
for (const id of Object.keys(media)) if (!incidents.some((i) => i.id === id)) fail(`data/quiz/media.json: ${id} is not in the VAR log`);
function mediaHTML(list) {
  return list.map((m) => m.x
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

const HEAD_TAGS = '<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-7S4YVGSWV6"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag(\'js\',new Date());gtag(\'config\',\'G-7S4YVGSWV6\');</script>\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5258499980991150" crossorigin="anonymous"></script>\n';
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


function page({ file, heading, sub, list, title, html, bare, share, h1 }) {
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
      <p class="label">What VAR did</p>
      <blockquote>${esc(c.varText)}. ${esc(c.detail)}</blockquote>
      <div class="rule"><b>${esc(c.lawTitle)}</b>${esc(c.lawText)}</div>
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
<meta name="description" content="${esc(heading)}${/[?!]$/.test(heading) ? "" : ":"} Premier League 2026/27 penalty and red card calls, judged against the IFAB Laws of the Game.">
<link rel="preconnect" href="https://fonts.googleapis.com">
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
  ${list.length ? '<p class="score" id="score">You 0 · VAR 0</p>' : ''}
  ${html || body || '<p>No penalty or red card decisions here yet.</p>'}
${bare ? '' : `  <h3>By decision</h3><nav class="nav"><a href="penalties-pl2627"${file === 'penalties-pl2627' ? ' class="on"' : ''}>Penalties</a><a href="red-cards-pl2627"${file === 'red-cards-pl2627' ? ' class="on"' : ''}>Red cards</a><a href="var-mistakes-pl2627"${file === 'var-mistakes-pl2627' ? ' class="on"' : ''}>VAR mistakes</a></nav>
  <h3>GWs</h3><nav class="nav">${gwNav}</nav>
  <h3>Clubs</h3><nav class="nav">${clubNav}</nav>
  <p class="foot">Back to <a href="./">VAR Room</a> · <a href="pl2627">all 2026/27 pages</a>. Not affiliated with any league or governing body.</p>
`}</main>
${share ? `<div class="pop" id="share-pop" role="dialog" aria-modal="true" aria-labelledby="pop-t" hidden>
  <div class="pop-card">
    <button class="pop-x" data-role="pop-close" aria-label="Close">×</button>
    <p class="label">Quiz complete</p>
    <h2 id="pop-t" data-role="pop-title"></h2>
    <p class="pop-score" data-role="pop-score"></p>
    <pre class="pop-text" data-role="pop-text"></pre>
    <div class="pop-actions">
      <a class="pop-btn x" data-role="pop-x" target="_blank" rel="noopener">Post on X</a>
      <button class="pop-btn" data-role="pop-share" type="button">Share</button>
    </div>
    <div class="pop-board" id="pop-board" hidden></div>
  </div>
</div>` : ''}
<script src="js/tsz.js?v=dev"></script>
<script src="js/config.js?v=dev"></script>
<script src="js/votes.js?v=dev"></script>
${share ? '<script src="js/board.js?v=dev"></script>\n' : ''}${list.some((c) => c.media.some((m) => m.x)) ? '<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>\n' : ''}<script>
  const DATA = ${JSON.stringify(data)};
  let you = 0, varScore = 0, done = 0;
  const SHARE = ${JSON.stringify(share || null)};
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
        done++;
        if (SHARE && done === DATA.length) setTimeout(showShare, 900);
        // Fan split on each button (needs the Apps Script backend in js/config.js; silent when off).
        if (window.VARVotes && VARVotes.enabled) {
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
        reveal.classList.add('show');
      });
    });
  });


  // This page's own leaderboard, shown in the end-of-quiz popup (separate from the daily game board).
  function popBoard() {
    const el = document.getElementById('pop-board');
    if (!el || !window.VARBoard || !VARBoard.enabled) return;
    const B = VARBoard, n = DATA.length;
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    el.hidden = false;
    const list = (rows, myRank) => '<ol class="pb-list">' + (rows.slice(0, 10).map((r, i) =>
      '<li' + (i + 1 === myRank ? ' class="me"' : '') + '><span>' + (i + 1) + '</span><span class="pb-who"><b>' + esc(r.name) + '</b><small>' + esc(r.country) +
      (r.x ? ' · @' + esc(r.x) : '') + '</small></span><em>' + r.correct + '/' + r.answered + '</em></li>').join('') || '<li class="pb-empty">No one yet. Be the first.</li>') + '</ol>';
    const head = '<h3>Leaderboard</h3><p class="pb-sub">Calls right on this page. Your first full go counts.</p>';
    const post = () => {
      el.innerHTML = head + '<p class="pb-msg">Saving…</p>';
      B.submitSet(SHARE.board, you, n).then((d) => {
        const msg = d.already
          ? 'Only your first go counts: ' + d.mine.correct + '/' + d.mine.answered + ', #' + d.rank + '.'
          : 'You’re #' + d.rank + ' with ' + you + '/' + n + '.';
        const P = B.profile();
        el.innerHTML = head + '<p class="pb-msg">' + msg + ' <small>Playing as ' + esc(P.name) + '</small></p>' + list(d.top, d.rank);
        if (typeof gtag === 'function') gtag('event', 'leaderboard_submit', { board: SHARE.board, correct: you });
      }).catch(() => {
        el.innerHTML = head + '<p class="pb-msg">Could not save your result. <button type="button" class="pb-retry">Retry</button></p>';
        el.querySelector('.pb-retry').onclick = post;
      });
    };
    if (B.profile()) { post(); return; }
    const opts = B.COUNTRIES.map((c) => '<option>' + esc(c) + '</option>').join('');
    el.innerHTML = head + '<form class="pb-form" novalidate>' +
      '<label>Name <span class="req">required</span><input name="name" maxlength="20" autocomplete="nickname"></label>' +
      '<label>Country <span class="req">required</span><select name="country"><option value="">Choose your country</option>' + opts + '</select></label>' +
      '<label>X username <span class="opt">(optional)</span><input name="x" maxlength="15" placeholder="yourhandle" autocomplete="off"></label>' +
      '<label>Email <span class="opt">(optional)</span><input name="email" type="email" maxlength="80" placeholder="you@example.com" autocomplete="email"></label>' +
      '<p class="pb-note">No account or password needed. Your name and country could appear on the leaderboard. Email is for The Sportzine newsletter, no spam. See our <a href="https://thesportzine.com/privacy-policy/" target="_blank" rel="noopener">privacy policy</a>.</p>' +
      '<p class="pb-err" role="alert"></p><button class="pop-btn" type="submit">Post my score</button></form>';
    B.topSet(SHARE.board).then((rows) => { if (el.querySelector('.pb-form')) el.insertAdjacentHTML('beforeend', list(rows, null)); }).catch(() => {});
    el.querySelector('.pb-form').onsubmit = (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const p = { name: f.name.value.replace(/[<>"'\\x60]/g, '').replace(/\\s+/g, ' ').trim().slice(0, 20), country: f.country.value, x: f.x.value.trim().replace(/^@+/, ''), email: f.email.value.trim() };
      const bad = B.check(p);
      if (bad) { f.querySelector('.pb-err').textContent = bad; return; }
      B.setProfile(p);
      post();
    };
  }

  // End-of-quiz share popup (pages built with a share option).
  function showShare() {
    const n = DATA.length, won = you > varScore;
    const head = won ? "I'm smarter than @premierleague VAR" : 'I took on @premierleague VAR';
    const text = head + '. ' + SHARE.what + ': I got ' + you + '/' + n + ' right, VAR got ' + varScore + '/' + n + '.\\n\\nTest yourself at: ' + SHARE.url;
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
</body>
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
out('var-mistakes-pl2627', page({ file: 'var-mistakes-pl2627', heading: 'Are you smarter than Premier League VAR?', sub: '', h1: 'Are you <em>smarter</em> than Premier League VAR?', list: mistakes, title: 'Are you smarter than Premier League VAR? | The Sportzine', bare: true,
  share: { url: 'https://var.thesportzine.com/var-mistakes-pl2627', what: 'On the calls VAR got wrong in 2026/27', board: 'var-mistakes-pl2627' } }));
out('pl2627', page({ file: 'pl2627', heading: 'Premier League 2026/27', sub: 'pick a page', list: [] }).replace('<p>No penalty or red card decisions here yet.</p>', `<p>${cards.length} penalty and red card calls from GW1–GW${ROUNDS[ROUNDS.length - 1]}. Pick a type of decision, a GW or a club.</p>`));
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
fs.mkdirSync(path.join(outDir, 'data/daily'), { recursive: true });
const real = realPool();
fs.writeFileSync(path.join(outDir, 'data/daily/real.js'), `/* Generated by scripts/build-quiz.js from the 2026/27 quiz data. Do not edit. */\nVARRoom.addPool(${JSON.stringify(real)});\n`);
console.log(`${real.incidents.length} real daily incidents`);
console.log(`${cards.length} cards, ${written.length} pages, ${Object.keys(overrides).length} Laws overrides`);
