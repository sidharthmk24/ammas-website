const fs = require('fs');

const svg = fs.readFileSync('public/figma/99695.svg', 'utf8');
const dMatch = svg.match(/d="([^"]+)"/);
if (!dMatch) {
  console.log('No d attribute found');
  process.exit(1);
}
const d = dMatch[1];
const subpaths = [];
let last = 0;
for (let i = 1; i < d.length; i++) {
  if (d[i] === 'M') {
    subpaths.push(d.slice(last, i));
    last = i;
  }
}
subpaths.push(d.slice(last));
console.log('Total subpaths:', subpaths.length);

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
  return {
    minX: Math.round(minX * 10) / 10,
    maxX: Math.round(maxX * 10) / 10,
    minY: Math.round(minY * 10) / 10,
    maxY: Math.round(maxY * 10) / 10,
    w: Math.round((maxX - minX) * 10) / 10,
    h: Math.round((maxY - minY) * 10) / 10,
    cx: Math.round(((minX + maxX) / 2) * 10) / 10,
    cy: Math.round(((minY + maxY) / 2) * 10) / 10
  };
}

subpaths.forEach((sp, i) => {
  const b = getBounds(sp);
  console.log(`[${i}] w=${b.w} h=${b.h} x=${b.minX}..${b.maxX} y=${b.minY}..${b.maxY} center=(${b.cx},${b.cy}) len=${sp.length}`);
});

