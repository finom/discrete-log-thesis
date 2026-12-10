// Checks the recorded examples in examples/: every number is tested, then the problem is solved again from scratch.
//
//   node src/verify.mjs

import { readFileSync, readdirSync } from 'node:fs';
import { isProbablePrime, powMod } from './numbers.mjs';
import { findGenerator, pohligHellman } from './pohlig-hellman.mjs';

const dir = new URL('../examples/', import.meta.url);
let failed = false;

const check = (label, ok) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}`);
  if (!ok) failed = true;
};

for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const example = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
  const p = BigInt(example.p);
  const g = BigInt(example.g);
  const h = BigInt(example.h);
  const x = BigInt(example.x);
  const factors = new Map(Object.entries(example.factorsOfPMinusOne).map(([q, e]) => [BigInt(q), e]));

  console.log(`${name}: ${example.source}`);
  console.log(`  p has ${example.p.length} decimal digits (${p.toString(2).length} bits)`);
  check('p is prime', isProbablePrime(p));
  let product = 1n;
  let largest = 0n;
  for (const [q, e] of factors) {
    product *= q ** BigInt(e);
    if (q > largest) largest = q;
  }
  check(`the listed factors multiply to p - 1, and each of them is prime (the largest is ${largest})`,
    product === p - 1n && [...factors.keys()].every((q) => isProbablePrime(q)));
  check(`g = ${g} is the smallest generator`, findGenerator(p, factors) === g);
  check('g^x = h (mod p) for the recorded x', powMod(g, x, p) === h);

  const start = performance.now();
  const solved = pohligHellman(g, h, p, factors);
  const seconds = ((performance.now() - start) / 1000).toFixed(2);
  check(`solved again from g, h and p alone in ${seconds} s, same x`, solved === x);
  console.log('');
}

console.log(failed ? 'Some checks failed.' : 'All checks passed.');
process.exit(failed ? 1 : 0);
