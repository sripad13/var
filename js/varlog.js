// VAR log: every key incident per gameweek, with a club filter. Facts only.
(function () {
  const L = window.VARLog;
  const root = document.getElementById('log');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KIND = { all: 'All', goal: 'Goals', penalty: 'Penalties', card: 'Cards', other: 'Other' };
  // Short club names for display; the data and filter values keep the full names.
  const SHORT = { 'Brighton & Hove Albion': 'Brighton', 'Tottenham Hotspur': 'Tottenham' };
  const club = (n) => SHORT[n] || n;
  const NO_REPORT = { 4: 'Round 4 report not loaded yet' };

  const rounds = L.rounds.slice().sort((a, b) => a.round - b.round);
  const clubs = Array.from(new Set(rounds.flatMap((r) => r.incidents.flatMap((i) => [i.home, i.away])))).sort();
  const maxRound = Math.max(...rounds.map((r) => r.round));
  const q = new URLSearchParams(location.search);
  const state = { club: clubs.includes(q.get('club')) ? q.get('club') : '', kind: KIND[q.get('type')] ? q.get('type') : 'all', over: q.get('overturned') === '1' };

  function sync() {
    const p = new URLSearchParams();
    if (state.club) p.set('club', state.club);
    if (state.kind !== 'all') p.set('type', state.kind);
    if (state.over) p.set('overturned', '1');
    history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
  }

  function match(i) {
    if (state.club && i.home !== state.club && i.away !== state.club) return false;
    if (state.kind !== 'all' && i.kind !== state.kind) return false;
    if (state.over && !i.overturned) return false;
    return true;
  }

  function row(i) {
    const me = state.club;
    const cls = i.overturned ? 'over' : '';
    return `<li class="lg-row ${cls}">
      <span class="lg-time">${esc(i.time)}</span>
      <div class="lg-body">
        <b>${esc(i.text)}</b>
        <small>${esc(club(i.home))} v ${esc(club(i.away))}</small>
      </div>
      <span class="lg-var ${cls}">${esc(i.note)}</span>
    </li>`;
  }

  function render() {
    const total = rounds.reduce((n, r) => n + r.incidents.length, 0);
    let shown = 0;
    const sections = [];
    for (let n = maxRound; n >= 1; n--) {
      const r = rounds.find((x) => x.round === n);
      if (!r) {
        sections.push(`<section class="lg-round missing"><h3>GW${n}</h3><p>${esc(NO_REPORT[n] || 'Not loaded yet')}</p></section>`);
        continue;
      }
      const list = r.incidents.filter(match);
      shown += list.length;
      if (!list.length) continue;
      const matches = {};
      list.forEach((i) => { (matches[`${i.home} v ${i.away}`] = matches[`${i.home} v ${i.away}`] || []).push(i); });
      sections.push(`<section class="lg-round"><h3>GW${n} <small>${list.length} of ${r.incidents.length} incidents · <a href="${esc(r.source.url)}" target="_blank" rel="noopener">source</a></small></h3>
        <ul class="lg-list">${list.map(row).join('')}</ul></section>`);
    }
    document.getElementById('lg-results').innerHTML =
      `<p class="lg-count">${shown} of ${total} incidents${state.club ? ` involving ${esc(club(state.club))}` : ''}</p>` +
      (sections.join('') || '<p class="lg-count">No incidents match these filters.</p>');
  }

  root.innerHTML = `
    <header class="lg-head"><a class="lg-back" href="./">← VAR Room</a><h1>VAR log <em>2026/27</em></h1>
      <p>Key incidents GW by GW, from the Premier League's official reports. Loaded so far: GW${rounds.map((r) => r.round).join(', GW')}.</p></header>
    <div class="lg-filters">
      <label>Club <select id="lg-club"><option value="">All clubs</option>${clubs.map((c) => `<option value="${esc(c)}" ${c === state.club ? 'selected' : ''}>${esc(club(c))}</option>`).join('')}</select></label>
      <div class="lg-chips" role="group" aria-label="Incident type">${Object.keys(KIND).map((k) => `<button type="button" data-k="${k}" class="${k === state.kind ? 'on' : ''}">${KIND[k]}</button>`).join('')}</div>
      <label class="lg-check"><input type="checkbox" id="lg-over" ${state.over ? 'checked' : ''}> VAR overturned only</label>
    </div>
    <div id="lg-results"></div>`;

  document.getElementById('lg-club').onchange = (e) => { state.club = e.target.value; sync(); render(); };
  document.getElementById('lg-over').onchange = (e) => { state.over = e.target.checked; sync(); render(); };
  root.querySelectorAll('.lg-chips button').forEach((b) => {
    b.onclick = () => {
      state.kind = b.dataset.k;
      root.querySelectorAll('.lg-chips button').forEach((x) => x.classList.toggle('on', x === b));
      sync(); render();
    };
  });
  render();
})();
