// Reads the puzzle file and writes one props file per replay incident for Remotion.
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(process.argv[2], 'utf8');
let puzzle = null;
vm.runInNewContext(src, { VARRoom: { addPuzzle: (p) => { puzzle = p; } } });
fs.mkdirSync(process.argv[3], { recursive: true });
for (const inc of puzzle.incidents) {
  if (!inc.replay) continue;
  const props = {
    replay: inc.replay,
    clubs: puzzle.clubs,
    home: inc.match.home,
    away: inc.match.away,
    caption: inc.title,
  };
  fs.writeFileSync(`${process.argv[3]}/${inc.id}.json`, JSON.stringify(props));
  console.log('props', inc.id);
}
