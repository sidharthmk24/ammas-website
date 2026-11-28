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

    /* 1. Vapour above frying pan: rising and wafting */
    @keyframes vapourWaft1 {
      0%, 100% {
        transform: translateY(0) scale(1) rotate(0deg);
        opacity: 0.85;
      }
      50% {
        transform: translateY(-12px) scaleY(1.09) scaleX(0.97) rotate(2deg);
        opacity: 1;
      }
    }
    @keyframes vapourWaft2 {
      0%, 100% {
        transform: translateY(0) scale(1) rotate(0deg);
        opacity: 0.75;
      }
      50% {
        transform: translateY(-15px) scaleY(1.12) scaleX(1.03) rotate(-2deg);
        opacity: 1;
      }
    }
    .vapour-1 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: vapourWaft1 3.2s ease-in-out infinite;
    }
    .vapour-2 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: vapourWaft2 3.6s ease-in-out infinite 0.5s;
    }

    /* 2. Curry in frying pan: noticeable gentle bubbling/simmering pulse */
    @keyframes curryBubble1 {
      0%, 100% {
        transform: scaleY(1) scaleX(1) translateY(0);
        opacity: 0.92;
      }
      50% {
        transform: scaleY(1.12) scaleX(1.02) translateY(-3.5px);
        opacity: 1;
      }
    }
    @keyframes curryBubble2 {
      0%, 100% {
        transform: scaleY(1) scaleX(1) translateY(0);
        opacity: 0.92;
      }
      50% {
        transform: scaleY(1.15) scaleX(0.98) translateY(-4px);
        opacity: 1;
      }
    }
    .curry-1 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: curryBubble1 2.4s ease-in-out infinite;
    }
    .curry-2 {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: curryBubble2 2.8s ease-in-out infinite 0.4s;
    }

    /* 3. Top-left vine leaves: visible, beautiful, organic swaying & floating */
    @keyframes vineLeafSway1 {
      0%, 100% {
        transform: translateX(0) translateY(0) rotate(0deg);
      }
      33% {
        transform: translateX(4px) translateY(-1px) rotate(8deg);
      }
      66% {
        transform: translateX(-4px) translateY(2px) rotate(-7deg);
      }
    }
    @keyframes vineLeafSway2 {
      0%, 100% {
        transform: translateX(0) translateY(0) rotate(0deg);
      }
      33% {
        transform: translateX(-5px) translateY(1.5px) rotate(-9deg);
      }
      66% {
        transform: translateX(3px) translateY(-1px) rotate(7deg);
      }
    }
    @keyframes vineLeafSway3 {
      0%, 100% {
        transform: translateX(0) translateY(0) rotate(0deg);
      }
      50% {
        transform: translateX(5px) translateY(-2px) rotate(10deg);
      }
    }

    .vine-leaf-1 {
      transform-box: fill-box;
      transform-origin: 85% 30%;
      animation: vineLeafSway1 3.5s ease-in-out infinite;
    }
    .vine-leaf-2 {
      transform-box: fill-box;
      transform-origin: 15% 40%;
      animation: vineLeafSway2 4s ease-in-out infinite 0.3s;
    }
    .vine-leaf-3 {
      transform-box: fill-box;
      transform-origin: 50% 10%;
      animation: vineLeafSway3 3.8s ease-in-out infinite 0.7s;
    }

    /* 4. Bottle plant leaves on the counter: visible organic floating sway */
    @keyframes bottleLeafSway1 {
      0%, 100% {
        transform: translateX(0) translateY(0) rotate(0deg);
      }
      50% {
        transform: translateX(5px) translateY(-3px) rotate(11deg);
      }
    }
    @keyframes bottleLeafSway2 {
      0%, 100% {
        transform: translateX(0) translateY(0) rotate(0deg);
      }
      50% {
        transform: translateX(-5px) translateY(-2px) rotate(-10deg);
      }
    }
    .bottle-leaf-1 {
      transform-box: fill-box;
      transform-origin: 15% 90%;
      animation: bottleLeafSway1 3.2s ease-in-out infinite;
    }
    .bottle-leaf-2 {
      transform-box: fill-box;
      transform-origin: 85% 90%;
      animation: bottleLeafSway2 3.6s ease-in-out infinite 0.4s;
    }
  </style>
</head>
<body>
  <div class="card">
    <h3>Active Floating Test</h3>
    <svg viewBox="0 0 1331 689" fill="none">
      <!-- Main static scene -->
      <path d="${staticD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />

      <!-- Curry in frying pan (active simmering pulse) -->
      <path class="curry-1" d="${panFill1}" fill="#E49C74" />
      <path class="curry-2" d="${panFill2}" fill="#E49C74" />

      <!-- Vapour above frying pan -->
      <path class="vapour-1" d="${subpaths[140]}" fill="#470D06" />
      <path class="vapour-2" d="${subpaths[148]}" fill="#470D06" />

      <!-- Top-left vine leaves: all leaves animate visibly with rotation & translation -->
      <g>
        ${vineLeafIndices.map((idx, i) => {
          const cls = (i % 3 === 0) ? 'vine-leaf-1' : (i % 3 === 1) ? 'vine-leaf-2' : 'vine-leaf-3';
          return `<path class="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\\n        ')}
      </g>

      <!-- Bottle plant leaves on counter -->
      <g>
        ${bottleLeafIndices.map((idx, i) => {
          const cls = (i % 2 === 0) ? 'bottle-leaf-1' : 'bottle-leaf-2';
          return `<path class="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\\n        ')}
      </g>
    </svg>
  </div>
</body>
</html>`;

fs.writeFileSync('scripts/test_visible_floating.html', html);
console.log('Wrote scripts/test_visible_floating.html');
