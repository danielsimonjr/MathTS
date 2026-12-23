/**
 * Complex zeros of the error function and of the Fresnel integrals, and the auxiliary Fresnel
 * functions `f` and `g` (DLMF chapter 7).
 *
 * The Fresnel integrals are `C(z) = integral_0^z cos(pi t^2 / 2) dt` and
 * `S(z) = integral_0^z sin(pi t^2 / 2) dt`.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxCos,
  cxDiv,
  cxExp,
  cxMul,
  cxScale,
  cxSin,
  cxSub,
  erfCx,
  erfcxCx,
  fresnelCx,
  type Cx,
} from '@danielsimonjr/mathts-core/special';

/** Largest number of zeros of one call. */
const MAX_COUNT = 100_000;

function checkCount(name: string, nt: unknown): asserts nt is number {
  if (typeof nt !== 'number') throw new TypeError(`${name}: nt must be a number, got ${typeof nt}`);
  if (!Number.isInteger(nt) || nt < 1 || nt > MAX_COUNT) {
    throw new RangeError(`${name}: nt must be an integer from 1 to ${MAX_COUNT}, got ${nt}`);
  }
}

/** Newton's method from an asymptotic start. */
function refineZero(start: Cx, f: (z: Cx) => Cx, derivative: (z: Cx) => Cx): Complex {
  let z = start;
  for (let i = 0; i < 50; i++) {
    const step = cxDiv(f(z), derivative(z));
    z = cxSub(z, step);
    if (cxAbs(step) <= 4e-16 * cxAbs(z)) break;
  }
  return new Complex(z.re, z.im);
}

/**
 * First `nt` complex zeros of the error function in the first quadrant, by increasing modulus
 * (`scipy.special.erf_zeros`). The other zeros are their reflections `-z`, `conj(z)`, `-conj(z)`.
 *
 * @param nt - Number of zeros
 *
 * @example
 * erfZeros(1) // [1.4506161632 + 1.8809430002i]
 */
export function erfZeros(nt: number): Complex[] {
  checkCount('erfZeros', nt);
  return Array.from({ length: nt }, (_, i) => {
    const k = i + 1;
    // Fettis, Caslin and Cramer (1973): z = (u - l) / 2 + i (u + l) / 2.
    const u = Math.sqrt(Math.PI * (4 * k - 0.5));
    const l = Math.log(Math.PI * Math.sqrt(2 * k - 0.25)) / u;
    return refineZero({ re: (u - l) / 2, im: (u + l) / 2 }, erfCx, (z) =>
      cxScale(cxExp(cxScale(cxMul(z, z), -1)), 2 / Math.sqrt(Math.PI))
    );
  });
}

function fresnelZerosOf(kind: 0 | 1, nt: number): Complex[] {
  return Array.from({ length: nt }, (_, i) => {
    const k = i + 1;
    const p = kind === 0 ? Math.sqrt(4 * k - 1) : 2 * Math.sqrt(k);
    const l = Math.log(Math.PI * p);
    const start = { re: p - l / (Math.PI * Math.PI * p * p * p), im: l / (Math.PI * p) };
    return refineZero(
      start,
      (z) => fresnelCx(z)[kind],
      (z) => {
        const t = cxScale(cxMul(z, z), Math.PI / 2);
        return kind === 0 ? cxCos(t) : cxSin(t);
      }
    );
  });
}

/**
 * First `nt` complex zeros of the Fresnel cosine integral `C` in the first quadrant
 * (`scipy.special.fresnelc_zeros`), by increasing modulus.
 *
 * @param nt - Number of zeros
 *
 * @example
 * fresnelcZeros(1) // [1.7436674862 + 0.3057350636i]
 */
export function fresnelcZeros(nt: number): Complex[] {
  checkCount('fresnelcZeros', nt);
  return fresnelZerosOf(0, nt);
}

/**
 * First `nt` complex zeros of the Fresnel sine integral `S` in the first quadrant
 * (`scipy.special.fresnels_zeros`), by increasing modulus.
 *
 * @param nt - Number of zeros
 *
 * @example
 * fresnelsZeros(1) // [2.0092570118 + 0.2885478973i]
 */
export function fresnelsZeros(nt: number): Complex[] {
  checkCount('fresnelsZeros', nt);
  return fresnelZerosOf(1, nt);
}

/** Result of {@link fresnelZeros}. */
export interface FresnelZeros {
  /** Zeros of the sine integral `S`. */
  zerosSine: Complex[];
  /** Zeros of the cosine integral `C`. */
  zerosCosine: Complex[];
}

