/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Real Airy derivatives (`Ai'(x)`, `Bi'(x)`) and full complex Airy / exponentially scaled
 * Airy functions (`airyCx`, `airyeCx`) returning `[Ai, Ai', Bi, Bi']`.
 *
 * Conventions match `scipy.special.airy` and `scipy.special.airye`:
 * - `airye(z) = [exp(zeta)*Ai(z), exp(zeta)*Ai'(z), exp(-|Re(zeta)|)*Bi(z), exp(-|Re(zeta)|)*Bi'(z)]`
 *   where `zeta = (2/3) * z^(3/2)`.
 *
 * @packageDocumentation
 */

import { airyAiScalar, airyBiScalar, airyUCoeffs } from '../airy.js';
import {
  besselIeCx,
  besselICx,
  besselJeCx,
  besselJCx,
  besselKeCx,
  besselKCx,
} from './bessel-complex.js';
import {
  type Cx,
  cxAbs,
  cxAdd,
  cxExp,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxNeg,
  cxScale,
  cxSqrt,
  cxSub,
} from './cx.js';

const AI_0 = 0.355028053887817239260063186004183176398;
const AIP_0 = -0.258819403792806798405183560189203963479;
const SQRT3 = 1.732050807568877293527446341505872366943;
const INV_SQRT3 = 0.577350269189625764509148780501957455648;
const INV_PI = 0.318309886183790671537767526745028724069;
const INV_SQRT_PI = 0.564189583547756286948079451560772585844;
const ONE_THIRD: Cx = { re: 1 / 3, im: 0 };
const NEG_ONE_THIRD: Cx = { re: -1 / 3, im: 0 };
const TWO_THIRDS: Cx = { re: 2 / 3, im: 0 };
const NEG_TWO_THIRDS: Cx = { re: -2 / 3, im: 0 };

// Double-double helpers for accurate real Airy derivative power series on |x| <= 10
function ddTwoSum(a: number, b: number): [number, number] {
  const s = a + b;
  const bb = s - a;
  return [s, a - (s - bb) + (b - bb)];
}

function ddQuickTwoSum(a: number, b: number): [number, number] {
  const s = a + b;
  return [s, b - (s - a)];
}

function ddTwoProd(a: number, b: number): [number, number] {
  const p = a * b;
  const split = 134217729;
  const ca = split * a;
  const ah = ca - (ca - a);
  const al = a - ah;
  const cb = split * b;
  const bh = cb - (cb - b);
  const bl = b - bh;
  return [p, ah * bh - p + ah * bl + al * bh + al * bl];
}

function ddAdd(a: [number, number], b: [number, number]): [number, number] {
  const [s, e] = ddTwoSum(a[0], b[0]);
  const [t, f] = ddTwoSum(a[1], b[1]);
  const [u, g] = ddQuickTwoSum(s, e + t);
  return ddQuickTwoSum(u, g + f);
}

function ddMul(a: [number, number], b: [number, number]): [number, number] {
  const [p, e] = ddTwoProd(a[0], b[0]);
  return ddQuickTwoSum(p, e + a[0] * b[1] + a[1] * b[0]);
}

function ddDivDouble(a: [number, number], b: number): [number, number] {
  const q1 = a[0] / b;
  const [p, e] = ddTwoProd(q1, b);
  const [r, f] = ddTwoSum(a[0], -p);
  const q2 = (r + (f + (a[1] - e))) / b;
  return ddQuickTwoSum(q1, q2);
}

/** Airy derivative asymptotic coefficients v_k (DLMF §9.7.2). */
function airyVCoeffs(): number[] {
  const u = airyUCoeffs();
  const v: number[] = [1];
  for (let k = 1; k < u.length; k++) {
    v.push((-(6 * k + 1) / (6 * k - 1)) * u[k]);
  }
  return v;
}

