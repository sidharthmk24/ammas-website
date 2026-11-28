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

// Let's create an HTML that tests different combinations
// Test 1: Full original (Intact)
// Test 2: Only 133, 138 removed (vapour)
// Test 3: 133, 138 removed, and bottle leaf 144 removed
// Test 4: Current broken amma-illustration

const originalD = d;
const noVapourD = subpaths.filter((_, i) => i !== 133 && i !== 138).join('');

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #FAF5F0; font-family: sans-serif; padding: 20px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .card { background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    svg { width: 100%; height: auto; }
  </style>
</head>
<body>
  <div class="grid">
    <div class="card">
      <h3>1. Original Intact</h3>
      <svg viewBox="0 0 1331 689" fill="none">
        <path d="${originalD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
      </svg>
    </div>
    <div class="card">
      <h3>2. Without Vapour (133, 138)</h3>
      <svg viewBox="0 0 1331 689" fill="none">
        <path d="${noVapourD}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
      </svg>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync('scripts/compare_vapour.html', html);
console.log('Wrote scripts/compare_vapour.html');
