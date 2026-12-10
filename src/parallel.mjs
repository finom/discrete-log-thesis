// The same prime search as generateSmoothPrime, with the candidates tested on several processor cores.
// One test of a 20,000-digit candidate takes half a minute, and thousands are needed.

import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { isProbablePrime, powMod } from './numbers.mjs';
import { smoothCandidates } from './pohlig-hellman.mjs';

if (!isMainThread) {
  // Worker: one Fermat test in base 2 for each candidate. It throws away almost every composite number.
  parentPort.on('message', ({ id, p }) => {
    parentPort.postMessage({ id, passed: powMod(2n, p - 1n, p) === 1n });
  });
}

/**
 * @param {object} options           see smoothCandidates
 * @param {number} [options.workers] number of worker threads
 * @returns {Promise<{ p: bigint, factors: Map<bigint, number>, tested: number }>}
 */
export function generateSmoothPrimeParallel({ workers = Math.max(1, availableParallelism() - 4), ...options }) {
  return new Promise((resolve, reject) => {
    const candidates = smoothCandidates(options);
    const pending = new Map();
    const pool = [];
    let nextId = 0;
    let tested = 0;
    let done = false;

    const finish = (callback, value) => {
      done = true;
      for (const worker of pool) worker.terminate();
      callback(value);
    };
    const feed = (worker) => {
      const candidate = candidates.next().value;
      pending.set(nextId, candidate);
      worker.postMessage({ id: nextId, p: candidate.p });
      nextId += 1;
    };

    for (let i = 0; i < workers; i += 1) {
      const worker = new Worker(new URL(import.meta.url), { execArgv: [] });
      pool.push(worker);
      worker.on('error', (error) => !done && finish(reject, error));
      worker.on('message', ({ id, passed }) => {
        if (done) return;
        const candidate = pending.get(id);
        pending.delete(id);
        tested += 1;
        // A few Miller-Rabin rounds on top; findGenerator later proves the prime for certain.
        if (passed && isProbablePrime(candidate.p, 3)) finish(resolve, { ...candidate, tested });
        else feed(worker);
      });
      feed(worker);
    }
  });
}