/** Real Airy derivative series in double-double precision for `|x| <= 10`. */
function airyPrimeSeriesDD(x: number, isBi: boolean): number {
  // f'(x) = sum_{k=1}^inf (3k) * c_k * x^(3k - 1) = (x^2 / 2) * sum_{k=0}^inf ...
  // Better: termF_k = f_k term = x^(3k) / prod_{j=1}^k ((3j-1)(3j)), so
  // f'(x) = sum_{k=1}^inf (x^(3k-1)) / [(3k-1)!_3] -> termFp_1 = x^2 / 2,
  // termFp_{k+1} = termFp_k * x^3 / ((3k) * (3k + 2))!
  // Check k=1: x^2 / 2; k=2: x^5 / (2*3*5) = x^5 / 30 = d/dx (x^6 / (2*3*5*6) = x^6 / 180)! Exact!
  // g(x) = x + x^4/(3*4) + x^7/(3*4*6*7) + ...
  // g'(x) = 1 + x^3/3 + x^6/(3*4*6) + ... -> termGp_0 = 1,
  // termGp_k = termGp_{k-1} * x^3 / ((3k - 2) * (3k))!
  // Check k=1: x^3 / (1*3) = x^3/3; k=2: x^6 / (3 * 4 * 6) = x^6 / 72 = d/dx (x^7 / 504)! Exact!
  const x2 = ddTwoProd(x, x);
  const x3 = ddMul(x2, [x, 0]);
  let fp: [number, number] = [0, 0];
  let gp: [number, number] = [1, 0];
  let termFp: [number, number] = ddDivDouble(x2, 2);
  let termGp: [number, number] = [1, 0];
  fp = ddAdd(fp, termFp);

  for (let k = 1; k <= 300; k++) {
    termFp = ddDivDouble(ddMul(termFp, x3), 3 * k * (3 * k + 2));
    termGp = ddDivDouble(ddMul(termGp, x3), (3 * k - 2) * (3 * k));
    fp = ddAdd(fp, termFp);
    gp = ddAdd(gp, termGp);
    if (
      Math.abs(termFp[0]) < Math.abs(fp[0]) * 1e-33 &&
      Math.abs(termGp[0]) < Math.abs(gp[0]) * 1e-33
    ) {
      break;
    }
  }
  const ai0: [number, number] = [0.3550280538878172, 2.05233632436212e-17];
  const negAip0: [number, number] = [0.2588194037928068, -2.522243111610832e-17];
  const first = ddMul(ai0, fp);
  const second = ddMul(negAip0, gp);
  if (!isBi) {
    const r = ddAdd(first, [-second[0], -second[1]]);
    return r[0] + r[1];
  }
  const sqrt3: [number, number] = [1.7320508075688772, 1.0035084221806903e-16];
  const r = ddMul(sqrt3, ddAdd(first, second));
  return r[0] + r[1];
}

/** Real Airy derivative `Ai'(x)` (`isBi = false`) or `Bi'(x)` (`isBi = true`). */
function airyPrimeRealScalar(x: number, isBi: boolean): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return isBi ? Infinity : 0;
  if (x === -Infinity) return NaN;
  if (Math.abs(x) <= 10) return airyPrimeSeriesDD(x, isBi);
  const v = airyVCoeffs();
  if (x > 0) {
    const xp = Math.pow(x, 0.25);
    const zeta = (2 / 3) * x * Math.sqrt(x);
    let sum = 0;
    let zk = 1;
    let sign = 1;
    const signStep = isBi ? 1 : -1;
    let prev = Infinity;
    for (let k = 0; k < v.length; k++) {
      const t = v[k] / zk;
      if (Math.abs(t) > prev) break;
      prev = Math.abs(t);
      sum += sign * t;
      zk *= zeta;
      sign *= signStep;
    }
    const pref = isBi ? INV_SQRT_PI * xp : -0.5 * INV_SQRT_PI * xp;
    return pref * Math.exp((isBi ? 1 : -1) * zeta) * sum;
  }
  const ax = -x;
  const axp = Math.pow(ax, 0.25);
  const zeta = (2 / 3) * ax * Math.sqrt(ax);
  const theta = zeta - Math.PI / 4;
  let rSum = 0;
  let sSum = 0;
  let prevR = Infinity;
  let prevS = Infinity;
  const half = Math.floor((v.length - 1) / 2);
  for (let k = 0; k <= half; k++) {
    const sgn = k % 2 === 0 ? 1 : -1;
    const rt = (sgn * v[2 * k]) / Math.pow(zeta, 2 * k);
    if (Math.abs(rt) > prevR) break;
    rSum += rt;
    prevR = Math.abs(rt);
  }
  for (let k = 0; k <= half - 1; k++) {
    const sgn = k % 2 === 0 ? 1 : -1;
    const st = (sgn * v[2 * k + 1]) / Math.pow(zeta, 2 * k + 1);
    if (Math.abs(st) > prevS) break;
    sSum += st;
    prevS = Math.abs(st);
  }
  const num = isBi
    ? Math.cos(theta) * rSum + Math.sin(theta) * sSum
    : Math.sin(theta) * rSum - Math.cos(theta) * sSum;
  return INV_SQRT_PI * axp * num;
}

/** Real derivative of the Airy function of the first kind `Ai'(x)`. */
export function airyAiPrimeScalar(x: number): number {
  return airyPrimeRealScalar(x, false);
}

