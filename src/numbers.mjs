// Number theory helpers on native BigInt.

import { randomBytes } from 'node:crypto';

/** (base ** exp) mod m */
export function powMod(base, exp, m) {
  let result = 1n;
  let b = ((base % m) + m) % m;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

/** Inverse of a modulo m (m does not have to be prime). */
export function invMod(a, m) {
  let [r0, r1] = [((a % m) + m) % m, m];
  let [s0, s1] = [1n, 0n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  if (r0 !== 1n) throw new RangeError('no inverse: the numbers share a divisor');
  return ((s0 % m) + m) % m;
}

/** Uniform random BigInt in [0, limit). */
export function randomBelow(limit) {
  if (limit <= 0n) throw new RangeError('limit must be positive');
  const bits = limit.toString(2).length;
  const bytes = Math.ceil(bits / 8);
  const mask = (1n << BigInt(bits)) - 1n;
  for (;;) {
    const value = BigInt('0x' + randomBytes(bytes).toString('hex')) & mask;
    if (value < limit) return value;
  }
}

/** Uniform random BigInt in [min, max]. */
export function randomBetween(min, max) {
  return min + randomBelow(max - min + 1n);
}

/**
 * Miller-Rabin primality test.
 * A composite number passes one round with probability at most 1/4,
 * so 40 rounds leave a chance below 4^-40.
 */
export function isProbablePrime(n, rounds = 40) {
  if (n < 2n) return false;
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let t = n - 1n;
  let s = 0;
  while ((t & 1n) === 0n) {
    t >>= 1n;
    s += 1;
  }
  nextRound: for (let i = 0; i < rounds; i += 1) {
    const a = randomBetween(2n, n - 2n);
    let y = powMod(a, t, n);
    if (y === 1n || y === n - 1n) continue;
    for (let j = 1; j < s; j += 1) {
      y = (y * y) % n;
      if (y === n - 1n) continue nextRound;
    }
    return false;
  }
  return true;
}

/** All primes below `limit` (sieve of Eratosthenes). */
export function primesBelow(limit) {
  const composite = new Uint8Array(limit);
  const primes = [];
  for (let i = 2; i < limit; i += 1) {
    if (composite[i]) continue;
    primes.push(i);
    for (let j = i * i; j < limit; j += i) composite[j] = 1;
  }
  return primes;
}

/**
 * Chinese remainder theorem.
 * Returns x with x = remainders[i] (mod moduli[i]) for pairwise coprime moduli.
 */
export function crt(remainders, moduli) {
  const product = moduli.reduce((acc, m) => acc * m, 1n);
  let x = 0n;
  for (let i = 0; i < moduli.length; i += 1) {
    const partial = product / moduli[i];
    x = (x + remainders[i] * partial * invMod(partial, moduli[i])) % product;
  }
  return x;
}
