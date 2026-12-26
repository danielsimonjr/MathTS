/**
 * Zero-pole-gain to state-space conversion (`zp2ss`), matching MATLAB `zp2ss(z, p, k)`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { cplxpair, coerceZpk, type ComplexRootInput } from '../filters/filter-transforms.js';
import type { StateSpace } from './system-response.js';

/** Series connection state while the sections are appended. */
interface Chain {
  A: number[][];
  B: number[];
  C: number[];
  d: number;
}

/** Append the section `(a, b, c, d)` behind the chain: the chain output drives the section. */
function appendSection(
  sys: Chain,
  a: readonly (readonly number[])[],
  b: readonly number[],
  c: readonly number[],
  d: number
): Chain {
  const n = sys.A.length;
  const m = a.length;
  const A = sys.A.map((row) => [...row, ...new Array<number>(m).fill(0)]);
  for (let i = 0; i < m; i++) A.push([...sys.C.map((v) => b[i] * v), ...a[i]]);
  return {
    A,
    B: [...sys.B, ...b.map((v) => v * sys.d)],
    C: [...Array.from({ length: n }, (_, j) => d * sys.C[j]), ...c],
    d: sys.d * d,
  };
}

/** Coefficients `[s, 1]` of the monic quadratic with roots `r1`, `r2` (a conjugate or real pair). */
function quadratic(r1: Complex, r2: Complex): [number, number] {
  return [-(r1.re + r2.re), r1.re * r2.re - r1.im * r2.im];
}

/** Balanced controllable realization `(A, B)` of `1 / (s^2 + a1 s + a0)`. */
function polePairState(p1: Complex, p2: Complex): { a: number[][]; b: number[]; wn: number } {
  const [a1, a0] = quadratic(p1, p2);
  const prod = Math.sqrt(Math.hypot(p1.re, p1.im) * Math.hypot(p2.re, p2.im));
  const wn = prod === 0 ? 1 : prod;
  return {
    a: [
      [-a1, -a0 / wn],
      [wn, 0],
    ],
    b: [1, 0],
    wn,
  };
}

/**
 * Convert a zero-pole-gain system to a controllable state-space realization, matching MATLAB
 * `[A, B, C, D] = zp2ss(z, p, k)` for one output.
 *
 * The poles and zeros are sorted into conjugate pairs and each group of two becomes a balanced
 * second-order block; the blocks are connected in series. Unlike a companion form, this
 * realization does not expand the polynomials, so it stays accurate for high orders. State
 * coordinates are not unique: two correct realizations have equal transfer functions, not equal
 * matrices.
 *
 * The same formula holds for a continuous (`s`) and a discrete (`z`) system.
 *
 * @param z - Zeros, complex zeros in conjugate pairs (at most as many as poles)
 * @param p - Poles, complex poles in conjugate pairs
 * @param k - Gain
 * @returns `{ A, B, C, D }`
 * @throws RangeError if there are more zeros than poles, or a complex root has no conjugate
 * @example
 * zp2ss([], [-1], 2); // { A: [[-1]], B: [[1]], C: [[2]], D: [[0]] }
 */
export function zp2ss(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number
): StateSpace {
  const sys = coerceZpk('zp2ss', z, p, k);
  if (sys.z.length > sys.p.length) {
    throw new RangeError('zp2ss: more zeros than poles (improper transfer function)');
  }
  // The tolerance of MATLAB's cplxpair call is 1e6 * nz * norm(z) * eps.
  const zeros = cplxpair(sys.z, 1e-8);
  const poles = cplxpair(sys.p, 1e-8);
  let np = poles.length;
  let nz = zeros.length;
  let chain: Chain = { A: [], B: [], C: [], d: 1 };

  if (np % 2 === 1 && nz % 2 === 1) {
    const pole = poles[--np].re;
    const zero = zeros[--nz].re;
    chain = appendSection(chain, [[pole]], [1], [pole - zero], 1);
  } else if (np % 2 === 1) {
    const pole = poles[--np].re;
    chain = appendSection(chain, [[pole]], [1], [1], 0);
  } else if (nz % 2 === 1) {
    // One real zero over the last pole pair: (s - zero) / (s^2 + a1 s + a0).
    const zero = zeros[--nz].re;
    const { a, b, wn } = polePairState(poles[np - 2], poles[np - 1]);
    np -= 2;
    chain = appendSection(chain, a, b, [1, -zero / wn], 0);
  }
  for (let i = 0; i < np; i += 2) {
    const { a, b, wn } = polePairState(poles[i], poles[i + 1]);
    if (i < nz) {
      const [n1, n0] = quadratic(zeros[i], zeros[i + 1]);
      const [d1, d0] = quadratic(poles[i], poles[i + 1]);
      chain = appendSection(chain, a, b, [n1 - d1, (n0 - d0) / wn], 1);
    } else {
      chain = appendSection(chain, a, b, [0, 1 / wn], 0);
    }
  }
  return {
    A: chain.A,
    B: chain.B.map((v) => [v]),
    C: [chain.C.map((v) => v * sys.k)],
    D: [[chain.d * sys.k]],
  };
}