/** Real derivative of the Airy function of the second kind `Bi'(x)`. */
export function airyBiPrimeScalar(x: number): number {
  return airyPrimeRealScalar(x, true);
}

/** Complex Airy power series for small `|z| <= 2.2`, returning `[Ai, Ai', Bi, Bi']`. */
function airySeriesCx(z: Cx): [Cx, Cx, Cx, Cx] {
  const z2 = cxMul(z, z);
  const z3 = cxMul(z2, z);
  let f: Cx = { re: 1, im: 0 };
  let g: Cx = z;
  let fp: Cx = cxScale(z2, 0.5);
  let gp: Cx = { re: 1, im: 0 };

  let termF = f;
  let termG = g;
  let termFp = fp;
  let termGp = gp;

  for (let k = 1; k <= 80; k++) {
    termF = cxScale(cxMul(termF, z3), 1 / ((3 * k - 1) * (3 * k)));
    termG = cxScale(cxMul(termG, z3), 1 / (3 * k * (3 * k + 1)));
    termFp = cxScale(cxMul(termFp, z3), 1 / (3 * k * (3 * k + 2)));
    termGp = cxScale(cxMul(termGp, z3), 1 / ((3 * k - 2) * (3 * k)));
    f = cxAdd(f, termF);
    g = cxAdd(g, termG);
    fp = cxAdd(fp, termFp);
    gp = cxAdd(gp, termGp);
    if (
      cxAbs(termF) <= 1e-16 * Math.max(cxAbs(f), 1e-300) &&
      cxAbs(termG) <= 1e-16 * Math.max(cxAbs(g), 1e-300) &&
      cxAbs(termFp) <= 1e-16 * Math.max(cxAbs(fp), 1e-300) &&
      cxAbs(termGp) <= 1e-16 * Math.max(cxAbs(gp), 1e-300)
    ) {
      break;
    }
  }
  const c1f = cxScale(f, AI_0);
  const c2g = cxScale(g, AIP_0);
  const ai = cxAdd(c1f, c2g);
  const bi = cxScale(cxSub(c1f, c2g), SQRT3);

  const c1fp = cxScale(fp, AI_0);
  const c2gp = cxScale(gp, AIP_0);
  const aip = cxAdd(c1fp, c2gp);
  const bip = cxScale(cxSub(c1fp, c2gp), SQRT3);
  return [ai, aip, bi, bip];
}

/**
 * Complex Airy functions `[Ai(z), Ai'(z), Bi(z), Bi'(z)]` matching `scipy.special.airy`.
 */
export function airyCx(z: Cx): [Cx, Cx, Cx, Cx] {
  if (cxIsNaN(z)) {
    const nan: Cx = { re: NaN, im: NaN };
    return [nan, nan, nan, nan];
  }
  if (z.im === 0) {
    return [
      { re: airyAiScalar(z.re), im: 0 },
      { re: airyAiPrimeScalar(z.re), im: 0 },
      { re: airyBiScalar(z.re), im: 0 },
      { re: airyBiPrimeScalar(z.re), im: 0 },
    ];
  }
  if (!cxIsFinite(z)) {
    const nan: Cx = { re: NaN, im: NaN };
    return [nan, nan, nan, nan];
  }
  if (cxAbs(z) <= 2.2) {
    return airySeriesCx(z);
  }
  if (z.re >= 0) {
    const rz = cxSqrt(z);
    const zeta = cxScale(cxMul(z, rz), 2 / 3);
    const sqrtZOver3 = cxScale(rz, INV_SQRT3);
    const k13 = besselKCx(ONE_THIRD, zeta);
    const k23 = besselKCx(TWO_THIRDS, zeta);
    const i13 = besselICx(ONE_THIRD, zeta);
    const im13 = besselICx(NEG_ONE_THIRD, zeta);
    const i23 = besselICx(TWO_THIRDS, zeta);
    const im23 = besselICx(NEG_TWO_THIRDS, zeta);

    const ai = cxScale(cxMul(sqrtZOver3, k13), INV_PI);
    const aip = cxScale(cxMul(z, k23), -INV_PI * INV_SQRT3);
    const bi = cxMul(sqrtZOver3, cxAdd(im13, i13));
    const bip = cxScale(cxMul(z, cxAdd(im23, i23)), INV_SQRT3);
    return [ai, aip, bi, bip];
  }
  // Re(z) < 0: let w = -z (Re(w) > 0), DLMF §9.6.6 - §9.6.9
  const w = cxNeg(z);
  const rw = cxSqrt(w);
  const zeta = cxScale(cxMul(w, rw), 2 / 3);
  const j13 = besselJCx(ONE_THIRD, zeta);
  const jm13 = besselJCx(NEG_ONE_THIRD, zeta);
  const j23 = besselJCx(TWO_THIRDS, zeta);
  const jm23 = besselJCx(NEG_TWO_THIRDS, zeta);

  const ai = cxScale(cxMul(rw, cxAdd(j13, jm13)), 1 / 3);
  const aip = cxScale(cxMul(w, cxSub(jm23, j23)), -1 / 3);
  const bi = cxScale(cxMul(rw, cxSub(jm13, j13)), INV_SQRT3);
  const bip = cxScale(cxMul(w, cxAdd(j23, jm23)), INV_SQRT3);
  return [ai, aip, bi, bip];
}

