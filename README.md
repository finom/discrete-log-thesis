# Discrete logarithm thesis

My master's thesis in cryptology, defended in June 2011 at Odessa I. I. Mechnikov National University, with its code.

Title: "Methods of discrete logarithm in finite abelian groups and their role in modern two-key cryptography".

A long key can still be a weak key.

![Two primes drawn digit by digit: the 240-digit record prime as one short line, and a 20,000-digit weak prime as a large field of digits](images/length-is-not-strength.svg)

The top number is the largest prime of the safe kind that anyone has broken. It has 240 digits, and it took about 3,200 core-years of computing in 2019 ([the paper](https://eprint.iacr.org/2020/697)). The bottom number is 83 times longer, and one core of a laptop broke it in 79 minutes. Its length did not protect it, because the prime was badly chosen. A well-chosen prime of that length would take more lives of the universe than the universe has atoms.

In 2011 I showed this with a 679-digit prime, which is longer than the 2048-bit keys in common use today. The attack took about an hour, in a web browser, on a desktop PC from 2006. In 2026 I ran the same attack on a new machine and measured how far it goes. The numbers on this page come from those runs, and you can repeat every one of them.

## The idea

You may know RSA. It stays safe while nobody can split a big number into the two secret primes it was made from.

Diffie-Hellman key exchange, which HTTPS and SSH use in one form or another, stays safe for another reason: nobody can solve the discrete logarithm problem. This thesis is about that second kind. Its lesson holds for RSA too, as shown below.

### A calculation that runs one way

![A secret number x turns into a public number h in a hundredth of a second. Going back from h to x is the discrete logarithm problem.](images/one-way.svg)

Diffie-Hellman key exchange, ElGamal and DSA all rest on one calculation. You pick a secret number $x$ and publish $h$:

$$
h = g^x \bmod p
$$

Everyone sees $h$, the number $g$ and the prime $p$. Computing $h$ takes a hundredth of a second. Going back from $h$ to $x$ is called the discrete logarithm problem. With a well-chosen prime of 617 digits (2048 bits), no known method comes close. So the usual advice is to take a big prime.

### What makes a big prime weak

![Two 679-digit primes. For the safe one, p - 1 is 2 times one huge prime. For the weak one, p - 1 is 123 small primes multiplied.](images/two-primes.svg)

Take $p - 1$ and split it into prime factors. If one of the factors is huge, the key is safe. If all of them are small, the key falls to an attack from 1978, the Silver-Pohlig-Hellman algorithm.

The attack cuts the one big problem into many small ones, one for each prime factor of $p - 1$. It solves each small problem with Shanks's baby-step giant-step method and joins the answers with the Chinese remainder theorem. How hard the work is depends on the largest prime factor of $p - 1$. The length of $p$ only adds routine arithmetic.

### Nothing small is in the key

It is easy to read this as "the weak key is made of small numbers". It is not. The prime $p$ is huge, and it is a real prime. The small primes sit one step away, inside $p - 1$.

A tiny example: 1,021 is a prime, and $1{,}020 = 2 \times 2 \times 3 \times 5 \times 17$. The weak 679-digit prime is the same thing at full size.

So the two primes in the picture look the same from outside: 679 digits, no visible pattern. To tell them apart you have to factor $p - 1$. A big prime is not enough. It has to be the right big prime.

The thesis ends with the rule for choosing one. A strong prime is a prime $p$ for which:

- $p - 1$ has a large prime factor $r$;
- $r - 1$ has a large prime factor too;
- $p + 1$ has a large prime factor.

RSA has the same hole. If $p - 1$ of one of its secret primes is made of small primes, the key can be split with Pollard's $p - 1$ method, published in 1974. That result is well known and is not part of this thesis. The lesson is the same for both: pick the right big prime.

### How long the attack takes

![Chart: time to break a badly chosen prime, from 0.007 seconds at 100 digits to 79 minutes at 20,000 digits](images/time-by-size.svg)

For every size I built new weak primes, each with no factor of $p - 1$ above one million, and timed the attack on one core of an Apple M4 Pro laptop.

| Size of the prime | In bits | Time to break it |
|---|---|---|
| 100 digits | about 330 | 0.007 s |
| 300 digits | about 1,000 | 0.07 s |
| 679 digits, the 2011 size | about 2,250 | 0.6 s |
| 1,000 digits | about 3,320 | 1.8 s |
| 2,000 digits | about 6,640 | 10 s |
| 5,000 digits | about 16,600 | 1 min 55 s |
| 10,000 digits | about 33,200 | 11 min |
| 20,000 digits | about 66,400 | 79 min |

A prime twice as long takes about six times as long to break.

A well-chosen prime is another story. The 240-digit record cost about 3,200 core-years. Scaled up from that record, 679 digits would need about 4 million lives of the universe on one core, and 20,000 digits about $10^{116}$ lives. The universe has about $10^{80}$ atoms. These are rough estimates for the best attack known today, the number field sieve; the formula is in `bench/draw.mjs`.

## Check the numbers yourself

You need Node.js 20 or newer and nothing else.

### The 679-digit case

A 679-digit case, with every number written out, is stored in `examples/679-digits.json`. The problem is to find $x$ in

$$
\begin{aligned}
& 5^x \equiv 620365097463798364791557493107\ldots658187915150917056957508848632 \\
& \qquad\ \ (\mathrm{mod}\ 661855212120863385429480783866\ldots168085607426904375350379912767)
\end{aligned}
$$

Each of the three numbers has 679 digits. No computer can try every $x$ below a number that size. The attack finds it in 0.6 seconds:

$$
x = 282871970326354751853791639155\ldots500679948423795327059344024872
$$

It can, because $p - 1$ splits into small primes only: 123 different ones, the largest 994657.

```bash
node src/verify.mjs
```

The script tests that $p$ is prime, that the factors multiply to $p - 1$, and that $5^x$ gives the number above. Then it solves the problem again without being told $x$:

```
679-digits.json: A 679-digit modulus, the size reached in the thesis. ...
  p has 679 decimal digits (2255 bits)
  ok    p is prime
  ok    the listed factors multiply to p - 1, and each of them is prime (the largest is 994657)
  ok    g = 5 is the smallest generator
  ok    g^x = h (mod p) for the recorded x
  ok    solved again from g, h and p alone in 0.58 s, same x
```

The 679-digit number from 2011 was too long to print in the thesis, so the stored one was built in 2026 by the code in this repository.

### The 20,000-digit case

The prime from the first picture is stored in `bench/record-20000-digits.json`, with the 3,531 prime factors of $p - 1$, the problem and its answer.

```bash
node bench/check-record.mjs
```

The quick check takes about a minute:

```
record-20000-digits.json
  p has 20000 decimal digits (66437 bits)
  ok    the 3531 listed factors multiply to p - 1, and each of them is prime (the largest is 999541)
  ok    g^x = h (mod p) for the recorded x, with g = 5 (51.1 s)
  Run with --full to prove that p is prime and to solve the problem again.
All checks passed.
```

Add `--full` to prove that $p$ is prime and to solve the problem again from $g$, $h$ and $p$ alone. That takes about an hour and a half:

```
record-20000-digits.json
  p has 20000 decimal digits (66437 bits)
  ok    the 3531 listed factors multiply to p - 1, and each of them is prime (the largest is 999541)
  ok    g^x = h (mod p) for the recorded x, with g = 5 (51.5 s)
  ok    p is prime, and g = 5 is its smallest generator (13 min)
  ok    solved again from g, h and p alone in 79 min, same x
All checks passed.
```

### The example printed in the thesis

One smaller case from 2011 is printed in full, on pages 25 to 27 of the thesis. Its modulus is a 73-digit prime:

$$
\begin{aligned}
& 3^x \equiv 1433378010458190465602745884245248344032085518428086085976027599151416982 \\
& \qquad\ \ (\mathrm{mod}\ 2189379312406331587245901275183553411367159631558274273216248037755525377)
\end{aligned}
$$

The 2011 program found the answer in under 20 seconds:

$$
x = 573846483929374673287463892746380350282618057362893642719
$$

Here too $p - 1$ has small factors only:

$$
p - 1 = 2^8 \cdot 18013^5 \cdot 22063^3 \cdot 26993^2 \cdot 27011^3 \cdot 30809^3
$$

The screen of the 2011 program with these numbers, as it is printed in the thesis:

![The 2011 program: the prime, the factors of p - 1, the generator, the problem and the solution](thesis/program-2011.png)

`node src/verify.mjs` checks this case as well:

```
thesis-2011.json: The worked example printed in the thesis, pages 25 to 27
  p has 73 decimal digits (241 bits)
  ok    p is prime
  ok    the listed factors multiply to p - 1, and each of them is prime (the largest is 30809)
  ok    g = 3 is the smallest generator
  ok    g^x = h (mod p) for the recorded x
  ok    solved again from g, h and p alone in 0.00 s, same x

All checks passed.
```

## What the thesis added

Pohlig and Hellman published the algorithm in 1978. What I added is the demonstration at real key sizes: a generator of large primes of this weak kind and a working attack on them. Both were written in JavaScript for the browser, at a time when the language had no big numbers of its own.

## Break a fresh key

```bash
node src/demo.mjs
```

The script builds a new 679-digit prime, picks a secret $x$ and recovers it. A run on an Apple M4 Pro (the long numbers are cut here):

```
Prime p with 679 decimal digits (2254 bits), built in 0.28 s
p - 1 has 125 different prime factors; the largest is 991579

Generator g = 2, found in 0.10 s

Found x = 12921418853902217797636299223114745769780218787739136227090784350209...
Solved in 0.60 s
Checked: g^x = h (mod p), and x is the secret that was chosen.
```

The prime is random, so the numbers differ on every run. Pass another size to try it, for example 1,000 digits (solved in 1.8 s on the same machine):

```bash
node src/demo.mjs 1000
```

Run the tests:

```bash
npm test
```

## Repeat the measurements

```bash
node bench/run.mjs 100:3 1000:3
```

This measures two sizes, three new primes each, and writes `bench/results-trial.json`. Without arguments the script runs the full plan, from 100 to 25,000 digits, and writes `bench/results.json`. On the M4 Pro the full plan took 6 hours 13 minutes and stopped after 20,000 digits, because 25,000 would not fit in the night. About half of that time went to finding the primes. The search for the 20,000-digit prime alone took 87 minutes on 12 cores.

`bench/run.log` is the log of that night. To draw the pictures again from `bench/results.json`:

```bash
node bench/draw.mjs
```

## What is in this repository

| Path | What it is |
|---|---|
| `thesis/thesis-ru.pdf` | The thesis, in Russian, 30 pages. One chapter is left out; see below |
| `thesis/program-2011.png` | The screenshot of the 2011 program, taken from the thesis |
| `examples/` | The recorded problems that `src/verify.mjs` checks |
| `src/` | The attack and the prime generator, rewritten in 2026 on JavaScript's built-in `BigInt` |
| `test/` | Tests for `src/`. They include both examples from the thesis |
| `bench/` | The measurements of 2026: the scripts, the results, the log, and the recorded primes of 10,000, 15,000 and 20,000 digits |
| `images/` | The pictures on this page, drawn by `bench/draw.mjs` |
| `original-listings/` | The code as printed in the thesis appendix in 2011 |

The original listings are kept as a record. They need the BigInt.js library by Leemon Baird, jQuery 1.5 and a page with Web Workers around them, and the appendix lost their indentation, so they do not run as they are. Besides the attack they hold a small elliptic curve library and Shanks's algorithm on elliptic curves.

The code in `src/` does the same job as the 2011 program, with the same algorithms. It runs much faster than in 2011. The hardware is newer, the language has big numbers built in, and the attack reuses its intermediate results instead of computing each power from the start.

## What the thesis covers

Most of the thesis is a review of known results:

- cryptosystems built on the discrete logarithm: Diffie-Hellman, ElGamal, the Nyberg-Rueppel signature;
- algorithms for the discrete logarithm: brute force, Shanks's baby-step giant-step, Pollard's rho, Adleman's algorithm, the Coppersmith-Odlyzko-Schroeppel algorithm;
- the discrete logarithm on elliptic curves, with my implementation;
- the link between factoring and the discrete logarithm, the Silver-Pohlig-Hellman algorithm, and the demonstration described above.

It ends with the rule that the demonstration leads to: the modulus must be a strong prime, as described above.

The sources are listed on the last page of the PDF.

### Notes on the PDF

The thesis had a chapter on the linear complexity of the discrete logarithm. It reviewed the paper "Linear Complexity and Polynomial Degree of a Function Over a Finite Field" by Wilfried Meidl and Arne Winterhof (2002) and followed it closely, so it is left out here. A note in the PDF marks the place.

The title page carries the year 2009. That is a leftover from the department's template; the thesis was written and defended in 2011.

The text calls the modulus of the worked example an 80-digit number. It has 73 digits, as the program's own screen shows.

## Rights

The thesis text and the screenshot (`thesis/`) are © Andrey Gubanov, all rights reserved. You may read and cite them.

The code, the measurements and the pictures (`src/`, `test/`, `examples/`, `bench/`, `images/`, `original-listings/`) are under the [MIT licence](LICENSE).
