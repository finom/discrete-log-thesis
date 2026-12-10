// Measures how long the attack takes for primes of different sizes and writes bench/results.json.
//
//   node bench/run.mjs                 the full plan below (hours)
//   node bench/run.mjs 100:3 1000:2    chosen sizes, as digits:runs
//
// For every run: build a new weak prime, find a generator, pick a random secret x, publish h = g^x,
// then time the attack that recovers x from g, h and p. The attack runs on one core.

import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { powMod, randomBetween } from '../src/numbers.mjs';
import { generateSmoothPrimeParallel } from '../src/parallel.mjs';
import { findGenerator, pohligHellman } from '../src/pohlig-hellman.mjs';

const fullPlan = '100:5 200:5 300:5 500:5 679:5 1000:5 1500:3 2000:3 3000:3 5000:3 7500:2 10000:2 15000:1 20000:1 25000:1';
const plan = (process.argv.length > 2 ? process.argv.slice(2) : fullPlan.split(' ')).map((item) => item.split(':').map(Number));
// A size is skipped when the run has already taken this many hours (it only applies to the full plan).
const skipAfterHours = { 20000: 6, 25000: 4.5 };

const out = new URL(process.argv.length > 2 ? 'results-trial.json' : 'results.json', import.meta.url);
const started = performance.now();
const hours = () => (performance.now() - started) / 3_600_000;
const seconds = (from) => Math.round(performance.now() - from) / 1000;
const report = { machine: cpus()[0].model, node: process.version, date: new Date().toISOString().slice(0, 10), runs: [] };

for (const [digits, runs] of plan) {
  if (process.argv.length === 2 && hours() > (skipAfterHours[digits] ?? Infinity)) {
    console.log(`${digits} digits skipped: ${hours().toFixed(1)} h used`);
    continue;
  }
  for (let run = 0; run < runs; run += 1) {
    let t = performance.now();
    const { p, factors, tested } = await generateSmoothPrimeParallel({ digits, workers: 12 });
    const primeSeconds = seconds(t);

    t = performance.now();
    const g = findGenerator(p, factors); // this also proves that p is prime
    const generatorSeconds = seconds(t);

    const x = randomBetween(2n, p - 2n);
    const h = powMod(g, x, p);

    t = performance.now();
    const found = pohligHellman(g, h, p, factors);
    const solveSeconds = seconds(t);
    if (found !== x || p.toString().length !== digits) throw new Error(`wrong answer at ${digits} digits`);

    const largestFactor = Number([...factors.keys()].reduce((a, b) => (a > b ? a : b)));
    report.runs.push({
      digits,
      bits: p.toString(2).length,
      primeFactors: factors.size,
      largestFactor,
      candidatesTested: tested,
      primeSeconds,
      generatorSeconds,
      solveSeconds,
    });
    writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
    console.log(`${digits} digits, run ${run + 1}/${runs}: prime ${primeSeconds} s (${tested} candidates), generator ${generatorSeconds} s, attack ${solveSeconds} s, at ${hours().toFixed(2)} h`);

    if (digits >= 10000) {
      // Keep the largest cases so that anyone can check g^x = h without the search.
      const record = { p: p.toString(), factorsOfPMinusOne: Object.fromEntries([...factors].map(([q, e]) => [q.toString(), e])), g: g.toString(), h: h.toString(), x: x.toString() };
      writeFileSync(new URL(`record-${digits}-digits.json`, import.meta.url), JSON.stringify(record) + '\n');
    }
  }
}
console.log(`done in ${hours().toFixed(2)} h`);
