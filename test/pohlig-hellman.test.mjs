import assert from 'node:assert/strict';
import { test } from 'node:test';

import { crt, invMod, isProbablePrime, powMod, primesBelow, randomBetween } from '../src/numbers.mjs';
import { findGenerator, generateSmoothPrime, pohligHellman } from '../src/pohlig-hellman.mjs';

test('powMod and invMod agree with small known values', () => {
  assert.equal(powMod(10n, 12n, 1021n), 491n); // the worked example of the thesis
  assert.equal(powMod(2n, 10n, 1000n), 24n);
  assert.equal((invMod(7n, 1021n) * 7n) % 1021n, 1n);
  assert.throws(() => invMod(6n, 9n), RangeError);
});

test('Miller-Rabin tells primes from composites', () => {
  const primes = new Set(primesBelow(2000));
  for (let n = 0; n < 2000; n += 1) assert.equal(isProbablePrime(BigInt(n)), primes.has(n), `n = ${n}`);
  assert.equal(isProbablePrime(2n ** 127n - 1n), true);
  assert.equal(isProbablePrime(561n), false); // Carmichael number
  assert.equal(isProbablePrime((2n ** 61n - 1n) * (2n ** 89n - 1n)), false);
});

test('crt joins remainders', () => {
  assert.equal(crt([2n, 3n, 2n], [3n, 5n, 7n]), 23n);
});

test('the thesis example: 10^x = 491 (mod 1021) gives x = 12', () => {
  const p = 1021n;
  const factors = new Map([[2n, 2], [3n, 1], [5n, 1], [17n, 1]]); // 1020 = 2^2 * 3 * 5 * 17
  assert.equal(findGenerator(p, factors), 10n);
  assert.equal(pohligHellman(10n, 491n, p, factors), 12n);
});

test('every logarithm modulo a small prime is found', () => {
  const p = 8101n; // p - 1 = 2^2 * 3^4 * 5^2
  const factors = new Map([[2n, 2], [3n, 4], [5n, 2]]);
  const g = findGenerator(p, factors);
  for (let x = 0n; x < p - 1n; x += 1n) {
    assert.equal(pohligHellman(g, powMod(g, x, p), p, factors), x);
  }
});

test('generated primes are prime, of the asked size, and p - 1 is smooth', () => {
  for (const digits of [30, 80, 200]) {
    const { p, factors } = generateSmoothPrime({ digits, maxFactor: 100_000 });
    assert.equal(p.toString().length, digits);
    assert.equal(isProbablePrime(p), true);
    let product = 1n;
    for (const [q, e] of factors) {
      assert.ok(q < 100_000n);
      assert.equal(isProbablePrime(q), true);
      product *= q ** BigInt(e);
    }
    assert.equal(product, p - 1n);
  }
});

test('random logarithms are found for 80, 300 and 679 digit moduli', () => {
  for (const digits of [80, 300, 679]) {
    const { p, factors } = generateSmoothPrime({ digits });
    const g = findGenerator(p, factors);
    for (let i = 0; i < 3; i += 1) {
      const x = randomBetween(0n, p - 2n);
      assert.equal(pohligHellman(g, powMod(g, x, p), p, factors), x, `${digits} digits`);
    }
  }
});

test('the 73-digit example printed in the thesis is solved', () => {
  const p = 2189379312406331587245901275183553411367159631558274273216248037755525377n;
  const h = 1433378010458190465602745884245248344032085518428086085976027599151416982n;
  const factors = new Map([[2n, 8], [18013n, 5], [22063n, 3], [26993n, 2], [27011n, 3], [30809n, 3]]);
  assert.equal(isProbablePrime(p), true);
  assert.equal(findGenerator(p, factors), 3n);
  assert.equal(pohligHellman(3n, h, p, factors), 573846483929374673287463892746380350282618057362893642719n);
});
