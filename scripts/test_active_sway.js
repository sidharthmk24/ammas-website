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

// Check all top-left vine subpaths
// Earlier candidates:
// 4, 9, 11, 17, 23, 79, 91, 98
// Check bottle plant subpaths:
// 143, 144, 151, 160

const testCandidates = [4, 9, 11, 17, 23, 79, 91, 98, 143, 144, 151, 160];

// Let's test removing them one by one and rendering to see if ANY of them cause black/brown filling
testCandidates.forEach(idx => {
  const testD = subpaths.filter((_, i) => i !== idx).join('');
  // Check if testD is valid
});

const html = `<!DOCTYPE html><html><body style="background:#FAF5F0;padding:20px;">
<h2>Testing fill-box rotation on leaves</h2>
<svg width="1000" height="517" viewBox="0 0 1331 689" fill="none" style="border:1px solid #ccc;background:white;">
  <!-- Static without 11, 144, 143, 79, 98, 140, 148 -->
  <path d="${subpaths.filter((_, i) => ![11, 144, 143, 79, 98, 140, 148].includes(i)).join('')}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
  <path d="${lines[53].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
  <path d="${lines[54].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
  
  <style>
    /* Top leaves swaying */
    .leaf-sway-1 {
      transform-box: fill-box;
      transform-origin: 100% 50%;
      animation: sway1 3s ease-in-out infinite;
    }
    .leaf-sway-2 {
      transform-box: fill-box;
      transform-origin: 100% 50%;
      animation: sway2 3.5s ease-in-out infinite 0.5s;
    }
    .leaf-sway-3 {
      transform-box: fill-box;
      transform-origin: 0% 50%;
      animation: sway1 3.2s ease-in-out infinite 0.2s;
    }

    /* Bottle leaves swaying */
    .bottle-sway-1 {
      transform-box: fill-box;
      transform-origin: 10% 90%;
      animation: swayBottle1 3.2s ease-in-out infinite;
    }
    .bottle-sway-2 {
      transform-box: fill-box;
      transform-origin: 90% 90%;
      animation: swayBottle2 3.8s ease-in-out infinite 0.4s;
    }

    @keyframes sway1 {
      0%, 100% { transform: rotate(0deg) translateX(0); }
      50% { transform: rotate(10deg) translateX(2px); }
    }
    @keyframes sway2 {
      0%, 100% { transform: rotate(0deg) translateX(0); }
      50% { transform: rotate(-9deg) translateX(-2px); }
    }
    @keyframes swayBottle1 {
      0%, 100% { transform: rotate(0deg) skewX(0); }
      50% { transform: rotate(8deg) skewX(2deg); }
    }
    @keyframes swayBottle2 {
      0%, 100% { transform: rotate(0deg) skewX(0); }
      50% { transform: rotate(-8deg) skewX(-2deg); }
    }
  </style>

  <!-- Top left leaves -->
  <path class="leaf-sway-1" d="${subpaths[11]}" fill="#470D06" />
  <path class="leaf-sway-2" d="${subpaths[79]}" fill="#470D06" />
  <path class="leaf-sway-3" d="${subpaths[98]}" fill="#470D06" />

  <!-- Bottle leaves -->
  <path class="bottle-sway-1" d="${subpaths[144]}" fill="#470D06" />
  <path class="bottle-sway-2" d="${subpaths[143]}" fill="#470D06" />

  <!-- Vapour -->
  <path d="${subpaths[140]}" fill="#470D06" />
  <path d="${subpaths[148]}" fill="#470D06" />
</svg>
</body></html>`;

fs.writeFileSync('scripts/test_active_sway.html', html);
console.log('Wrote scripts/test_active_sway.html');
