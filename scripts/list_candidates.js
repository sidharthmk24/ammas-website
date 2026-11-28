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

subpaths.forEach((sp, idx) => {
  const b = getBounds(sp);
  const isTopLeft = b.minX >= 60 && b.maxX <= 200 && b.minY >= 60 && b.maxY <= 250 && b.w < 100 && b.h < 100;
  const isBottle = b.minX >= 60 && b.maxX <= 220 && b.minY >= 390 && b.maxY <= 530 && b.w < 120 && b.h < 120;
  const isVapour = b.minX >= 430 && b.maxX <= 580 && b.minY >= 360 && b.maxY <= 470;
  if (isVapour) console.log('VAPOUR:', idx, JSON.stringify(b));
  if (isTopLeft) console.log('TOP-LEFT:', idx, JSON.stringify(b));
  if (isBottle) console.log('BOTTLE:', idx, JSON.stringify(b));
});
