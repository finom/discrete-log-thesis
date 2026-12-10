// The Silver-Pohlig-Hellman attack on the discrete logarithm in Z_p*,
// and a generator of the "bad" primes it works on.

import { crt, invMod, isProbablePrime, powMod, primesBelow, randomBetween } from './numbers.mjs';

/**
 * Yields numbers p = n + 1 of the asked size where n has only small prime factors.
 * Most of them are not prime; the caller tests them.
 *
 * n is a fixed random part times a "tail" of two more random primes. Only the tail changes from one
 * candidate to the next, so a candidate that divides by a small prime is thrown away with plain
 * machine arithmetic, before any big-number work.
 *
 * @param {object} options
 * @param {number} options.digits     wanted number of decimal digits of p
 * @param {number} options.maxFactor  every prime factor of p - 1 is below this
 * @returns {Generator<{ p: bigint, factors: Map<bigint, number> }>} p and the factorization of p - 1
 */
export function* smoothCandidates({ digits, maxFactor = 1_000_000 }) {
  const pool = primesBelow(maxFactor).filter((q) => q > 2);
  const randomFromPool = (from, to) => pool[from + Number(randomBetween(0n, BigInt(to - from)))];
  // First index of the pool whose prime is >= value.
  const lowerBound = (value) => {
    let lo = 0;
    let hi = pool.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pool[mid] < value) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const top = 10n ** BigInt(digits);
  const bottom = top / 10n;
  const sieve = primesBelow(digits < 2000 ? 100_000 : 10_000_000);

  for (;;) {
    // The fixed part: leave room for a tail of two primes.
    const fixedFactors = new Map([[2n, 1]]);
    let fixed = 2n;
    while (fixed * BigInt(maxFactor) * BigInt(maxFactor) < top) {
      const q = BigInt(randomFromPool(0, pool.length - 1));
      fixed *= q;
      fixedFactors.set(q, (fixedFactors.get(q) ?? 0) + 1);
    }
    // The tail must lie in [tailMin, tailMax] for p to have the asked number of digits.
    const tailMin = Number((bottom + fixed - 1n) / fixed);
    const tailMax = Number((top - 2n) / fixed);
    const residues = new Float64Array(sieve.length);
    for (let i = 0; i < sieve.length; i += 1) residues[i] = Number(fixed % BigInt(sieve[i]));

    nextTail: for (let attempt = 0; attempt < 200_000; attempt += 1) {
      const a = randomFromPool(0, pool.length - 1);
      const from = lowerBound(Math.ceil(tailMin / a));
      const to = lowerBound(Math.floor(tailMax / a) + 1) - 1;
      if (to < from) continue;
      const b = randomFromPool(from, to);
      // p = fixed * a * b + 1 divides by r when fixed * a * b = r - 1 (mod r).
      for (let i = 0; i < sieve.length; i += 1) {
        const r = sieve[i];
        if ((((residues[i] * (a % r)) % r) * (b % r)) % r === r - 1) continue nextTail;
      }
      const p = fixed * BigInt(a) * BigInt(b) + 1n;
      if (p < bottom || p >= top) continue;
      const factors = new Map(fixedFactors);
      for (const q of [BigInt(a), BigInt(b)]) factors.set(q, (factors.get(q) ?? 0) + 1);
      yield { p, factors };
    }
  }
}

/**
 * Builds a prime p for which p - 1 has only small prime factors.
 * Such a prime can be of any size and still gives a weak key.
 * For large sizes use generateSmoothPrimeParallel from parallel.mjs, which tests candidates on all cores.
 *
 * @param {object} options  see smoothCandidates
 * @returns {{ p: bigint, factors: Map<bigint, number> }} p and the factorization of p - 1
 */
export function generateSmoothPrime(options) {
  for (const candidate of smoothCandidates(options)) {
    if (isProbablePrime(candidate.p)) return candidate;
  }
  throw new Error('unreachable');
}

/** Product of a list of BigInts, multiplied in a balanced way so the big multiplications are few. */
function product(values) {
  if (values.length === 0) return 1n;
  let level = values;
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) next.push(i + 1 < level.length ? level[i] * level[i + 1] : level[i]);
    level = next;
  }
  return level[0];
}

