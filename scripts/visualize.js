const fs = require('fs');
const content = fs.readFileSync('.gitignore', 'utf8');
const lines = content.split('\n');
const pathLine = lines[52];
const d = pathLine.match(/d="([^"]+)"/)[1];

const subpaths = [];
let lastIdx = 0;
for (let i = 1; i < d.length; i++) {
  if (d[i] === 'M') {
    subpaths.push(d.slice(lastIdx, i));
    lastIdx = i;
  }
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

// Generate an HTML with individual renders of candidate subpaths
let html = `<!DOCTYPE html><html><body style="background:#FFFDF7;padding:20px;font-family:sans-serif;"><h2>Subpaths Visualizer</h2><div style="display:flex;flex-wrap:wrap;gap:15px;">`;

subpaths.forEach((sp, idx) => {
  const b = getBounds(sp);
  // Filter for top left vine (x: 70-180, y: 50-250) or bottle plant (x: 70-190, y: 390-520) or vapour (x: 430-580, y: 360-470)
  const isTopLeft = b.minX >= 60 && b.maxX <= 200 && b.minY >= 60 && b.maxY <= 250 && b.w < 100 && b.h < 100;
  const isBottle = b.minX >= 60 && b.maxX <= 190 && b.minY >= 390 && b.maxY <= 530 && b.w < 120 && b.h < 120;
  const isVapour = b.minX >= 430 && b.maxX <= 580 && b.minY >= 360 && b.maxY <= 470;

  if (isTopLeft || isBottle || isVapour) {
    const type = isVapour ? 'VAPOUR' : isTopLeft ? 'TOP-LEFT' : 'BOTTLE';
    html += `
      <div style="border:1px solid #ccc;padding:8px;background:white;text-align:center;">
        <span style="font-size:11px;font-weight:bold;">#${idx} [${type}] (${b.minX},${b.minY} ${b.w}x${b.h})</span><br/>
        <svg width="150" height="150" viewBox="${b.minX - 10} ${b.minY - 10} ${b.w + 20} ${b.h + 20}">
          <path d="${sp}" fill="#470D06" />
        </svg>
      </div>
    `;
  }
});

html += `</div></body></html>`;
fs.writeFileSync('scripts/visualize_subpaths.html', html);
console.log('Wrote scripts/visualize_subpaths.html');
