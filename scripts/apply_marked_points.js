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

const componentCode = `export function AmmaIllustration() {
  return (
    <svg
      className="amma-svg"
      width="1331"
      height="689"
      viewBox="0 0 1331 689"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Main static kitchen scene line-art */}
      <path
        d="${staticD}"
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#470D06"
      />

      {/* 1. Micro-Animation: Curry simmering slowly in frying pan */}
      <g className="amma-curry-group">
        <path className="amma-curry-simmer-1" d="${panFill1}" fill="#E49C74" />
        <path className="amma-curry-simmer-2" d="${panFill2}" fill="#E49C74" />
      </g>

      {/* 2. Micro-Animation: Vapour above frying pan */}
      <g className="amma-vapour-group">
        <path
          className="amma-vapour-1"
          d="${subpaths[140]}"
          fill="#470D06"
        />
        <path
          className="amma-vapour-2"
          d="${subpaths[148]}"
          fill="#470D06"
        />
      </g>

      {/* 3. Micro-Animation: Top-left vine cluster swaying slowly */}
      <g className="amma-vine-group">
        ${vineLeafIndices.map((idx, i) => {
          const cls = i % 2 === 0 ? 'amma-leaf-flutter-a' : 'amma-leaf-flutter-b';
          return `<path className="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\n        ')}
      </g>

      {/* 4. Micro-Animation: Bottle plant leaves swaying slowly */}
      <g className="amma-bottle-plant-group">
        ${bottleLeafIndices.map((idx, i) => {
          const cls = i % 2 === 0 ? 'amma-leaf-flutter-a' : 'amma-leaf-flutter-b';
          return `<path className="${cls}" d="${subpaths[idx]}" fillRule="evenodd" clipRule="evenodd" fill="#470D06" />`;
        }).join('\n        ')}
      </g>
    </svg>
  );
}
`;

fs.writeFileSync('app/components/amma-illustration.tsx', componentCode);
console.log('Successfully wrote app/components/amma-illustration.tsx with all marked points');
