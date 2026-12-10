// Draws the pictures of the README from the measured numbers.
//
//   node bench/draw.mjs
//
// Reads bench/results.json (written by bench/run.mjs), the largest bench/record-*-digits.json,
// examples/679-digits.json and bench/dlp-240.txt. Writes images/*.svg.
//
// bench/dlp-240.txt is the prime of the 2019 record (Boudot, Gaudry, Guillevic, Heninger, Thomé, Zimmermann,
// https://eprint.iacr.org/2020/697): RSA-240 + 49204.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { powMod } from '../src/numbers.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
mkdirSync(new URL('images/', root), { recursive: true });

// ---------- look ----------
const C = { surface: '#12161d', panel: '#1a202a', grid: '#262d38', text: '#eef1f5', dim: '#9aa4b2', weak: '#338ced', strong: '#e76624' };
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const W = 1040;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, { size = 16, fill = C.text, weight = 400, anchor = 'start', font = SANS, extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const svg = (height, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<rect width="${W}" height="${height}" rx="18" fill="${C.surface}"/>
${body}
</svg>
`;
const save = (name, content) => {
  writeFileSync(new URL(`images/${name}`, root), content);
  console.log(`images/${name}`);
};
const thousands = (n) => n.toLocaleString('en-US');
const humanTime = (s) => {
  if (s < 0.095) return `${(Math.round(s * 1000) / 1000).toString()} s`;
  if (s < 9.5) return `${s.toFixed(1)} s`;
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
};
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// ---------- data ----------
const results = JSON.parse(read('bench/results.json'));
const sizes = [...new Set(results.runs.map((run) => run.digits))].sort((a, b) => a - b);
const medians = sizes.map((digits) => ({ digits, seconds: median(results.runs.filter((run) => run.digits === digits).map((run) => run.solveSeconds)) }));
const largest = medians.at(-1);
const at679 = medians.find((m) => m.digits === 679);
const example = JSON.parse(read('examples/679-digits.json'));

// A rough estimate for a well-chosen prime. The best known attack, the number field sieve, needs about
// exp(1.923 * (ln p)^(1/3) * (ln ln p)^(2/3)) steps. The 2019 record gives the scale: 240 digits, about 3,200 core-years.
const RECORD_CORE_YEARS = 3200;
const UNIVERSE_YEARS = 13.8e9;
const lnOf = (decimal) => Math.log(Number(decimal.slice(0, 15))) + (decimal.length - 15) * Math.LN10;
const sieveExponent = (decimal) => 1.923 * Math.cbrt(lnOf(decimal)) * Math.log(lnOf(decimal)) ** (2 / 3);
const universeLives = (decimal) => (RECORD_CORE_YEARS * Math.exp(sieveExponent(decimal) - sieveExponent(read('bench/dlp-240.txt').trim()))) / UNIVERSE_YEARS;
const millions = (n) => `${Math.round(n / 1e6)} million`;

// ---------- 1. the one-way street ----------
{
  const p = BigInt(example.p);
  const start = performance.now();
  for (let i = 0; i < 20; i += 1) powMod(BigInt(example.g), BigInt(example.x), p);
  const forward = (performance.now() - start) / 20 / 1000;
  const H = 330;
  const box = (x, label, sub) =>
    `<rect x="${x}" y="118" width="250" height="96" rx="12" fill="${C.panel}"/>` +
    text(x + 125, 160, label, { size: 26, weight: 700, anchor: 'middle', font: MONO }) +
    text(x + 125, 190, sub, { size: 15, fill: C.dim, anchor: 'middle' });
  const body =
    text(40, 52, 'A one-way street', { size: 26, weight: 700 }) +
    text(40, 80, 'Public-key cryptography rests on a calculation that is quick to do and, as far as anyone knows, far too slow to undo.', { size: 16, fill: C.dim }) +
    box(60, 'x', 'your secret number') +
    box(730, 'h', 'the number everyone sees') +
    text(520, 176, 'h = gˣ mod p', { size: 26, weight: 700, anchor: 'middle', font: MONO }) +
    text(520, 204, 'g and the prime p are public too', { size: 15, fill: C.dim, anchor: 'middle' }) +
    // forward arrow
    `<path d="M322 136 H708" stroke="${C.weak}" stroke-width="2" fill="none"/><path d="M702 129 L716 136 L702 143 Z" fill="${C.weak}"/>` +
    text(520, 124, `forward: ${humanTime(forward)} for a 679-digit prime`, { size: 15, anchor: 'middle' }) +
    // back arrow
    `<path d="M716 232 C640 268 400 268 326 232" stroke="${C.strong}" stroke-width="2" fill="none"/><path d="M334 243 L320 229 L339 229 Z" fill="${C.strong}"/>` +
    text(520, 288, 'back: finding x from h is the discrete logarithm problem', { size: 15, anchor: 'middle' }) +
    text(520, 310, 'with a well-chosen prime of this size, nobody has ever done it', { size: 15, fill: C.dim, anchor: 'middle' });
  save('one-way.svg', svg(H, 'Computing h from x is quick. Finding x from h is the discrete logarithm problem.', body));
}

// ---------- 2. two primes of the same length ----------
{
  const factors = Object.entries(example.factorsOfPMinusOne).map(([q, e]) => ({ q: Number(q), digits: Math.log10(Number(q)) * e }));
  const total = factors.reduce((sum, f) => sum + f.digits, 0);
  const x0 = 40;
  const barWidth = W - 80;
  const gap = 2;
  let x = x0;
  let tiles = '';
  for (const f of factors) {
    const width = Math.max(1.5, (f.digits / total) * barWidth - gap);
    tiles += `<rect x="${x.toFixed(2)}" y="298" width="${width.toFixed(2)}" height="46" rx="1.5" fill="${C.weak}"/>`;
    x += (f.digits / total) * barWidth;
  }
  const largestFactor = Math.max(...factors.map((f) => f.q));
  const H = 420;
  const body =
    text(40, 52, 'Two primes of the same length. Only one is safe.', { size: 26, weight: 700 }) +
    text(40, 80, 'What protects the key is the largest prime inside p − 1. Each block below is one prime factor of p − 1.', { size: 16, fill: C.dim }) +
    text(40, 128, 'A well-chosen prime, 679 digits', { size: 18, weight: 700 }) +
    `<rect x="${x0}" y="142" width="3" height="46" rx="1.5" fill="${C.strong}"/>` +
    `<rect x="${x0 + 5}" y="142" width="${barWidth - 5}" height="46" rx="3" fill="${C.strong}"/>` +
    text(40, 212, 'p − 1 = 2 × one prime of 678 digits. One problem, far too big. The attack has nothing to split.', { size: 15, fill: C.dim }) +
    text(40, 234, `The best known attack would need about ${millions(universeLives(example.p))} lives of the universe on one core.`, { size: 15, fill: C.dim }) +
    text(40, 284, 'A badly chosen prime, 679 digits', { size: 18, weight: 700 }) +
    tiles +
    text(40, 368, `p − 1 = ${factors.length} small primes multiplied, none above ${thousands(largestFactor)}. The attack solves ${factors.length} small problems, one for each block,`, { size: 15, fill: C.dim }) +
    text(40, 390, `and joins the answers. Time on one core of a laptop: ${humanTime(at679.seconds)}.`, { size: 15, fill: C.dim });
  save('two-primes.svg', svg(H, `A well-chosen 679-digit prime has one huge prime factor in p - 1. A badly chosen one has ${factors.length} small factors and is broken in ${humanTime(at679.seconds)}.`, body));
}

// ---------- 3. the chart ----------
{
  const H = 600;
  const plot = { left: 96, right: W - 60, top: 120, bottom: H - 76 };
  const xMin = Math.log10(80);
  const xMax = Math.log10(largest.digits * 1.35);
  const yMin = Math.log10(0.004);
  const yMax = Math.log10(4 * 3600);
  const X = (digits) => plot.left + ((Math.log10(digits) - xMin) / (xMax - xMin)) * (plot.right - plot.left);
  const Y = (seconds) => plot.bottom - ((Math.log10(seconds) - yMin) / (yMax - yMin)) * (plot.bottom - plot.top);

  let body =
    text(40, 52, 'Time to break a badly chosen prime', { size: 26, weight: 700 }) +
    text(40, 80, `Measured on one core of an ${results.machine}. Each dot is a new prime; the line joins the middle result of every size.`, { size: 16, fill: C.dim });

  for (const [seconds, label] of [[0.01, '0.01 s'], [0.1, '0.1 s'], [1, '1 s'], [10, '10 s'], [60, '1 min'], [600, '10 min'], [3600, '1 hour']]) {
    body += `<line x1="${plot.left}" x2="${plot.right}" y1="${Y(seconds)}" y2="${Y(seconds)}" stroke="${C.grid}" stroke-width="1"/>`;
    body += text(plot.left - 12, Y(seconds) + 5, label, { size: 14, fill: C.dim, anchor: 'end' });
  }
  for (const digits of [100, 200, 500, 1000, 2000, 5000, 10000, 20000].filter((d) => d <= largest.digits * 1.2)) {
    body += `<line x1="${X(digits)}" x2="${X(digits)}" y1="${plot.bottom}" y2="${plot.bottom + 6}" stroke="${C.dim}" stroke-width="1"/>`;
    body += text(X(digits), plot.bottom + 26, thousands(digits), { size: 14, fill: C.dim, anchor: 'middle' });
  }
  body += `<line x1="${plot.left}" x2="${plot.right}" y1="${plot.bottom}" y2="${plot.bottom}" stroke="${C.dim}" stroke-width="1"/>`;
  body += text((plot.left + plot.right) / 2, plot.bottom + 54, 'size of the prime, in decimal digits', { size: 15, fill: C.dim, anchor: 'middle' });

  // 2048-bit marker
  body += `<line x1="${X(617)}" x2="${X(617)}" y1="${plot.top}" y2="${plot.bottom}" stroke="${C.dim}" stroke-width="1"/>`;
  body += text(X(617) - 10, plot.top + 14, '2048-bit keys, common today', { size: 14, anchor: 'end' });
  body += text(X(617) - 10, plot.top + 33, '(617 digits)', { size: 14, fill: C.dim, anchor: 'end' });

  // the thesis point of 2011, joined to today's result for the same size
  body += `<line x1="${X(679)}" x2="${X(679)}" y1="${Y(3600) + 7}" y2="${Y(at679.seconds) - 7}" stroke="${C.weak}" stroke-width="1" opacity="0.6"/>`;
  body += `<circle cx="${X(679)}" cy="${Y(3600)}" r="6" fill="${C.surface}" stroke="${C.weak}" stroke-width="2"/>`;
  body += text(X(679) + 14, Y(3600) - 12, '2011, the thesis: 679 digits in about an hour,', { size: 14 });
  body += text(X(679) + 14, Y(3600) + 7, 'in a browser on a 2006 PC', { size: 14, fill: C.dim });
  body += text(X(679) + 14, Y(at679.seconds) + 22, `the same size today: ${humanTime(at679.seconds)}`, { size: 14 });

  // dots, line, median markers
  for (const run of results.runs) body += `<circle cx="${X(run.digits).toFixed(1)}" cy="${Y(run.solveSeconds).toFixed(1)}" r="3" fill="${C.weak}" opacity="0.45"/>`;
  body += `<polyline points="${medians.map((m) => `${X(m.digits).toFixed(1)},${Y(m.seconds).toFixed(1)}`).join(' ')}" fill="none" stroke="${C.weak}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const m of [at679, largest]) body += `<circle cx="${X(m.digits)}" cy="${Y(m.seconds)}" r="6" fill="${C.weak}" stroke="${C.surface}" stroke-width="2"/>`;
  body += text(X(largest.digits) - 14, Y(largest.seconds) - 12, `${thousands(largest.digits)} digits: ${humanTime(largest.seconds)}`, { size: 16, weight: 700, anchor: 'end' });

  save('time-by-size.svg', svg(H, `Time to break a badly chosen prime, from ${humanTime(medians[0].seconds)} at ${medians[0].digits} digits to ${humanTime(largest.seconds)} at ${thousands(largest.digits)} digits.`, body));
}

// ---------- 4. the record against a good prime, to scale ----------
{
  const recordFile = readdirSync(new URL('bench/', root))
    .filter((name) => /^record-\d+-digits\.json$/.test(name))
    .sort((a, b) => Number(b.match(/\d+/)[0]) - Number(a.match(/\d+/)[0]))[0];
  if (recordFile) {
    const mine = JSON.parse(read(`bench/${recordFile}`)).p;
    const mineSeconds = medians.find((m) => m.digits === mine.length).seconds;
    const theirs = read('bench/dlp-240.txt').trim();
    const columns = 320;
    const pitch = 3; // px per digit
    const line = 5.6; // px per row
    const x0 = (W - columns * pitch) / 2;
    const rows = Math.ceil(mine.length / columns);
    const digitsLine = (y, digits, fill) =>
      `<text x="${x0}" y="${y.toFixed(1)}" font-family="${MONO}" font-size="5" fill="${fill}" textLength="${digits.length * pitch}" lengthAdjust="spacingAndGlyphs">${digits}</text>`;

    const top = 178;
    const fieldTop = top + 116;
    const lives = Math.log10(universeLives(mine));
    if (lives < 81) throw new Error('the caption about atoms no longer holds');
    let body =
      text(40, 52, 'Length is not strength', { size: 26, weight: 700 }) +
      text(40, 80, 'Both numbers are drawn to the same scale, digit by digit. Zoom in to read them.', { size: 16, fill: C.dim }) +
      `<rect x="${x0 - 14}" y="${top - 60}" width="4" height="74" rx="2" fill="${C.strong}"/>` +
      text(x0, top - 40, 'The largest well-chosen prime ever broken: 240 digits', { size: 18, weight: 700 }) +
      text(x0, top - 16, 'About 3,200 core-years of computing on research clusters, 2019. It is still the world record.', { size: 15, fill: C.dim }) +
      digitsLine(top + 4, theirs, C.strong) +
      `<rect x="${x0 - 14}" y="${fieldTop - 84}" width="4" height="${84 + rows * line + 6}" rx="2" fill="${C.weak}"/>` +
      text(x0, fieldTop - 64, `A badly chosen prime: ${thousands(mine.length)} digits, ${Math.round(mine.length / 240)} times longer`, { size: 18, weight: 700 }) +
      text(x0, fieldTop - 40, `Broken in ${humanTime(mineSeconds)} on one core of a laptop, with the attack shown in the thesis.`, { size: 15, fill: C.dim }) +
      text(x0, fieldTop - 16, 'A well-chosen prime of this length would take more lives of the universe than the universe has atoms.', { size: 15, fill: C.dim });
    console.log(`estimate for a well-chosen prime: 679 digits ${universeLives(example.p).toExponential(2)} lives of the universe, ${mine.length} digits 10^${lives.toFixed(1)}`);
    for (let row = 0; row < rows; row += 1) body += digitsLine(fieldTop + 4 + row * line, mine.slice(row * columns, (row + 1) * columns), C.weak);
    const H = Math.ceil(fieldTop + rows * line + 40);
    save('length-is-not-strength.svg', svg(H, `The record against a well-chosen prime is 240 digits and took about 3,200 core-years. A badly chosen prime of ${thousands(mine.length)} digits was broken in ${humanTime(mineSeconds)} on a laptop.`, body));
  } else {
    console.log('no bench/record-*-digits.json yet: the fourth picture is skipped');
  }
}
