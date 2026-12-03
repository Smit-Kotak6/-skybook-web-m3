const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = process.cwd();
const originalPath = path.join(rootDir, 'docs', 'prototype-original.html');
const currentHtmlPath = path.join(rootDir, 'public', 'skybook.html');

if (!fs.existsSync(originalPath) || !fs.existsSync(currentHtmlPath)) {
  console.error('FAIL: Missing docs/prototype-original.html or public/skybook.html');
  process.exit(1);
}

const origRaw = fs.readFileSync(originalPath, 'utf8');
const currRaw = fs.readFileSync(currentHtmlPath, 'utf8');

function extractMarkup(htmlText) {
  const idx = htmlText.indexOf('<script');
  return (idx === -1 ? htmlText : htmlText.slice(0, idx)).replace(/\r\n/g, '\n');
}

const origMarkup = extractMarkup(origRaw).split('\n');
const currMarkup = extractMarkup(currRaw).split('\n');

const maxLen = Math.max(origMarkup.length, currMarkup.length);
const diffs = [];

for (let i = 0; i < maxLen; i++) {
  const a = origMarkup[i];
  const b = currMarkup[i];
  if (a !== b) {
    const isAllowedE2 =
      typeof b === 'string' &&
      b.includes('https://checkout.razorpay.com/v1/checkout.js') &&
      origMarkup[i] === '</body>';
    if (!isAllowedE2) {
      diffs.push(`Line ${i + 1}:\n  ORIG: ${a ?? '<none>'}\n  CURR: ${b ?? '<none>'}`);
      if (diffs.length >= 10) break;
    }
  }
}

if (diffs.length > 0) {
  console.error('FAIL: HTML markup changed outside allowed edits:\n' + diffs.join('\n'));
  process.exit(1);
}

try {
  execSync('git rev-parse --verify ui-frozen', { stdio: 'ignore' });
  const jsDiff = execSync('git diff ui-frozen -- public/js', { encoding: 'utf8' });
  const addedHtmlLines = jsDiff
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .filter((line) => /(class=|<\s*(div|span|button|input|select|table|tr|td|th|h[1-6]|p|a|label)\b)/i.test(line));

  if (addedHtmlLines.length > 0) {
    console.warn('WARN: Changed lines in public/js contain HTML markup:\n' + addedHtmlLines.slice(0, 10).join('\n'));
  }
} catch (e) {}

console.log('OK: HTML markup is identical to the approved prototype');