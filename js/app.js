/* VAR Room — screens and game flow. */
(function () {
  'use strict';
  const V = window.VARRoom;
  const app = document.getElementById('app');

  const store = {
    get(k) {
      try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : null;
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {
        /* storage unavailable: play still works */
      }
    },
  };

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  let S = null; // game state
  let pitch = null;
  let timerRaf = 0;
  let keyHandler = null;

  function setKeys(fn) {
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = fn;
    if (fn) document.addEventListener('keydown', fn);
  }

  function teardown() {
    cancelAnimationFrame(timerRaf);
    if (pitch) {
      pitch.destroy();
      pitch = null;
    }
    setKeys(null);
  }

  function clubChip(club, extra) {
    return `<span class="chip ${extra || ''}" style="--c:${club.color}"><i></i>${esc(club.name)}</span>`;
  }

  // ---------------------------------------------------------------- intro
  function stats() {
    let played = 0;
    V.puzzles.forEach((p) => {
      if (store.get('varroom:' + p.id)) played++;
    });
    let streak = 0;
    const d = new Date();
    if (!store.get('varroom:' + V.fmtDate(d))) d.setDate(d.getDate() - 1);
    while (store.get('varroom:' + V.fmtDate(d))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return { played, streak };
  }

  function intro() {
    teardown();
    const today = V.todayId();
    const todays = V.puzzles.find((p) => p.id === today);
    const todayRes = todays && store.get('varroom:' + today);
    const st = stats();
    let main;
    if (!todays) {
      main = '<p class="prev">No VAR Room today. The next puzzle lands on its date.</p>';
    } else if (todayRes) {
      main = `<div class="prev">Today: <b>${todayRes.total}</b> pts · ${esc(todayRes.rank)} · ${todayRes.grid}<br>Next puzzle tomorrow.</div>
        <button class="btn primary big" id="share-today">Copy today’s result</button>`;
    } else {
      main = '<button class="btn primary big" id="play-today">Play today’s VAR Room</button>';
    }
    const archive = V.puzzles
      .map((p) => {
        const r = store.get('varroom:' + p.id);
        return `<li><button class="btn ghost" data-id="${esc(p.id)}">${esc(p.dates || p.id)} · ${esc(p.title)}</button>${
          r ? `<span class="arc-res">${r.grid} ${r.total} pts</span>` : ''
        }</li>`;
      })
      .join('');
    app.innerHTML = `
      <section class="intro">
        <div class="monitor">
          <div class="rec"><span></span>LIVE · REVIEW ROOM 3</div>
          <h1>Are you smarter than <em>VAR?</em></h1>
          <p class="tag">One puzzle a day: five incidents, 30 seconds each. You make the call.</p>
          ${todays && todays.sample ? '<p class="sample">Sample puzzle: the clubs and incidents are made up.</p>' : ''}${todays && todays.fictional ? '<p class="sample">Today’s five are fictional: made-up clubs and players, real Laws of the Game.</p>' : ''}
          ${main}
          <p class="stats">Played ${st.played} · Streak ${st.streak}</p>
        </div>
        <div class="how">
          <div><b>1 · Watch</b><span>A top-down replay or a written report of the incident, plus what the referee gave on the field.</span></div>
          <div><b>2 · Decide</b><span>Answer the question VAR is checking. You have 30 seconds, and faster correct answers earn bonus points.</span></div>
          <div><b>3 · Face the fans</b><span>Your call is checked against the Laws of the Game. Then the fan rage meter shows how each fanbase took it.</span></div>
        </div>
        ${archive ? `<div class="archive-wrap"><h3>Past puzzles</h3><ul class="archive">${archive}</ul></div>` : ''}
        <p class="keys">Keys: <kbd>1</kbd>–<kbd>4</kbd> pick an answer · <kbd>L</kbd> draw lines · <kbd>Space</kbd> pause · <kbd>R</kbd> replay</p>
      </section>`;
    const play = document.getElementById('play-today');
    if (play) play.onclick = () => startWeek(todays, false);
    const sh = document.getElementById('share-today');
    if (sh)
      sh.onclick = async (e) => {
        try {
          await navigator.clipboard.writeText(todayRes.share || '');
          e.currentTarget.textContent = 'Copied ✓';
        } catch (err) {
          e.currentTarget.textContent = 'Copy blocked: copy it from the results screen';
        }
      };
    app.querySelectorAll('.archive button').forEach((btn) => {
      btn.onclick = () => {
        const p = V.puzzles.find((x) => x.id === btn.dataset.id);
        startWeek(p, !!store.get('varroom:' + p.id));
      };
    });
  }

  // ---------------------------------------------------------------- game
  function startWeek(week, practice) {
    S = { week, idx: 0, results: [], rage: {}, total: 0, practice };
    Object.keys(week.clubs).forEach((k) => (S.rage[k] = 0));
    showIncident();
  }

  function hud() {
    const n = S.week.incidents.length;
    const pips = S.week.incidents
      .map((_, i) => {
        const r = S.results[i];
        const cls = !r ? (i === S.idx ? 'now' : '') : r.score.correct ? 'ok' : r.score.partial ? 'part' : 'bad';
        return `<i class="${cls}"></i>`;
      })
      .join('');
    return `
      <header class="hud">
        <a class="brand" href="https://thesportzine.com" aria-label="The Sportzine home"><img src="img/sportzine-logo.png" alt="The Sportzine" height="20"></a>
        <div class="pips" aria-label="Incident ${S.idx + 1} of ${n}">${pips}</div>
        <div class="score"><span>${S.total}</span> pts</div>
      </header>`;
  }

  function rageBars(inc, deltas) {
    const sides = ['home', 'away'];
    return sides
      .map((side) => {
        const id = inc.match[side];
        const club = S.week.clubs[id];
        const v = S.rage[id];
        const lvl = V.rageLevel(v);
        const d = deltas ? deltas[side] : null;
        return `
        <div class="rage-row">
          ${clubChip(club)}
          <div class="meter"><b style="width:${Math.min(100, v)}%"></b></div>
          <span class="lvl" title="${lvl.label}">${lvl.emoji}</span>
          ${d != null && d !== 0 ? `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</span>` : ''}
        </div>`;
      })
      .join('');
  }

  function decideHTML(inc, opts, shown) {
    if (!shown) {
      return `<div class="reveal-box">
          <p>Read the report, then reveal the question. The ${V.TIME_LIMIT}-second clock starts when you do.</p>
          <button class="btn primary big" id="reveal">Reveal question</button>
        </div>`;
    }
    return `<h3 class="question">${esc(inc.question)}</h3>
        <div class="timer"><div class="bar" id="tbar"></div><span id="tnum">${V.TIME_LIMIT.toFixed(1)}</span></div>
        <div class="calls" style="--n:${opts.length}">
          ${opts
            .map(
              (o, i) => `<button class="call ico-${esc(o.icon || 'play-on')}" data-call="${esc(o.id)}">
              <kbd>${i + 1}</kbd><b>${esc(o.label)}</b>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</button>`
            )
            .join('')}
        </div>`;
  }

  // Starts the clock and wires the answer buttons and number keys.
  function startRound(inc, opts) {
    S.decided = false;
    S.deadline = performance.now() + V.TIME_LIMIT * 1000;
    app.querySelectorAll('.call').forEach((b) => (b.onclick = () => decide(b.dataset.call)));
    const tbar = document.getElementById('tbar');
    const tnum = document.getElementById('tnum');
    const tick = () => {
      const left = Math.max(0, (S.deadline - performance.now()) / 1000);
      tbar.style.transform = `scaleX(${left / V.TIME_LIMIT})`;
      tbar.classList.toggle('hot', left <= 5);
      tnum.textContent = left.toFixed(1);
      if (left <= 0) return decide(null);
      timerRaf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(timerRaf);
    timerRaf = requestAnimationFrame(tick);
    setKeys((e) => {
      if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      const c = opts[parseInt(e.key, 10) - 1];
      if (/^[1-9]$/.test(e.key) && c && !S.decided) {
        e.preventDefault();
        decide(c.id);
        return;
      }
      replayKeys(e, inc);
    });
  }

  // For detailed incidents: the question and clock appear only after the reveal click.
  function bindReveal(inc, opts) {
    setKeys((e) => replayKeys(e, inc));
    document.getElementById('reveal').onclick = () => {
      document.getElementById('decide').innerHTML = decideHTML(inc, opts, true);
      startRound(inc, opts);
    };
  }

  function showIncident() {
    teardown();
    S.decided = false;
    const inc = S.week.incidents[S.idx];
    const home = S.week.clubs[inc.match.home];
    const away = S.week.clubs[inc.match.away];
    const isReplay = inc.format === 'replay';
    const opts = V.shuffle(inc.options, inc.id);
    const media = isReplay
      ? `<div class="screen"><canvas id="pitch" aria-label="Top-down replay of the incident"></canvas>
           <div class="caption" id="caption"></div></div>
         <div class="controls">
           <button class="btn ghost" id="c-replay">⟲ Replay</button>
           <button class="btn ghost" id="c-pause">❚❚ Pause</button>
           <button class="btn ghost toggle" id="c-slow">½× Slow-mo</button>
           ${inc.replay.offsideCheck ? '<button class="btn ghost toggle" id="c-lines">📏 Draw lines</button>' : ''}
           <input type="range" id="c-scrub" min="0" max="${inc.replay.duration}" step="0.01" value="0" aria-label="Scrub replay">
         </div>
         ${inc.brief ? `<p class="brief">${esc(inc.brief)}</p>` : ''}`
      : `<div class="report">
           <div class="report-head">MATCH REPORT · ${esc(inc.match.minute)}${/^\d/.test(inc.match.minute) ? "'" : ''}</div>
           ${inc.text.map((p) => `<p>${esc(p)}</p>`).join('')}
           ${inc.facts ? `<ul class="facts">${inc.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
         </div>`;

    app.innerHTML = `
      ${hud()}
      <section class="incident">
        <div class="match">
          ${clubChip(home)} <span class="sc">${inc.match.score ? esc(inc.match.score) : 'v'}</span> ${clubChip(away)}
          <span class="min">${esc(inc.match.minute)}${/^\d/.test(inc.match.minute) ? "'" : ''}</span>
          <span class="num">Incident ${S.idx + 1}/${S.week.incidents.length}</span>
        </div>
        <h2>${esc(inc.title)}</h2>
        <div class="onfield"><span>ON-FIELD</span>${esc(inc.onField)}</div>
        <div class="media">${media}</div>
      </section>
      <section class="decide" id="decide">${decideHTML(inc, opts, !inc.reveal)}</section>
      <section class="rage" id="rage">
        <div class="rage-title">FAN RAGE</div>
        ${rageBars(inc)}
      </section>`;

    if (isReplay) setupReplay(inc);
    if (inc.reveal) bindReveal(inc, opts);
    else startRound(inc, opts);
    app.scrollIntoView({ block: 'start' });
  }

  function replayKeys(e, inc) {
    if (!pitch) return;
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      document.getElementById('c-pause').click();
    } else if (k === 'r') {
      document.getElementById('c-replay').click();
    } else if (k === 'l' && inc.replay.offsideCheck) {
      document.getElementById('c-lines').click();
    }
  }

  function setupReplay(inc) {
    const canvas = document.getElementById('pitch');
    const caption = document.getElementById('caption');
    const scrub = document.getElementById('c-scrub');
    const pauseBtn = document.getElementById('c-pause');
    const linesBtn = document.getElementById('c-lines');
    const caps = inc.replay.captions || [];
    let lastCap = null;
    pitch = new window.VARPitch.PitchView(canvas, {
      onTime(t) {
        let cur = '';
        for (const [ct, txt] of caps) if (t >= ct) cur = txt;
        if (cur !== lastCap) {
          caption.textContent = cur;
          caption.classList.toggle('show', !!cur);
          lastCap = cur;
        }
        if (document.activeElement !== scrub) scrub.value = t;
        pauseBtn.textContent = pitch && pitch.playing && !pitch.linesOn ? '❚❚ Pause' : '▶ Play';
        if (linesBtn) linesBtn.classList.toggle('on', !!(pitch && pitch.linesOn));
      },
    });
    pitch.load(inc.replay, S.week.clubs, inc.match);
    document.getElementById('c-replay').onclick = () => pitch.restart();
    pauseBtn.onclick = () => pitch.togglePlay();
    const slow = document.getElementById('c-slow');
    slow.onclick = () => {
      const on = !slow.classList.contains('on');
      slow.classList.toggle('on', on);
      pitch.setSlow(on);
    };
    if (linesBtn) linesBtn.onclick = () => pitch.showLines(!pitch.linesOn);
    scrub.oninput = () => {
      pitch.playing = false;
      pitch.seek(parseFloat(scrub.value));
    };
  }

  function decide(callId) {
    if (S.decided) return;
    S.decided = true;
    cancelAnimationFrame(timerRaf);
    const inc = S.week.incidents[S.idx];
    const left = Math.max(0, (S.deadline - performance.now()) / 1000);
    const score = V.scoreCall(inc, callId, left);
    const deltas = V.rageFor(inc, callId);
    ['home', 'away'].forEach((side) => {
      const id = inc.match[side];
      S.rage[id] = Math.max(0, S.rage[id] + deltas[side]);
    });
    S.total += score.total;
    S.results[S.idx] = { id: inc.id, call: callId, score, deltas, timeLeft: left };
    reveal(inc, callId, score, deltas);
  }

  function reveal(inc, callId, score, deltas) {
    const decideEl = document.getElementById('decide');
    const correctIds = Object.keys(inc.points).filter((k) => inc.points[k] === 100);
    const label = (id) => (inc.options.find((o) => o.id === id) || { label: id }).label;
    const correctLabels = correctIds.map(label).join(' / ');
    const yours = callId ? label(callId) : 'No call. Time ran out';
    const cls = score.correct ? 'ok' : score.partial ? 'part' : 'bad';
    const stamp = score.correct ? 'CORRECT' : score.partial ? 'PARTLY RIGHT' : score.timedOut ? 'TOO SLOW' : 'WRONG CALL';

    // the loudest reaction from this incident
    const sides = ['home', 'away'].sort((a, b) => deltas[b] - deltas[a]);
    const loud = sides[0];
    const loudClub = S.week.clubs[inc.match[loud]];
    const quietClub = S.week.clubs[inc.match[sides[1]]];
    const r = (S.idx * 7 + (callId || 'x').length) / 11;

    decideEl.innerHTML = `
      <div class="verdict ${cls}">
        <div class="stamp">${stamp}</div>
        <div class="v-main">
          <div class="v-row"><span>Your call</span><b>${esc(yours)}</b></div>
          <div class="v-row"><span>Laws say</span><b>${esc(correctLabels)}</b></div>
          <div class="v-pts">+${score.total}<small>${score.base} call${score.bonus ? ` + ${score.bonus} speed` : ''}</small></div>
        </div>
        <div class="law">
          <div class="law-ref">${esc(inc.verdict.law)}</div>
          <h3>${esc(inc.verdict.headline)}</h3>
          <p>${esc(inc.verdict.explanation)}</p>
          ${
            inc.sources
              ? `<div class="sources">Sources: ${inc.sources
                  .map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`)
                  .join(' · ')}</div>`
              : ''
          }
        </div>
        <div class="fans-slot" id="fans"></div>
        <div class="reaction">
          <div class="quote"><b>${esc(loudClub.name)} fans:</b> “${esc(V.quip(deltas[loud], r % 1))}”</div>
          ${
            deltas[sides[1]] < 0
              ? `<div class="quote calm"><b>${esc(quietClub.name)} fans:</b> “${esc(V.quip(deltas[sides[1]], (r * 3) % 1))}”</div>`
              : ''
          }
        </div>
        <button class="btn primary big" id="next">${S.idx + 1 < S.week.incidents.length ? 'Next incident →' : 'See your verdict →'}</button>
      </div>`;
    document.getElementById('rage').innerHTML = `<div class="rage-title">FAN RAGE</div>${rageBars(inc, deltas)}`;
    // re-render HUD for the score/pips
    app.querySelector('.hud').outerHTML = hud();

    app.querySelectorAll('.call').forEach((b) => {
      b.disabled = true;
      b.classList.toggle('picked', b.dataset.call === callId);
    });
    if (pitch && inc.replay.offsideCheck) {
      pitch.showLines(true);
    }
    const go = () => {
      S.idx += 1;
      if (S.idx < S.week.incidents.length) showIncident();
      else results();
    };
    document.getElementById('next').onclick = go;
    setKeys((e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        go();
        return;
      }
      replayKeys(e, inc);
    });
    if (callId && window.VARVotes && VARVotes.enabled) {
      VARVotes.submit(S.week.id, inc.id, callId)
        .then((rows) => {
          const el = document.getElementById('fans');
          if (el && rows) el.innerHTML = VARVotes.render(inc.options, callId, rows);
        })
        .catch(() => {});
    }
    document.getElementById('decide').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---------------------------------------------------------------- leaderboard
  // Like the other Sportzine games: sign up once (name, country, optional X and email),
  // then each day's first score posts itself. Top 10 shown.
  function whoHtml(r) {
    const x = r.x ? ` <a class="bx" href="https://x.com/${encodeURIComponent(r.x)}" target="_blank" rel="noopener">@${esc(r.x)}</a>` : '';
    return `<b>${esc(r.name)}</b><small>${esc(r.country)}${x}</small>`;
  }
  function boardRows(rows, myRank) {
    const list = rows.slice(0, 10).map((r, i) =>
      `<li class="${i + 1 === myRank ? 'me' : ''}"><span>${i + 1}</span><span class="who">${whoHtml(r)}${i + 1 === myRank ? ' <i class="you">You</i>' : ''}</span><em>${r.total}</em></li>`);
    return list.join('') || '<li class="empty">No scores yet today. Be the first.</li>';
  }

  function setupBoard(week, total) {
    const slot = document.getElementById('board-slot');
    if (!slot || !(window.VARBoard && VARBoard.enabled)) return;
    const B = VARBoard;
    slot.innerHTML = `<div class="board">
        <h3>Today's leaderboard</h3>
        <div id="board-me"></div>
        <p class="board-msg" id="boardmsg" role="status"></p>
        <ol class="board-list" id="boardlist"><li class="empty">Loading…</li></ol>
      </div>`;
    const list = document.getElementById('boardlist');
    const msg = document.getElementById('boardmsg');
    const me = document.getElementById('board-me');
    let myRank = null;
    const show = (rows) => { list.innerHTML = boardRows(rows || [], myRank); };
    const refresh = () => B.top(week.id).then(show).catch(() => { list.innerHTML = '<li class="empty">Board unavailable right now.</li>'; });

    const post = () => {
      msg.textContent = 'Saving your score…';
      B.submit(week.id, total)
        .then((d) => {
          myRank = d.rank;
          msg.innerHTML = d.already
            ? `Your first score today is on the board: you're <b>#${d.rank}</b>.`
            : `You're <b>#${d.rank}</b> on today's board.${d.rank > 10 ? ' Only the top 10 show here.' : ''}`;
          show(d.top);
          if (typeof gtag === 'function') gtag('event', 'leaderboard_submit', { total });
        })
        .catch(() => { msg.innerHTML = 'Could not save your score. <button class="btn" id="board-retry" type="button">Retry</button>'; document.getElementById('board-retry').onclick = post; });
    };

    const form = (P) => {
      const opts = B.COUNTRIES.map((c) => `<option${P && P.country === c ? ' selected' : ''}>${esc(c)}</option>`).join('');
      me.innerHTML = `<form id="signup" class="signup" novalidate>
          <p class="signup-sub">Get on the board. No account or password needed. Your name and country could appear on the leaderboard.</p>
          <label>Name <span class="req">required</span><input id="sg-name" maxlength="20" autocomplete="nickname" value="${esc(P ? P.name : '')}"></label>
          <label>Country <span class="req">required</span><select id="sg-country"><option value="">Choose your country</option>${opts}</select></label>
          <label>X username <span class="opt">(optional)</span><span class="gx"><span>@</span><input id="sg-x" maxlength="15" autocomplete="off" placeholder="yourhandle" value="${esc(P ? P.x || '' : '')}"></span></label>
          <label>Email <span class="opt">(optional)</span><input id="sg-email" type="email" maxlength="80" autocomplete="email" placeholder="you@example.com"></label>
          <p class="signup-note">Enter email for The Sportzine newsletter. We promise no spam. By signing up you agree to our <a href="https://thesportzine.com/privacy-policy/" target="_blank" rel="noopener">privacy policy</a>.</p>
          <p class="signup-err" id="sg-err" role="alert"></p>
          <button class="btn primary" type="submit">Post my score</button>
        </form>`;
      document.getElementById('signup').onsubmit = (e) => {
        e.preventDefault();
        const p = {
          name: document.getElementById('sg-name').value.replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20),
          country: document.getElementById('sg-country').value,
          x: document.getElementById('sg-x').value.trim().replace(/^@+/, ''),
          email: document.getElementById('sg-email').value.trim(),
        };
        const bad = B.check(p);
        if (bad) { document.getElementById('sg-err').textContent = bad; return; }
        const isNew = !B.profile();
        B.setProfile(p);
        if (typeof gtag === 'function') gtag('event', isNew ? 'profile_created' : 'profile_updated', { has_email: !!p.email, has_x: !!p.x });
        signedIn();
        post();
      };
    };
    const signedIn = () => {
      const P = B.profile();
      me.innerHTML = `<p class="board-as">Playing as ${whoHtml(P)} <button class="linkbtn" id="board-edit" type="button">Edit</button></p>`;
      document.getElementById('board-edit').onclick = () => form(B.profile());
    };

    if (B.profile()) { signedIn(); post(); } else { form(null); refresh(); }
  }

  // ---------------------------------------------------------------- results
  function results() {
    teardown();
    const week = S.week;
    const rank = V.rank(S.total);
    const max = week.incidents.length * V.MAX_PER_INCIDENT;
    const correct = S.results.filter((r) => r.score.correct).length;
    const grid = S.results
      .map((r) => (r.score.timedOut ? '⏱️' : r.score.correct ? '🟩' : r.score.partial ? '🟨' : '🟥'))
      .join('');
    const involved = Object.keys(S.rage)
      .filter((id) => week.incidents.some((i) => i.match.home === id || i.match.away === id))
      .sort((a, b) => S.rage[b] - S.rage[a]);
    const angriest = week.clubs[involved[0]];

    const share =
      `VAR Room · ${week.title}${week.sample ? ' (sample)' : ''}\n` +
      `${grid}  ${S.total} pts · ${rank}\n` +
      `Most furious: ${angriest.name} ${V.rageLevel(S.rage[involved[0]]).emoji}`;

    if (!S.practice) store.set('varroom:' + week.id, { total: S.total, rank, grid, share, at: Date.now() });
    app.innerHTML = `
      ${hud()}
      <section class="results">
        <div class="monitor">
          <div class="rec"><span></span>FULL-TIME REVIEW</div>
          <div class="final">${S.total}<small>/ ${max}</small></div>
          <div class="rank">${esc(rank)}</div>
          <div class="grid">${grid}</div>
          <p>${correct} of ${week.incidents.length} calls matched the Laws of the Game.${S.practice ? ' Practice run, so your saved score is unchanged.' : ''}</p>
          <div class="actions">
            <button class="btn primary" id="share">Copy result</button>
            <button class="btn ghost" id="again">Back to start</button>
          </div>
          <pre class="share" id="sharetext">${esc(share)}</pre>
        </div>
        <div id="board-slot"></div>
        <div class="table">
          <h3>Your calls</h3>
          ${S.results
            .map((r, i) => {
              const inc = week.incidents[i];
              const opt = r.call && inc.options.find((o) => o.id === r.call);
              const yours = opt ? opt.label : 'No call';
              const cls = r.score.correct ? 'ok' : r.score.partial ? 'part' : 'bad';
              return `<div class="row ${cls}"><span class="t">${esc(inc.title)}</span>
                <span class="y">${esc(yours)}</span><span class="p">+${r.score.total}</span></div>`;
            })
            .join('')}
          <h3>Fan rage table</h3>
          ${involved
            .map((id) => {
              const c = week.clubs[id];
              const v = S.rage[id];
              return `<div class="rage-row">${clubChip(c)}<div class="meter"><b style="width:${Math.min(100, v)}%"></b></div>
                <span class="lvl">${V.rageLevel(v).emoji}</span><span class="val">${v}</span></div>`;
            })
            .join('')}
        </div>
      </section>`;
    document.getElementById('again').onclick = () => intro();
    document.getElementById('share').onclick = async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(share);
        btn.textContent = 'Copied ✓';
      } catch (err) {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(document.getElementById('sharetext'));
        sel.removeAllRanges();
        sel.addRange(range);
        btn.textContent = 'Selected: press Ctrl/Cmd+C';
      }
    };
    if (!S.practice) setupBoard(week, S.total);
  }

  V.fillDaily(V.todayId(), 6);
  intro();
})();
