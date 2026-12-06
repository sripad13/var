// Leaderboard by share of correct calls over every daily quiz, like the other Sportzine games: name and country (required), X and email (optional).
// Uses the same Apps Script backend and request helper as js/votes.js (load that first). No accounts.
(function () {
  const { enabled, api, deviceId } = window.VARVotes;
  const KEY = 'varroom:profile';

  const ISO = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
  const COUNTRIES = (() => {
    let dn = null;
    try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* old browser: codes */ }
    const l = ISO.map((c) => (dn ? dn.of(c) : c)).concat(['England', 'Scotland', 'Wales', 'Northern Ireland']);
    return [...new Set(l)].sort((a, b) => a.localeCompare(b));
  })();

  // Same rude-word check as the other games and the backend.
  const WORDS = ['fuk', 'fck', 'sht', 'ass', 'cunt', 'cock', 'dick', 'piss', 'prick', 'tit', 'wank', 'bloody'];
  const PARTS = ['fuck', 'shit', 'bitch', 'bastard', 'pussy', 'asshole', 'motherfuck', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'wanker', 'twat', 'bollocks'];
  function isVulgar(s) {
    if (!s) return false;
    const t = String(s).toLowerCase().replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]);
    if (t.split(/[^a-z]+/).some((w) => WORDS.includes(w))) return true;
    const flat = t.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
    return PARTS.some((w) => flat.includes(w.replace(/(.)\1+/g, '$1')));
  }

  function profile() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function saveProfile(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* kept for this visit only */ }
  }

  // Checks the sign-up form. Returns an error message, or '' when fine.
  function check({ name, country, x, email }) {
    if (!name) return 'Please enter your name.';
    if (!country) return 'Please choose your country.';
    if (x && !/^[A-Za-z0-9_]{1,15}$/.test(x)) return 'X usernames use only letters, numbers and _ (up to 15).';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'That email address doesn’t look right.';
    if (isVulgar(name) || isVulgar(x) || isVulgar(email)) return 'Please keep rude words out of your name, X handle and email.';
    return '';
  }

  // Saves the profile and sends the sign-up to the Sheet; retried on later visits until it lands.
  function setProfile(p) {
    const P = { name: p.name, country: p.country, x: p.x || '', email: p.email || '', synced: false };
    saveProfile(P);
    sync();
    return P;
  }
  function sync() {
    const P = profile();
    if (!enabled || !P || P.synced) return;
    api(null, { type: 'player', name: P.name, country: P.country, x: P.x, email: P.email })
      .then((d) => {
        if (d && d.ok) {
          const cur = profile();
          if (cur && cur.name === P.name) { cur.synced = true; delete cur.email; saveProfile(cur); }
        }
      })
      .catch(() => {});
  }

  // Posts today's result (first one per device per day counts). Resolves { rank, days, minDays, top }.
  function submit(day, total, correct, answered) {
    const P = profile();
    return api(null, { type: 'score', day, name: P.name, country: P.country, x: P.x || '', total, correct, answered, device: deviceId() })
      .then((d) => {
        if (!d.ok) throw new Error(d.error || 'rejected');
        return d;
      });
  }

  function top() {
    return api({ board: 'all' });
  }

  // Quiz pages with their own board (e.g. var-mistakes-pl2627): first full attempt per device.
  function submitSet(set, correct, answered) {
    const P = profile();
    return api(null, { type: 'set', set, name: P.name, country: P.country, x: P.x || '', correct, answered, device: deviceId() })
      .then((d) => {
        if (!d.ok) throw new Error(d.error || 'rejected');
        return d;
      });
  }
  function topSet(set) {
    return api({ board: set });
  }

  if (enabled) sync();
  window.VARBoard = { enabled, COUNTRIES, profile, setProfile, check, submit, top, submitSet, topSet };
})();
