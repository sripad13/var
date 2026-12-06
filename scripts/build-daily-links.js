// Writes one page per daily quiz, quiz-YYYY-MM-DD.html, so every quiz has its own link.
// Each page is index.html with its own title, description and share tags; js/app.js reads
// the date from the address. Pages run from the first puzzle to a year ahead (future dates
// say when they open), so no deploy is needed for new days.
// Usage: node scripts/build-daily-links.js [siteDir]   (default: repo root; the deploy uses _site)
const fs = require('fs');
const path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const FIRST = '2026-12-05';
const AHEAD_DAYS = 400;
const SITE = 'https://var.thesportzine.com';

const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const nice = (id) => new Date(id + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const end = new Date();
end.setUTCDate(end.getUTCDate() + AHEAD_DAYS);
let n = 0;
for (const d = new Date(FIRST + 'T12:00:00Z'); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
  const id = d.toISOString().slice(0, 10);
  const title = `VAR Room quiz, ${nice(id)}: are you smarter than VAR? | The Sportzine`;
  const desc = `Five football incidents from ${nice(id)}. 30 seconds each. Penalty, red card, offside or play on? Your calls are checked against the Laws of the Game.`;
  const url = `${SITE}/quiz-${id}`;
  const tags = `<link rel="canonical" href="${url}">\n  <meta property="og:title" content="${title}">\n  <meta property="og:description" content="${desc}">\n  <meta property="og:url" content="${url}">\n  <meta property="og:type" content="website">\n  <meta name="twitter:card" content="summary">`;
  const html = index
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">\n  ${tags}`);
  fs.writeFileSync(path.join(dir, `quiz-${id}.html`), html);
  n++;
}
console.log(`${n} quiz pages (quiz-${FIRST} … quiz-${end.toISOString().slice(0, 10)})`);