/**
 * Exponentially scaled complex Airy functions `[Aie, Aipe, Bie, Bipe]` matching `scipy.special.airye`:
 * - `Aie(z)  = exp(zeta) * Ai(z)`
 * - `Aipe(z) = exp(zeta) * Ai'(z)`
 * - `Bie(z)  = exp(-|Re(zeta)|) * Bi(z)`
 * - `Bipe(z) = exp(-|Re(zeta)|) * Bi'(z)`
 * where `zeta = (2/3) * z^(3/2)`.
 */
export function airyeCx(z: Cx): [Cx, Cx, Cx, Cx] {
  if (cxIsNaN(z) || !cxIsFinite(z)) {
    const nan: Cx = { re: NaN, im: NaN };
    return [nan, nan, nan, nan];
  }
  const rz = cxSqrt(z);
  const zetaZ = cxScale(cxMul(z, rz), 2 / 3);

  if (cxAbs(z) <= 2.2) {
    const [ai, aip, bi, bip] = airySeriesCx(z);
    const expZeta = cxExp(zetaZ);
    const expNegAbsRe = Math.exp(-Math.abs(zetaZ.re));
    return [
      cxMul(expZeta, ai),
      cxMul(expZeta, aip),
      cxScale(bi, expNegAbsRe),
      cxScale(bip, expNegAbsRe),
    ];
  }
  if (z.re >= 0) {
    const sqrtZOver3 = cxScale(rz, INV_SQRT3);
    const ke13 = besselKeCx(ONE_THIRD, zetaZ);
    const ke23 = besselKeCx(TWO_THIRDS, zetaZ);
    const ie13 = besselIeCx(ONE_THIRD, zetaZ);
    const iem13 = besselIeCx(NEG_ONE_THIRD, zetaZ);
    const ie23 = besselIeCx(TWO_THIRDS, zetaZ);
    const iem23 = besselIeCx(NEG_TWO_THIRDS, zetaZ);

    const aie = cxScale(cxMul(sqrtZOver3, ke13), INV_PI);
    const aipe = cxScale(cxMul(z, ke23), -INV_PI * INV_SQRT3);
    const bie = cxMul(sqrtZOver3, cxAdd(iem13, ie13));
    const bipe = cxScale(cxMul(z, cxAdd(iem23, ie23)), INV_SQRT3);
    return [aie, aipe, bie, bipe];
  }
  // Re(z) < 0: w = -z (Re(w) > 0). Since Re(zetaZ) <= 0 everywhere in Re(z) < 0,
  // exp(zetaZ) = exp(-|Re(zetaZ)|) * exp(i * Im(zetaZ)) = exp(-|Im(zetaW)|) * exp(i * Im(zetaZ)).
  const w = cxNeg(z);
  const rw = cxSqrt(w);
  const zetaW = cxScale(cxMul(w, rw), 2 / 3);
  const je13 = besselJeCx(ONE_THIRD, zetaW);
  const jem13 = besselJeCx(NEG_ONE_THIRD, zetaW);
  const je23 = besselJeCx(TWO_THIRDS, zetaW);
  const jem23 = besselJeCx(NEG_TWO_THIRDS, zetaW);

  const phaseAi: Cx = { re: Math.cos(zetaZ.im), im: Math.sin(zetaZ.im) };
  const aie = cxMul(phaseAi, cxScale(cxMul(rw, cxAdd(je13, jem13)), 1 / 3));
  const aipe = cxMul(phaseAi, cxScale(cxMul(w, cxSub(jem23, je23)), -1 / 3));
  const bie = cxScale(cxMul(rw, cxSub(jem13, je13)), INV_SQRT3);
  const bipe = cxScale(cxMul(w, cxAdd(je23, jem23)), INV_SQRT3);
  return [aie, aipe, bie, bipe];
}
