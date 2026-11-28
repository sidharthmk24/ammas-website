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

const currentAmma = fs.readFileSync('app/components/amma-illustration.tsx', 'utf8');

// Find which subpaths from the original are in the current animated groups
subpaths.forEach((sp, idx) => {
  const start = sp.slice(0, 30);
  if (currentAmma.includes(start)) {
    // Check if it's in the static path or animated groups
    const staticIdx = currentAmma.indexOf(start);
    const inBottle = currentAmma.indexOf('amma-bottle-leaf-group') !== -1 && staticIdx > currentAmma.indexOf('amma-bottle-leaf-group');
    const inTop = currentAmma.indexOf('amma-top-leaf-group') !== -1 && staticIdx > currentAmma.indexOf('amma-top-leaf-group');
    const inVapour = currentAmma.indexOf('amma-vapour-group') !== -1 && staticIdx > currentAmma.indexOf('amma-vapour-group');
    
    let group = 'STATIC';
    if (inBottle) group = 'BOTTLE';
    else if (inTop) group = 'TOP_LEAF';
    else if (inVapour) group = 'VAPOUR';
    
    if (group !== 'STATIC') {
      console.log(`Subpath ${idx} is in ${group}: ${start}`);
    }
  } else {
    console.log(`Subpath ${idx} is REMOVED from static path: ${start}`);
  }
});