/**
 * First `nt` complex zeros of both Fresnel integrals in the first quadrant
 * (`scipy.special.fresnel_zeros`, which returns the tuple `(zeros_sine, zeros_cosine)`).
 *
 * @param nt - Number of zeros
 *
 * @example
 * fresnelZeros(3).zerosSine.length // 3
 */
export function fresnelZeros(nt: number): FresnelZeros {
  checkCount('fresnelZeros', nt);
  return { zerosSine: fresnelZerosOf(1, nt), zerosCosine: fresnelZerosOf(0, nt) };
}

/** Asymptotic series of `f` and `g` (DLMF 7.12.2-3) for `|arg z| <= pi/4` and `|z| >= 5`. */
function fresnelAuxAsymptotic(z: Cx): [f: Cx, g: Cx] {
  const lead = cxDiv({ re: 1 / Math.PI, im: 0 }, z);
  const u = cxDiv({ re: 1, im: 0 }, cxScale(cxMul(z, z), Math.PI / 2));
  const sums: [Cx, Cx] = [
    { re: 0, im: 0 },
    { re: 0, im: 0 },
  ];
  let term: Cx = { re: 1, im: 0 };
  for (let k = 0; k < 40; k++) {
    const sign = k % 4 < 2 ? 1 : -1;
    sums[k % 2] = cxAdd(sums[k % 2], cxScale(term, sign));
    const next = cxScale(cxMul(term, u), k + 0.5);
    if (cxAbs(next) >= cxAbs(term) || cxAbs(next) < 1e-19 * cxAbs(u)) break;
    term = next;
  }
  return [cxMul(lead, sums[0]), cxMul(lead, sums[1])];
}

/**
 * `f` and `g` from `g + i f = (1+i)/2 erfcx(sqrt(pi)/2 (1-i) z)` and
 * `g - i f = (1-i)/2 erfcx(sqrt(pi)/2 (1+i) z)` (DLMF 7.5.8-9), without the cancellation of the
 * definition for a large `z`.
 */
function fresnelAux(z: Cx): [f: Cx, g: Cx] {
  if (Number.isNaN(z.re) || Number.isNaN(z.im)) {
    const nan = { re: NaN, im: NaN };
    return [nan, nan];
  }
  if (z.re === Infinity && z.im === 0) {
    const zero = { re: 0, im: 0 };
    return [zero, zero];
  }
  if (z.re >= 5 && Math.abs(z.im) <= z.re) return fresnelAuxAsymptotic(z);
  const h = Math.sqrt(Math.PI) / 2;
  const plus = cxMul({ re: 0.5, im: 0.5 }, erfcxCx(cxMul({ re: h, im: -h }, z)));
  const minus = cxMul({ re: 0.5, im: -0.5 }, erfcxCx(cxMul({ re: h, im: h }, z)));
  const difference = cxSub(plus, minus);
  return [{ re: difference.im / 2, im: -difference.re / 2 }, cxScale(cxAdd(plus, minus), 0.5)];
}

function auxiliary(name: string, z: number | Complex, index: 0 | 1): number | Complex {
  if (typeof z === 'number') return fresnelAux({ re: z, im: 0 })[index].re;
  if (!isComplex(z)) throw new TypeError(`${name}: z must be a number or Complex, got ${typeof z}`);
  const value = fresnelAux({ re: z.re, im: z.im })[index];
  return new Complex(value.re, value.im);
}

/**
 * Auxiliary Fresnel function
 * `f(z) = (1/2 - S(z)) cos(pi z^2 / 2) - (1/2 - C(z)) sin(pi z^2 / 2)` (Mathematica `FresnelF`,
 * DLMF 7.2.10).
 *
 * @param z - Real or complex argument
 *
 * @example
 * FresnelF(0) // 0.5
 */
export function FresnelF(z: number): number;
export function FresnelF(z: Complex): Complex;
export function FresnelF(z: number | Complex): number | Complex;
export function FresnelF(z: number | Complex): number | Complex {
  return auxiliary('FresnelF', z, 0);
}

/**
 * Auxiliary Fresnel function
 * `g(z) = (1/2 - C(z)) cos(pi z^2 / 2) + (1/2 - S(z)) sin(pi z^2 / 2)` (Mathematica `FresnelG`,
 * DLMF 7.2.11).
 *
 * @param z - Real or complex argument
 *
 * @example
 * FresnelG(0) // 0.5
 */
export function FresnelG(z: number): number;
export function FresnelG(z: Complex): Complex;
export function FresnelG(z: number | Complex): number | Complex;
export function FresnelG(z: number | Complex): number | Complex {
  return auxiliary('FresnelG', z, 1);
}
