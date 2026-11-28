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

// The animated targets:
// 1. Vapour above frying pan: Subpaths 140, 148
// 2. Top-left vine leaves: Subpaths 11, 79, 98
// 3. Leaves of plant in bottle: Subpaths 144, 143

const animatedIndices = new Set([140, 148, 11, 79, 98, 144, 143]);
const staticD = subpaths.filter((_, i) => !animatedIndices.has(i)).join('');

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

      {/* Amma pan curry fills */}
      <path d="${panFill1}" fill="#E49C74" />
      <path d="${panFill2}" fill="#E49C74" />

      {/* 1. Micro-Animation: Vapour above frying pan */}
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

      {/* 2. Micro-Animation: Top-left vine leaves swaying left and right */}
      <g className="amma-top-leaf-group">
        <path
          className="amma-leaf-top-1"
          d="${subpaths[11]}"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#470D06"
        />
        <path
          className="amma-leaf-top-2"
          d="${subpaths[79]}"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#470D06"
        />
        <path
          className="amma-leaf-top-3"
          d="${subpaths[98]}"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#470D06"
        />
      </g>

      {/* 3. Micro-Animation: Leaves of the plant in the bottle moving gently */}
      <g className="amma-bottle-leaf-group">
        <path
          className="amma-leaf-bottle-1"
          d="${subpaths[144]}"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#470D06"
        />
        <path
          className="amma-leaf-bottle-2"
          d="${subpaths[143]}"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#470D06"
        />
      </g>
    </svg>
  );
}
`;

fs.writeFileSync('app/components/amma-illustration.tsx', componentCode);
console.log('Successfully updated app/components/amma-illustration.tsx');
