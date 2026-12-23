/**
 * Derivatives and positive zeros of the Kelvin functions `ber` and `bei` of order 0 (DLMF 10.61,
 * 10.70).
 *
 * @packageDocumentation
 */
import { besselJeCx, cxMul, type Cx } from '@danielsimonjr/mathts-core/special';
import { realUfunc } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { kelvinBeip, kelvinBerp } from './polylog-struve-kelvin-barnes.js';

/** Largest number of zeros of one call. */
const MAX_COUNT = 100_000;

/** `exp(3 pi i / 4)`, the direction of the Bessel argument in `ber x + i bei x = J_0(w x)`. */
const W: Cx = { re: -Math.SQRT1_2, im: Math.SQRT1_2 };

/**
 * Derivative `ber'(x)` of the Kelvin function `ber` (`scipy.special.berp`): `kelvinBerp` of order
 * 0, which also maps over a flat vector.
 *
 * @example
 * berp(5) // -3.845...
 */
export const berp = /* @__PURE__ */ realUfunc('berp', (x: number): number => kelvinBerp(x));

/**
 * Derivative `bei'(x)` of the Kelvin function `bei` (`scipy.special.beip`): `kelvinBeip` of order
 * 0, which also maps over a flat vector.
 *
 * @example
 * beip(5) // -4.354...
 */
export const beip = /* @__PURE__ */ realUfunc('beip', (x: number): number => kelvinBeip(x));

type KelvinKind = 'ber' | 'bei' | 'berp' | 'beip';

/**
 * Newton step `f / f'` at `x`. Numerator and denominator carry the same positive factor
 * `exp(-x / sqrt 2)`, so no value overflows for a large `x`.
 */
function newtonStep(kind: KelvinKind, x: number): number {
  const z: Cx = { re: W.re * x, im: W.im * x };
  const value = besselJeCx({ re: 0, im: 0 }, z);
  const slope = cxMul({ re: -W.re, im: -W.im }, besselJeCx({ re: 1, im: 0 }, z));
  if (kind === 'ber') return value.re / slope.re;
  if (kind === 'bei') return value.im / slope.im;
  // ber'' = -bei - ber' / x and bei'' = ber - bei' / x
  if (kind === 'berp') return slope.re / (-value.im - slope.re / x);
  return slope.im / (value.re - slope.im / x);
}

function kelvinZerosOf(name: string, kind: KelvinKind, nt: unknown): number[] {
  if (typeof nt !== 'number') {
    throw new TypeError(`${name}: nt must be a number, got ${typeof nt}`);
  }
  if (!Number.isInteger(nt) || nt < 1 || nt > MAX_COUNT) {
    throw new RangeError(`${name}: nt must be an integer from 1 to ${MAX_COUNT}, got ${nt}`);
  }
  // ber x ~ cos(x / sqrt 2 - pi / 8), bei x ~ sin(x / sqrt 2 - pi / 8), and the derivatives have
  // + pi / 8 instead; the zero near this guess is unique, because the zeros are sqrt(2) pi apart.
  const shift = { ber: -3 / 8, bei: 1 / 8, berp: 3 / 8, beip: -1 / 8 }[kind];
  return Array.from({ length: nt }, (_, i) => {
    let x = Math.SQRT2 * Math.PI * (i + 1 + shift);
    for (let iteration = 0; iteration < 30; iteration++) {
      const step = newtonStep(kind, x);
      x -= step;
      if (Math.abs(step) <= 4e-16 * x) break;
    }
    return x;
  });
}

/**
 * First `nt` positive zeros of the Kelvin function `ber` (`scipy.special.ber_zeros`).
 *
 * @example
 * berZeros(1) // [2.8489177...]
 */
export function berZeros(nt: number): number[] {
  return kelvinZerosOf('berZeros', 'ber', nt);
}

/**
 * First `nt` positive zeros of the Kelvin function `bei` (`scipy.special.bei_zeros`).
 *
 * @example
 * beiZeros(1) // [5.0262239...]
 */
export function beiZeros(nt: number): number[] {
  return kelvinZerosOf('beiZeros', 'bei', nt);
}

/**
 * First `nt` positive zeros of the derivative `ber'` (`scipy.special.berp_zeros`).
 *
 * @example
 * berpZeros(1) // [6.0387108...]
 */
export function berpZeros(nt: number): number[] {
  return kelvinZerosOf('berpZeros', 'berp', nt);
}

/**
 * First `nt` positive zeros of the derivative `bei'` (`scipy.special.beip_zeros`).
 *
 * @example
 * beipZeros(1) // [3.7726733...]
 */
export function beipZeros(nt: number): number[] {
  return kelvinZerosOf('beipZeros', 'beip', nt);
}
