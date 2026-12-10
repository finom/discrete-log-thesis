// Builds a large "bad" prime, sets a discrete logarithm problem on it and solves it.
//
//   node src/demo.mjs            679 digits, the size reached in the thesis
//   node src/demo.mjs 1000       any other number of decimal digits (5,000 takes a few minutes)

import { powMod, randomBetween } from './numbers.mjs';
import { generateSmoothPrimeParallel } from './parallel.mjs';
import { findGenerator, pohligHellman } from './pohlig-hellman.mjs';

const digits = Number(process.argv[2] ?? 679);
if (!Number.isInteger(digits) || digits < 10) {
  console.error('Usage: node src/demo.mjs [decimal digits, 10 or more]');
  process.exit(1);
}

const seconds = (from) => ((performance.now() - from) / 1000).toFixed(2);

let start = performance.now();
const { p, factors } = await generateSmoothPrimeParallel({ digits });
console.log(`Prime p with ${p.toString().length} decimal digits (${p.toString(2).length} bits), built in ${seconds(start)} s`);
console.log(`p = ${p}`);
const largest = [...factors.keys()].reduce((a, b) => (a > b ? a : b));
console.log(`p - 1 has ${factors.size} different prime factors; the largest is ${largest}`);

start = performance.now();
const g = findGenerator(p, factors);
console.log(`\nGenerator g = ${g}, found in ${seconds(start)} s`);

const secret = randomBetween(2n, p - 2n);
const h = powMod(g, secret, p);
console.log(`\nThe problem: find x in g^x = h (mod p), where\nh = ${h}`);

start = performance.now();
const x = pohligHellman(g, h, p, factors);
const elapsed = seconds(start);

console.log(`\nFound x = ${x}`);
console.log(`Solved in ${elapsed} s`);
const correct = x === secret && powMod(g, x, p) === h;
console.log(correct ? 'Checked: g^x = h (mod p), and x is the secret that was chosen.' : 'WRONG ANSWER');
process.exit(correct ? 0 : 1);
