// Checks a recorded case from the measurements: bench/record-<digits>-digits.json.
//
//   node bench/check-record.mjs                  the largest record, quick check (about a minute at 20,000 digits)
//   node bench/check-record.mjs --full           also proves that p is prime and solves the problem again (hours)
//   node bench/check-record.mjs 10000 --full     another record, by its size in digits

import { readFileSync, readdirSync } from 'node:fs';
import { isProbablePrime, powMod } from '../src/numbers.mjs';
import { findGenerator, pohligHellman } from '../src/pohlig-hellman.mjs';

const args = process.argv.slice(2);
const full = args.includes('--full');
const dir = new URL('./', import.meta.url);
const recorded = readdirSync(dir).map((name) => Number(/^record-(\d+)-digits\.json$/.exec(name)?.[1])).filter(Boolean).sort((a, b) => a - b);
const digits = Number(args.find((arg) => /^\d+$/.test(arg)) ?? recorded.at(-1));
if (!recorded.includes(digits)) {
  console.error(recorded.length ? `No record of ${digits} digits. Recorded sizes: ${recorded.join(', ')}.` : 'No records yet. Run bench/run.mjs first.');
  process.exit(1);
}

const record = JSON.parse(readFileSync(new URL(`record-${digits}-digits.json`, dir), 'utf8'));
const p = BigInt(record.p);
const g = BigInt(record.g);
const h = BigInt(record.h);
const x = BigInt(record.x);
const factors = new Map(Object.entries(record.factorsOfPMinusOne).map(([q, e]) => [BigInt(q), e]));

let failed = false;
const check = (label, ok) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}`);
  if (!ok) failed = true;
};
const timed = (work) => {
  const start = performance.now();
  const value = work();
  const seconds = (performance.now() - start) / 1000;
  return [value, seconds < 100 ? `${seconds.toFixed(1)} s` : `${Math.round(seconds / 60)} min`];
};

console.log(`record-${digits}-digits.json`);
console.log(`  p has ${record.p.length} decimal digits (${p.toString(2).length} bits)`);

let product = 1n;
let largest = 0n;
for (const [q, e] of factors) {
  product *= q ** BigInt(e);
  if (q > largest) largest = q;
}
check(`the ${factors.size} listed factors multiply to p - 1, and each of them is prime (the largest is ${largest})`,
  product === p - 1n && [...factors.keys()].every((q) => isProbablePrime(q)));

const [power, powerTime] = timed(() => powMod(g, x, p));
check(`g^x = h (mod p) for the recorded x, with g = ${g} (${powerTime})`, power === h);

if (full) {
  // A generator of order p - 1 exists only when p is prime, so finding the same g is a proof.
  const [generator, generatorTime] = timed(() => {
    try {
      return findGenerator(p, factors);
    } catch {
      return null;
    }
  });
  check(`p is prime, and g = ${g} is its smallest generator (${generatorTime})`, generator === g);

  const [solved, solveTime] = timed(() => pohligHellman(g, h, p, factors));
  check(`solved again from g, h and p alone in ${solveTime}, same x`, solved === x);
} else {
  console.log('  Run with --full to prove that p is prime and to solve the problem again.');
}

console.log(failed ? 'Some checks failed.' : 'All checks passed.');
process.exit(failed ? 1 : 0);
