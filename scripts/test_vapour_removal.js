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

// If we remove ONLY 133 and 138 (vapour)
const withoutVapour = subpaths.filter((_, idx) => idx !== 133 && idx !== 138).join('');

const svgWithoutVapour = `<!DOCTYPE html><html><body style="background:#f5ebe1;margin:0;padding:20px;">
<svg width="1331" height="689" viewBox="0 0 1331 689" fill="none">
  <path d="${withoutVapour}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />
</svg>
</body></html>`;

fs.writeFileSync('scripts/test_no_vapour.html', svgWithoutVapour);
console.log('Wrote scripts/test_no_vapour.html');