/**
 * Calls visit(value_i, i) for every i, where value_i = base^(P / parts[i]) mod p and P is the product of all parts.
 * Done by halving the list, so the cost is about log2(parts.length) full exponentiations, not one per part.
 * Stops early and returns false when visit returns false.
 */
function forEachCofactorPower(base, parts, p, visit, from = 0, to = parts.length) {
  if (to - from === 1) return visit(base, from) !== false;
  const middle = (from + to) >> 1;
  const leftProduct = product(parts.slice(from, middle));
  const rightProduct = product(parts.slice(middle, to));
  return (
    forEachCofactorPower(powMod(base, rightProduct, p), parts, p, visit, from, middle) &&
    forEachCofactorPower(powMod(base, leftProduct, p), parts, p, visit, middle, to)
  );
}

/**
 * Smallest generator (primitive root) of Z_p*, given the factorization of p - 1.
 * Finding one also proves that p is prime (Lucas's test), so an error is thrown when p is not.
 */
export function findGenerator(p, factors) {
  const order = p - 1n;
  const primes = [...factors.keys()];
  const cofactor = order / product(primes);
  for (let g = 2n; g < p; g += 1n) {
    // g is a generator when g^((p-1)/q) is not 1 for every prime q dividing p - 1.
    const isGenerator = forEachCofactorPower(powMod(g, cofactor, p), primes, p, (value) => value !== 1n);
    if (isGenerator) {
      if (powMod(g, order, p) !== 1n) throw new RangeError('p is not prime');
      return g;
    }
  }
  throw new Error('no generator found');
}

/**
 * Baby-step giant-step (Shanks): finds x in [0, order) with base^x = target (mod p),
 * where `base` has the given small order.
 */
function shanks(base, target, order, p) {
  const m = BigInt(Math.ceil(Math.sqrt(Number(order))));
  const babySteps = new Map();
  let value = 1n;
  for (let j = 0n; j < m; j += 1n) {
    if (!babySteps.has(value)) babySteps.set(value, j);
    value = (value * base) % p;
  }
  const giantStep = invMod(powMod(base, m, p), p);
  let gamma = target;
  for (let i = 0n; i <= m; i += 1n) {
    const j = babySteps.get(gamma);
    if (j !== undefined) return (i * m + j) % order;
    gamma = (gamma * giantStep) % p;
  }
  throw new Error('logarithm not found: target is not a power of base');
}

/**
 * Solves g^x = h (mod p) for x, given the factorization of p - 1.
 *
 * For every prime power q^e dividing p - 1 the unknown x is found modulo q^e,
 * one base-q digit at a time. Each digit is a discrete logarithm in a group of
 * only q elements. The pieces are then joined by the Chinese remainder theorem.
 * The work grows with the largest prime factor of p - 1, not with the size of p.
 *
 * @param {bigint} g        generator of Z_p*
 * @param {bigint} h        the number whose logarithm is wanted
 * @param {bigint} p        prime modulus
 * @param {Map<bigint, number>} factors  factorization of p - 1 (prime -> exponent)
 * @returns {bigint} x with 0 <= x < p - 1
 */
export function pohligHellman(g, h, p, factors) {
  const primePowers = [...factors].map(([q, e]) => ({ q, e, power: q ** BigInt(e) }));
  const moduli = primePowers.map(({ power }) => power);
  const remainders = new Array(moduli.length);

  // Push g, and then h, into each subgroup of order q^e.
  const gParts = new Array(moduli.length);
  forEachCofactorPower(g, moduli, p, (value, i) => {
    gParts[i] = value;
  });
  forEachCofactorPower(h, moduli, p, (hPart, i) => {
    const { q, e } = primePowers[i];
    const gPart = gParts[i]; // has order q^e
    const root = powMod(gPart, q ** BigInt(e - 1), p); // has order q
    const gPartInverse = e > 1 ? invMod(gPart, p) : 0n;
    let xq = 0n; // x modulo q^e, built digit by digit
    let qPower = 1n; // q^k
    for (let k = 0; k < e; k += 1) {
      // Remove the digits already known, then push the rest into the subgroup of order q.
      const reduced = k === 0 ? hPart : (hPart * powMod(gPartInverse, xq, p)) % p;
      const projected = powMod(reduced, q ** BigInt(e - 1 - k), p);
      xq += shanks(root, projected, q, p) * qPower;
      qPower *= q;
    }
    remainders[i] = xq;
  });
  return crt(remainders, moduli);
}
