const fs = require('fs');

const content = fs.readFileSync('.gitignore', 'utf8');
const lines = content.split('\n');

const pathLine = lines[52];
const match = pathLine.match(/d="([^"]+)"/);
if (!match) {
  console.log('No match found');
  process.exit(1);
}
const d = match[1];
console.log('Full d length:', d.length);

const subpaths = [];
let lastIdx = 0;
for (let i = 1; i < d.length; i++) {
  if (d[i] === 'M') {
    subpaths.push(d.slice(lastIdx, i));
    lastIdx = i;
  }
}
subpaths.push(d.slice(lastIdx));
console.log('Total subpaths:', subpaths.length);

function getBounds(sp) {
  const coords = [];
  const regex = /[-+]?[0-9]*\.?[0-9]+/g;
  let m;
  while ((m = regex.exec(sp)) !== null) {
    coords.push(parseFloat(m[0]));
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < coords.length; i += 2) {
    const x = coords[i];
    const y = coords[i+1];
    if (x !== undefined && y !== undefined) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return { minX: Math.round(minX), maxX: Math.round(maxX), minY: Math.round(minY), maxY: Math.round(maxY), count: coords.length / 2 };
}

const bounds = subpaths.map((sp, idx) => ({ idx, ...getBounds(sp), len: sp.length }));

console.log('--- Vapour candidates (x: 430-580, y: 350-460) ---');
bounds.filter(b => b.minX >= 430 && b.maxX <= 600 && b.minY >= 350 && b.maxY <= 465)
      .forEach(b => console.log(JSON.stringify(b)));

console.log('--- Subpaths with large bounds (like outer outline or arm) ---');
bounds.filter(b => (b.maxX - b.minX > 300) || (b.maxY - b.minY > 300))
      .forEach(b => console.log(JSON.stringify(b)));
