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

// Top-left vine leaf subpaths:
const vineLeafIndices = [4, 9, 11, 17, 22, 23, 29, 52, 53, 59, 78, 79, 91, 93, 98, 103];
const bottleLeafIndices = [143, 144, 151, 160];
const vapourIndices = [140, 148];

const allAnimated = new Set([...vineLeafIndices, ...bottleLeafIndices, ...vapourIndices]);
const staticD = subpaths.filter((_, i) => !allAnimated.has(i)).join('');

const panFill1 = lines[53].match(/d="([^"]+)"/)[1];
const panFill2 = lines[54].match(/d="([^"]+)"/)[1];

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #FAF5F0; font-family: sans-serif; padding: 20px; }
    .card { background: white; padding: 20px; border-radius: 8px; max-width: 950px; margin: 0 auto; box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
    svg { width: 100%; height: auto; }

    /* 1. Vapour above frying pan: slow smooth rising waft */
    @keyframes vapourFloat1 {
      0%, 100% { transform: translateY(0) scale(1) rotate(0deg); opacity: 0.85; }
      50% { transform: translateY(-9px) scaleY(1.07) scaleX(0.98) rotate(1.5deg); opacity: 1; }
    }
    @keyframes vapourFloat2 {
      0%, 100% { transform: translateY(0) scale(1) rotate(0deg); opacity: 0.75; }
      50% { transform: translateY(-11px) scaleY(1.09) scaleX(1.02) rotate(-1.5deg); opacity: 1; }
    }
    .vapour-1 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: vapourFloat1 3.4s ease-in-out infinite;
    }
    .vapour-2 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: vapourFloat2 3.8s ease-in-out infinite 0.6s;
    }

    /* 2. Top-left vine: gentle slow sway of the hanging leaves cluster */
    @keyframes vineSwayGroup {
      0%, 100% {
        transform: rotate(0deg) skewX(0deg);
      }
      35% {
        transform: rotate(2.2deg) skewX(1deg);
      }
      70% {
        transform: rotate(-2deg) skewX(-0.8deg);
      }
    }
    .vine-group {
      transform-box: fill-box;
      transform-origin: 80% 0%;
      animation: vineSwayGroup 5s ease-in-out infinite;
    }

    /* Subtle secondary flutter on individual leaves */
    @keyframes leafFlutterA {
      0%, 100% { transform: rotate(0deg); }
      50% { transform: rotate(4deg); }
    }
    @keyframes leafFlutterB {
      0%, 100% { transform: rotate(0deg); }
      50% { transform: rotate(-5deg); }
    }
    .flutter-a {
      transform-box: fill-box;
      transform-origin: 90% 50%;
      animation: leafFlutterA 4s ease-in-out infinite;
    }
    .flutter-b {
      transform-box: fill-box;
      transform-origin: 10% 50%;
      animation: leafFlutterB 4.4s ease-in-out infinite 0.5s;
    }

    /* 3. Bottle plant: slow organic swaying of leaves out of bottle neck */
    @keyframes bottlePlantSway {
      0%, 100% {
        transform: rotate(0deg) skewX(0deg);
      }
      35% {
        transform: rotate(3deg) skewX(1.5deg);
      }
      75% {
        transform: rotate(-2.8deg) skewX(-1.2deg);
      }
    }
    .bottle-plant-group {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: bottlePlantSway 4.6s ease-in-out infinite 0.3s;
    }

    /* 4. Curry simmering in frying pan */
    @keyframes currySimmer1 {
      0%, 100% {
        transform: scaleY(1) scaleX(1) translateY(0);
        opacity: 0.95;
      }
      50% {
        transform: scaleY(1.05) scaleX(1.01) translateY(-1.5px);
        opacity: 1;
      }
    }
    @keyframes currySimmer2 {
      0%, 100% {
        transform: scaleY(1) scaleX(1) translateY(0);
        opacity: 0.95;
      }
      50% {
        transform: scaleY(1.06) scaleX(0.99) translateY(-1.2px);
        opacity: 1;
      }
    }
    .curry-1 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: currySimmer1 2.8s ease-in-out infinite;
    }
    .curry-2 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: currySimmer2 3.2s ease-in-out infinite 0.4s;
    }
  </style>
</head>
<body>
  <div class="card">
    <h3>Marked Points Animation Test (Vine, Bottle Plant, Curry, Vapour)</h3>
    <svg viewBox="0 0 1331 689" fill="none">
      <!-- Static kitchen scene -->
      <path d="${staticD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />

      <!-- Curry in frying pan (animating slowly: gentle simmer pulse) -->
      <g>
        <path class="curry-1" d="${panFill1}" fill="#E49C74" />
        <path class="curry-2" d="${panFill2}" fill="#E49C74" />
      </g>

      <!-- Vapour above frying pan -->
      <g>
        <path class="vapour-1" d="${subpaths[140]}" fill="#470D06" />
        <path class="vapour-2" d="${subpaths[148]}" fill="#470D06" />
      </g>

      <!-- Top-left vine hanging leaves (entire cluster sways + subtle leaf flutters) -->
      <g class="vine-group">
        ${vineLeafIndices.map((idx, i) => {
          const cls = i % 2 === 0 ? 'flutter-a' : 'flutter-b';
          return `<path class="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\\n        ')}
      </g>

      <!-- Bottle plant leaves on counter -->
      <g class="bottle-plant-group">
        ${bottleLeafIndices.map((idx, i) => {
          const cls = i % 2 === 0 ? 'flutter-a' : 'flutter-b';
          return `<path class="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\\n        ')}
      </g>
    </svg>
  </div>
</body>
</html>`;

fs.writeFileSync('scripts/test_user_marked_points.html', html);
console.log('Wrote scripts/test_user_marked_points.html');
