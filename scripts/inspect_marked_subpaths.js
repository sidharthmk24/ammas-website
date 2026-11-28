const fs = require('fs');
const content = fs.readFileSync('.gitignore', 'utf8');
const lines = content.split('\n');
const pathLine = lines[52];
const d = pathLine.match(/d="([^"]+)"/)[1];
const subpaths = [];
let lastIdx = 0;
for (let i = 1; i < d.length; i++) {
  if (d[i] === 'M') { subpaths.push(d.slice(lastIdx, i)); lastIdx = i; }
}
subpaths.push(d.slice(lastIdx));

function getBounds(sp) {
  const coords = [];
  const regex = /[-+]?[0-9]*\.?[0-9]+/g;
  let m;
  while ((m = regex.exec(sp)) !== null) coords.push(parseFloat(m[0]));
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < coords.length; i += 2) {
    const x = coords[i], y = coords[i+1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX: Math.round(minX), maxX: Math.round(maxX), minY: Math.round(minY), maxY: Math.round(maxY), w: Math.round(maxX - minX), h: Math.round(maxY - minY) };
}

console.log('--- Top-left vine subpaths (x < 200, y < 250) ---');
subpaths.forEach((sp, idx) => {
  const b = getBounds(sp);
  if (b.maxX <= 200 && b.maxY <= 250 && b.minY >= 50) {
    console.log(idx, JSON.stringify(b));
  }
});

console.log('--- Bottle plant subpaths (x: 50-200, y: 390-530) ---');
subpaths.forEach((sp, idx) => {
  const b = getBounds(sp);
  if (b.minX >= 50 && b.maxX <= 200 && b.minY >= 390 && b.maxY <= 530) {
    console.log(idx, JSON.stringify(b));
  }
});
