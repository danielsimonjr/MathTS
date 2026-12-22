/**
 * ARC4-drop[256] seeded pseudo-random number generator matching `seedrandom@3.0.5`'s default
 * export (`seedrandom.js`).
 *
 * Adapted from `seedrandom@3.0.5` (`seedrandom.js`, MIT License):
 *
 * Copyright 2019 David Bau.
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
 * IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
 * CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
 * TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * @packageDocumentation
 */

const WIDTH = 256; // each RC4 output is 0 <= x < 256
const CHUNKS = 6; // at least six RC4 outputs for each double
const DIGITS = 52; // 52 significant binary digits in an IEEE 754 double
const START_DENOM = WIDTH ** CHUNKS; // 2^48
const SIGNIFICANCE = 2 ** DIGITS; // 2^52
const OVERFLOW = SIGNIFICANCE * 2; // 2^53
const MASK = WIDTH - 1; // 255

/**
 * Mix a string seed into a key array of up to 256 bytes, matching `seedrandom@3.0.5`'s
 * `mixkey` (including JS `undefined * 19 -> NaN -> ToInt32(NaN) === 0` on the first pass).
 */
function mixkey(seed: string, key: number[]): void {
  let smear = 0;
  for (let j = 0; j < seed.length; j++) {
    const idx = MASK & j;
    const prev = key[idx];
    smear ^= prev === undefined ? 0 : prev * 19;
    key[idx] = MASK & (smear + seed.charCodeAt(j));
  }
}

/**
 * Build an ARC4-drop[256] double generator from a byte key (`0 <= key[i] < 256`).
 * An empty key `[]` is treated as `[0]`, matching `seedrandom@3.0.5`.
 */
function createArc4RngFromKey(key: ArrayLike<number>): () => number {
  const effectiveKey: ArrayLike<number> = key.length === 0 ? [0] : key;
  const keylen = effectiveKey.length;
  const s = new Uint8Array(WIDTH);

  // Standard RC4 key scheduling algorithm (KSA).
  for (let i = 0; i < WIDTH; i++) {
    s[i] = i;
  }
  let j = 0;
  for (let i = 0; i < WIDTH; i++) {
    const t = s[i];
    j = MASK & (j + effectiveKey[i % keylen] + t);
    s[i] = s[j];
    s[j] = t;
  }

  let si = 0;
  let sj = 0;

  // Return the next `count` RC4 bytes concatenated as an unsigned base-256 integer.
  function nextBytes(count: number): number {
    let r = 0;
    let i = si;
    let jj = sj;
    let remaining = count;
    while (remaining-- > 0) {
      i = MASK & (i + 1);
      const t = s[i];
      jj = MASK & (jj + t);
      s[i] = s[jj];
      s[jj] = t;
      r = r * WIDTH + s[MASK & (s[i] + s[jj])];
    }
    si = i;
    sj = jj;
    return r;
  }

  // Discard the initial 256 bytes (RC4-drop[256]).
  nextBytes(WIDTH);

  // Return a random IEEE 754 double in [0, 1) with all 53 mantissa bits populated.
  return function nextDouble(): number {
    let n = nextBytes(CHUNKS);
    let d = START_DENOM;
    let x = 0;
    while (n < SIGNIFICANCE) {
      n = (n + x) * WIDTH;
      d *= WIDTH;
      x = nextBytes(1);
    }
    while (n >= OVERFLOW) {
      n /= 2;
      d /= 2;
      x >>>= 1;
    }
    return (n + x) / d;
  };
}

let fallbackCounter = 0;

/**
 * Create a deterministic ARC4-drop[256] uniform `[0, 1)` PRNG for `seed`.
 *
 * Output doubles are bit-for-bit (`Object.is`) identical to `seedrandom@3.0.5`'s
 * default export `seedrandom(seed)` for any string `seed`.
 */
export function createArc4Rng(seed: string): () => number {
  const key: number[] = [];
  mixkey(seed, key);
  return createArc4RngFromKey(key);
}

/**
 * Create an unreproducible ARC4-drop[256] uniform `[0, 1)` generator seeded from
 * environment entropy (`globalThis.crypto.getRandomValues` when available, otherwise
 * wall-clock time, `Math.random()`, and a monotonic counter).
 */
export function createUnseededArc4Rng(): () => number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj !== undefined && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(WIDTH);
    cryptoObj.getRandomValues(bytes);
    return createArc4RngFromKey(bytes);
  }
  fallbackCounter += 1;
  return createArc4Rng(`${Date.now()}:${Math.random()}:${fallbackCounter}`);
}
