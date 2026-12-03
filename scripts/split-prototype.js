const fs = require('fs');
const path = require('path');

const inputArg = process.argv[2];
if (!inputArg) {
  console.error('Usage: node scripts/split-prototype.js <path-to-prototype.html>');
  process.exit(1);
}

const sourcePath = path.resolve(inputArg);
if (!fs.existsSync(sourcePath)) {
  console.error('Prototype file not found:', sourcePath);
  process.exit(1);
}

const raw = fs.readFileSync(sourcePath, 'utf8');
const scriptCloseIdx = raw.lastIndexOf('</script>');
const scriptOpenIdx = scriptCloseIdx === -1 ? -1 : raw.lastIndexOf('<script', scriptCloseIdx);
const scriptOpenEndIdx = scriptOpenIdx === -1 ? -1 : raw.indexOf('>', scriptOpenIdx);

if (scriptOpenIdx === -1 || scriptOpenEndIdx === -1 || scriptCloseIdx === -1) {
  console.error('Could not locate inline <script> block in prototype.');
  process.exit(1);
}

const scriptStartIdx = scriptOpenEndIdx + 1;
const beforeScript = raw.slice(0, scriptOpenIdx);
const inlineJs = raw.slice(scriptStartIdx, scriptCloseIdx);
const afterScript = raw.slice(scriptCloseIdx + '</script>'.length);

const sections = [
  { file: '01-data.js', start: '// 1.', end: '// 2.' },
  { file: '02-airports.js', start: '// 2.', end: '// 3.' },
  { file: '03-nav-role.js', start: '// 3.', end: '// 4.' },
  { file: '04-search.js', start: '// 4.', end: '// 5.' },
  { file: '05-booking.js', start: '// 5.', end: '// 6.' },
  { file: '06-calendar.js', start: '// 6.', end: '// 7.' },
  { file: '07-trips.js', start: '// 7.', end: '// 8.' },
  { file: '08-admin.js', start: '// 8.', end: '// 9.' },
  { file: '09-toast.js', start: '// 9.', end: null }
];

const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'public');
const jsDir = path.join(publicDir, 'js');
const docsDir = path.join(rootDir, 'docs');

fs.mkdirSync(jsDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });

for (const sec of sections) {
  const sIdx = inlineJs.indexOf(sec.start);
  if (sIdx === -1) {
    console.error('Missing start marker in inline JS:', sec.start);
    process.exit(1);
  }
  const eIdx = sec.end ? inlineJs.indexOf(sec.end, sIdx) : inlineJs.length;
  if (eIdx === -1) {
    console.error('Missing end marker in inline JS:', sec.end);
    process.exit(1);
  }
  const chunk = inlineJs.slice(sIdx, eIdx).trim();
  fs.writeFileSync(path.join(jsDir, sec.file), chunk + '\n', 'utf8');
}

const apiHelper = 'async function api(path, opts = {}) {\n  const res = await fetch(path, {\n    method: opts.method || \'GET\',\n    credentials: \'same-origin\',\n    headers: { \'Content-Type\': \'application/json\' },\n    body: opts.body ? JSON.stringify(opts.body) : undefined\n  });\n  let data = null;\n  try {\n    data = await res.json();\n  } catch (e) {}\n  if (!res.ok) {\n    const err = new Error((data && data.error) || res.statusText);\n    err.status = res.status;\n    err.data = data;\n    throw err;\n  }\n  return data;\n}\n';

const initStub = 'window.addEventListener(\'load\', async () => {\n  // Wired in Phase 2+\n});\n';

fs.writeFileSync(path.join(jsDir, '00-api.js'), apiHelper, 'utf8');
fs.writeFileSync(path.join(jsDir, '10-init.js'), initStub, 'utf8');

const scriptTags = [
  '<script src="/js/00-api.js"></script>',
  '<script src="/js/01-data.js"></script>',
  '<script src="/js/02-airports.js"></script>',
  '<script src="/js/03-nav-role.js"></script>',
  '<script src="/js/04-search.js"></script>',
  '<script src="/js/05-booking.js"></script>',
  '<script src="/js/06-calendar.js"></script>',
  '<script src="/js/07-trips.js"></script>',
  '<script src="/js/08-admin.js"></script>',
  '<script src="/js/09-toast.js"></script>',
  '<script src="/js/10-init.js"></script>'
].join('\n  ');

const frozenHtml = beforeScript + scriptTags + afterScript;

fs.writeFileSync(path.join(docsDir, 'prototype-original.html'), raw, 'utf8');
fs.writeFileSync(path.join(publicDir, 'skybook.html'), frozenHtml, 'utf8');

console.log('Done. Wrote public/skybook.html, docs/prototype-original.html and 11 files in public/js/');