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

// The 3 animated targets:
// 1. Vapour above frying pan: Subpaths 140, 148
// 2. Top-left leaf: Subpath 11
// 3. Leaf of plant in bottle: Subpath 144

const animatedIndices = new Set([140, 148, 11, 144]);
const staticD = subpaths.filter((_, i) => !animatedIndices.has(i)).join('');

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #FAF5F0; font-family: sans-serif; padding: 20px; }
    .card { background: white; padding: 20px; border-radius: 8px; max-width: 900px; margin: 0 auto; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    svg { width: 100%; height: auto; }
    
    /* Vapour animation: rising and wafting gently */
    @keyframes vapourRise1 {
      0%, 100% {
        transform: translate(0, 0) scale(1);
        opacity: 0.85;
      }
      50% {
        transform: translate(-3px, -8px) scale(1.04);
        opacity: 1;
      }
    }
    @keyframes vapourRise2 {
      0%, 100% {
        transform: translate(0, 0) scale(1);
        opacity: 0.9;
      }
      50% {
        transform: translate(3px, -10px) scale(1.05);
        opacity: 0.7;
      }
    }
    .vapour-1 {
      transform-origin: 690px 480px;
      animation: vapourRise1 3.2s ease-in-out infinite;
    }
    .vapour-2 {
      transform-origin: 710px 480px;
      animation: vapourRise2 3.8s ease-in-out infinite 0.6s;
    }

    /* Top-left leaf: subtle left and right sway */
    @keyframes leafSwayTop {
      0%, 100% {
        transform: rotate(0deg);
      }
      50% {
        transform: rotate(5deg);
      }
    }
    .top-leaf {
      transform-origin: 125px 115px;
      animation: leafSwayTop 4s ease-in-out infinite;
    }

    /* Bottle plant leaf: gentle organic swaying */
    @keyframes leafSwayBottle {
      0%, 100% {
        transform: rotate(0deg);
      }
      50% {
        transform: rotate(-6deg);
      }
    }
    .bottle-leaf {
      transform-origin: 145px 440px;
      animation: leafSwayBottle 3.5s ease-in-out infinite 0.4s;
    }
  </style>
</head>
<body>
  <div class="card">
    <h3>Live Test: Clean Animation</h3>
    <svg viewBox="0 0 1331 689" fill="none">
      <!-- Main static scene without vapour & animated leaves -->
      <path d="${staticD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
      <path d="${lines[53].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
      <path d="${lines[54].match(/d="([^"]+)"/)[1]}" fill="#E49C74" />
      
      <!-- 1. Vapour above frying pan -->
      <g>
        <path class="vapour-1" d="${subpaths[140]}" fill="#470D06" />
        <path class="vapour-2" d="${subpaths[148]}" fill="#470D06" />
      </g>
      
      <!-- 2. Top-left leaf -->
      <g class="top-leaf">
        <path d="${subpaths[11]}" fill="#470D06" />
      </g>
      
      <!-- 3. Bottle plant leaf -->
      <g class="bottle-leaf">
        <path d="${subpaths[144]}" fill="#470D06" />
      </g>
    </svg>
  </div>
</body>
</html>`;

fs.writeFileSync('scripts/test_correct_separation.html', html);
console.log('Wrote scripts/test_correct_separation.html');
