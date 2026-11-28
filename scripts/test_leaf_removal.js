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

// Let's inspect subpaths in the top-left area:
// In the top-left shelf/vine:
// Subpaths: 4, 9, 11, 17, 23, 79, 91, 98, 103
// Notice: subpath 11 is at (99, 100) - this is the outermost top-left leaf of the hanging vine!
// Let's check subpath 144 at (130, 419) and subpath 143 at (86, 418) - bottle plant leaves!

console.log('Subpath 11:', getBounds(subpaths[11]));
console.log('Subpath 143:', getBounds(subpaths[143]));
console.log('Subpath 144:', getBounds(subpaths[144]));
console.log('Subpath 133 (vapour 1):', getBounds(subpaths[133]));
console.log('Subpath 138 (vapour 2):', getBounds(subpaths[138]));

// Let's create an SVG where ONLY [133, 138, 11, 143, 144] are separated out!
const removedIndices = new Set([133, 138, 11, 144]);
const staticD = subpaths.filter((_, i) => !removedIndices.has(i)).join('');

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #FAF5F0; font-family: sans-serif; padding: 20px; }
    .grid { display: grid; grid-template-columns: 1fr; max-width: 900px; margin: 0 auto; gap: 20px; }
    .card { background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    svg { width: 100%; height: auto; }
  </style>
</head>
<body>
  <div class="grid">
    <div class="card">
      <h3>Clean Separation Test</h3>
      <svg viewBox="0 0 1331 689" fill="none">
        <!-- Static background -->
        <path d="${staticD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
        <path d="${lines[53].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
        <path d="${lines[54].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
        
        <!-- Vapour (red to see clearly) -->
        <path d="${subpaths[133]}" fill="blue" />
        <path d="${subpaths[138]}" fill="blue" />
        
        <!-- Top left leaf (green to see clearly) -->
        <path d="${subpaths[11]}" fill="green" />
        
        <!-- Bottle leaf (orange to see clearly) -->
        <path d="${subpaths[144]}" fill="orange" />
      </svg>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync('scripts/test_separation.html', html);
console.log('Wrote scripts/test_separation.html');
