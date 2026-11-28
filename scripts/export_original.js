const fs = require('fs');
const content = fs.readFileSync('.gitignore', 'utf8');
const lines = content.split('\n');

const svgHeader = lines[51].trim();
const p1 = lines[52].trim();
const p2 = lines[53].trim();
const p3 = lines[54].trim();

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #FFFDF7; margin: 0; padding: 40px; display: flex; justify-content: center; }
    svg { width: 100%; max-width: 900px; height: auto; }
  </style>
</head>
<body>
  ${svgHeader}
    ${p1}
    ${p2}
    ${p3}
  </svg>
</body>
</html>`;

fs.writeFileSync('scripts/original_test.html', html);
console.log('Successfully wrote scripts/original_test.html');
