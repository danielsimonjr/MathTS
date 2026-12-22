/**
 * Discrete distribution scalar & multivariate samplers driven by {@link BitGenerator},
 * following NumPy's exact algorithms (`distributions.c`):
 * - `sampleBinomial`: inversion for `np < 30`, BTPE (Kachitvichyanukul & Schmeiser 1988) for `np >= 30`.
 * - `samplePoisson`: multiplicative for `lam < 10`, PTRS (Hörmann 1993) for `lam >= 10`.
 * - `sampleGeometric`: search for `p >= 1/3`, inverse-exponential for `p < 1/3`.
 * - `sampleHypergeometric`: HYP for small draws, HRUA (Stadler / Kachitvichyanukul & Schmeiser) for large.
 * - `sampleLogseries`: Kemp (1981) LS/LK algorithm.
 * - `sampleNegativeBinomial`: Gamma-Poisson mixture (supports arbitrary real `n > 0`).
 * - `sampleZipf`: Devroye (1986) rejection algorithm.
 * - `sampleMultinomial` and `sampleMultivariateHypergeometric`.
 */

import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type BitGenerator } from './bit-generator.js';
import { lemireBoundedUint32, standardGammaScalar, zigguratExponential } from './ziggurat.js';
import { type MultivariateHypergeometricMethod } from './types.js';

function logFactorial(k: number): number {
  return _lgamma(k + 1);
}

// ---------------------------------------------------------------------------
// Binomial (NumPy inversion + BTPE)
// ---------------------------------------------------------------------------

function binomialInversion(bg: BitGenerator, n: number, p: number): number {
  const q = 1 - p;
  const qn = Math.exp(n * Math.log(q));
  const r = p / q;
  const g = r * (n + 1);
  let px = qn;
  let u = bg.nextDouble();
  let x = 0;
  while (u > px) {
    x++;
    if (x > 110) {
      // Restart to avoid accumulated floating-point drift in the tail
      u = bg.nextDouble();
      px = qn;
      x = 0;
      continue;
    }
    u -= px;
    px = (g / x - r) * px;
  }
  return x;
}

function binomialBtpe(bg: BitGenerator, n: number, p: number): number {
  const r = p < 0.5 ? p : 1 - p;
  const q = 1 - r;
  const fm = n * r + r;
  const m = Math.floor(fm);
  const p1 = Math.floor(2.195 * Math.sqrt(n * r * q) - 4.6 * q) + 0.5;
  const xm = m + 0.5;
  const xl = xm - p1;
  const xr = xm + p1;
  const c = 0.134 + 20.5 / (15.3 + m);
  let a = (fm - xl) / (fm - xl * r);
  const laml = a * (1 + a / 2);
  a = (xr - fm) / (xr * q);
  const lamr = a * (1 + a / 2);
  const p2 = p1 * (1 + 2 * c);
  const p3 = p2 + c / laml;
  const p4 = p3 + c / lamr;

  const nrq = n * r * q;
  let y = 0;

  for (;;) {
    let v = bg.nextDouble();
    const u = bg.nextDouble() * p4;
    if (u <= p1) {
      y = Math.floor(xm - p1 * v + u);
      break;
    }
    if (u <= p2) {
      const x = xl + (u - p1) / c;
      v = v * c + 1 - Math.abs(m - x + 0.5) / p1;
      if (v > 1) continue;
      y = Math.floor(x);
    } else if (u <= p3) {
      y = Math.floor(xl + Math.log(v) / laml);
      if (y < 0) continue;
      v = v * (u - p2) * laml;
    } else {
      y = Math.floor(xr - Math.log(v) / lamr);
      if (y > n) continue;
      v = v * (u - p3) * lamr;
    }

    const k = Math.abs(y - m);
    if (k <= 20 || k >= nrq / 2 - 1) {
      const s = r / q;
      const g = s * (n + 1);
      let f = 1;
      if (m < y) {
        for (let i = m + 1; i <= y; i++) f *= g / i - s;
      } else if (m > y) {
        for (let i = y + 1; i <= m; i++) f /= g / i - s;
      }
      if (v <= f) break;
    } else {
      const amaxp = (k / nrq) * ((k * (k / 3 + 0.625) + 1 / 6) / nrq + 0.5);
      const ynorm = -(k * k) / (2 * nrq);
      const lv = Math.log(v);
      if (lv < ynorm - amaxp) break;
      if (lv <= ynorm + amaxp) {
        const x1 = y + 1;
        const f1 = m + 1;
        const z = n + 1 - m;
        const w = n - y + 1;
        const x2 = x1 * x1;
        const f2 = f1 * f1;
        const z2 = z * z;
        const w2 = w * w;
        const rhs =
          xm * Math.log(f1 / x1) +
          (n - m + 0.5) * Math.log(z / w) +
          (y - m) * Math.log((w * r) / (x1 * q)) +
          (13860 - (462 - (132 - (99 - 140 / f2) / f2) / f2) / f2) / f1 / 166320 +
          (13860 - (462 - (132 - (99 - 140 / z2) / z2) / z2) / z2) / z / 166320 +
          (13860 - (462 - (132 - (99 - 140 / x2) / x2) / x2) / x2) / x1 / 166320 +
          (13860 - (462 - (132 - (99 - 140 / w2) / w2) / w2) / w2) / w / 166320;
        if (lv <= rhs) break;
      }
    }
  }

  return p > 0.5 ? n - y : y;
}

/** Draw one `Binomial(n, p)` variate (`n >= 0` integer, `0 <= p <= 1`). */
export function sampleBinomial(bg: BitGenerator, n: number, p: number): number {
  if (n === 0 || p === 0) return 0;
  if (p === 1) return n;
  const q = p <= 0.5 ? p : 1 - p;
  if (n * q < 30) {
    const k = binomialInversion(bg, n, q);
    return p <= 0.5 ? k : n - k;
  }
  return binomialBtpe(bg, n, p);
}

// ---------------------------------------------------------------------------
// Poisson (NumPy mult for lam < 10, Hörmann PTRS for lam >= 10)
// ---------------------------------------------------------------------------

function poissonMult(bg: BitGenerator, lam: number): number {
  const enlam = Math.exp(-lam);
  let x = 0;
  let prod = 1;
  for (;;) {
    prod *= bg.nextDouble();
    if (prod > enlam) {
      x += 1;
    } else {
      return x;
    }
  }
}

function poissonPtrs(bg: BitGenerator, lam: number): number {
  const slam = Math.sqrt(lam);
  const loglam = Math.log(lam);
  const b = 0.931 + 2.53 * slam;
  const a = -0.059 + 0.02483 * b;
  const invalpha = 1.1239 + 1.1328 / (b - 3.4);
  const vr = 0.9277 - 3.6224 / (b - 2);

  for (;;) {
    const u = bg.nextDouble() - 0.5;
    const v = bg.nextDouble();
    const us = 0.5 - Math.abs(u);
    const k = Math.floor(((2 * a) / us + b) * u + lam + 0.43);
    if (us >= 0.07 && v <= vr) {
      return k;
    }
    if (k < 0 || (us < 0.013 && v > us)) {
      continue;
    }
    if (
      Math.log(v) + Math.log(invalpha) - Math.log(a / (us * us) + b) <=
      -lam + k * loglam - logFactorial(k)
    ) {
      return k;
    }
  }
}

/** Draw one `Poisson(lam)` variate (`lam >= 0`). */
export function samplePoisson(bg: BitGenerator, lam: number): number {
  if (lam === 0) return 0;
  if (lam >= 10) return poissonPtrs(bg, lam);
  return poissonMult(bg, lam);
}

// ---------------------------------------------------------------------------
// Geometric (support {1, 2, ...}, NumPy convention)
// ---------------------------------------------------------------------------

/** Draw one `Geometric(p)` variate in `{1, 2, ...}` (`0 < p <= 1`). */
export function sampleGeometric(bg: BitGenerator, p: number): number {
  if (p === 1) return 1;
  if (p >= 1 / 3) {
    // Direct search (NumPy random_geometric_search)
    const q = 1 - p;
    let x = 1;
    let sum = p;
    let prod = p;
    const u = bg.nextDouble();
    while (u > sum) {
      prod *= q;
      sum += prod;
      x++;
    }
    return x;
  }
  // Inverse exponential transform (NumPy random_geometric_inversion)
  return Math.ceil(-zigguratExponential(bg) / Math.log1p(-p));
}

// ---------------------------------------------------------------------------
// Hypergeometric (NumPy HYP + HRUA, convention (ngood, nbad, nsample))
// ---------------------------------------------------------------------------

function hypergeometricHyp(bg: BitGenerator, good: number, bad: number, sample: number): number {
  const d1 = bad + good - sample;
  const d2 = Math.min(bad, good);
  let y = d2;
  let k = sample;
  while (y > 0) {
    const u = bg.nextDouble();
    y -= Math.floor(u + y / (d1 + k));
    k--;
    if (k === 0) break;
  }
  const z = d2 - y;
  return good > bad ? sample - z : z;
}

const D1_HRUA = 1.7155277699214135;
const D2_HRUA = 0.8989161620588988;

function hypergeometricHrua(bg: BitGenerator, good: number, bad: number, sample: number): number {
  const mingoodbad = Math.min(good, bad);
  const maxgoodbad = Math.max(good, bad);
  const popsize = good + bad;
  const m = Math.min(sample, popsize - sample);
  const d4 = mingoodbad / popsize;
  const d5 = 1 - d4;
  const d6 = m * d4 + 0.5;
  const d7 = Math.sqrt(((popsize - m) * sample * d4 * d5) / (popsize - 1) + 0.5);
  const d8 = D1_HRUA * d7 + D2_HRUA;
  const d9 = Math.floor(((m + 1) * (mingoodbad + 1)) / (popsize + 2));
  const d10 =
    logFactorial(d9) +
    logFactorial(mingoodbad - d9) +
    logFactorial(m - d9) +
    logFactorial(maxgoodbad - m + d9);
  const d11 = Math.min(Math.min(m, mingoodbad) + 1, Math.floor(d6 + 16 * d7));

  let z = 0;
  for (;;) {
    const x = bg.nextDouble();
    const y = bg.nextDouble();
    const w = d6 + (d8 * (y - 0.5)) / x;
    if (w < 0 || w >= d11) continue;
    z = Math.floor(w);
    const t =
      d10 -
      (logFactorial(z) +
        logFactorial(mingoodbad - z) +
        logFactorial(m - z) +
        logFactorial(maxgoodbad - m + z));
    if (x * (4 - x) - 3 <= t) break;
    if (x * (x - t) >= 1) continue;
    if (2 * Math.log(x) <= t) break;
  }

  if (good > bad) z = m - z;
  return m < sample ? good - z : z;
}

/**
 * Draw one `Hypergeometric(ngood, nbad, nsample)` variate following NumPy's parameter convention.
 */
export function sampleHypergeometric(
  bg: BitGenerator,
  ngood: number,
  nbad: number,
  nsample: number
): number {
  if (nsample === 0 || ngood === 0) return 0;
  if (nbad === 0) return nsample;
  if (nsample === ngood + nbad) return ngood;
  if (nsample > 10 && ngood + nbad - nsample > 10) {
    return hypergeometricHrua(bg, ngood, nbad, nsample);
  }
  return hypergeometricHyp(bg, ngood, nbad, nsample);
}

// ---------------------------------------------------------------------------
// Logseries (Kemp 1981 LS/LK algorithm, matching NumPy random_logseries)
// ---------------------------------------------------------------------------

/** Draw one `Logseries(p)` variate in `{1, 2, ...}` (`0 < p < 1`). */
export function sampleLogseries(bg: BitGenerator, p: number): number {
  const r = Math.log1p(-p);
  for (;;) {
    const v = bg.nextDouble();
    if (v >= p) return 1;
    const u = bg.nextDouble();
    const q = -Math.expm1(r * u);
    if (v <= q * q) {
      const result = Math.floor(1 + Math.log(v) / Math.log(q));
      if (Number.isFinite(result) && result >= 1) {
        return result;
      }
      continue;
    }
    if (v >= q) return 1;
    return 2;
  }
}

// ---------------------------------------------------------------------------
// Negative Binomial (Gamma-Poisson mixture, real n > 0, 0 < p <= 1)
// ---------------------------------------------------------------------------

/**
 * Draw one `NegativeBinomial(n, p)` variate (number of failures before `n` successes),
 * matching NumPy's Gamma-Poisson mixture (accepts arbitrary real `n > 0`).
 */
export function sampleNegativeBinomial(bg: BitGenerator, n: number, p: number): number {
  if (p === 1) return 0;
  const y = standardGammaScalar(bg, n) * ((1 - p) / p);
  return samplePoisson(bg, y);
}

// ---------------------------------------------------------------------------
// Zipf (Devroye 1986 rejection algorithm, matching NumPy random_zipf)
// ---------------------------------------------------------------------------

/** Draw one `Zipf(a)` variate in `{1, 2, ...}` (`a > 1`). */
export function sampleZipf(bg: BitGenerator, a: number): number {
  const am1 = a - 1;
  const b = Math.pow(2, am1);
  for (;;) {
    const u = 1 - bg.nextDouble();
    const v = bg.nextDouble();
    if (u <= 0) continue;
    const x = Math.floor(Math.pow(u, -1 / am1));
    if (!Number.isSafeInteger(x) || x < 1) continue;
    const t = Math.pow(1 + 1 / x, am1);
    if ((v * x * (t - 1)) / (b - 1) <= t / b) {
      return x;
    }
  }
}

// ---------------------------------------------------------------------------
// Multinomial & Multivariate Hypergeometric
// ---------------------------------------------------------------------------

/** Draw one length-`k` vector from `Multinomial(n, pvals)` via conditional binomials. */
export function sampleMultinomial(bg: BitGenerator, n: number, pvals: readonly number[]): number[] {
  const k = pvals.length;
  const out = new Array<number>(k).fill(0);
  if (n === 0 || k === 0) return out;
  let remN = n;
  let remP = 1;
  for (let i = 0; i < k - 1; i++) {
    const pi = pvals[i];
    if (remN === 0) break;
    if (pi > 0 && remP > 0) {
      const prob = Math.min(1, pi / remP);
      const draw = sampleBinomial(bg, remN, prob);
      out[i] = draw;
      remN -= draw;
      remP -= pi;
    }
  }
  out[k - 1] = remN;
  return out;
}

/**
 * Draw one length-`k` vector from `MultivariateHypergeometric(colors, nsample)` using either
 * `'marginals'` (sequential conditional hypergeometric draws) or `'count'` (urn draw without replacement).
 */
export function sampleMultivariateHypergeometric(
  bg: BitGenerator,
  colors: readonly number[],
  nsample: number,
  totalColors: number,
  method: MultivariateHypergeometricMethod
): number[] {
  const k = colors.length;
  const out = new Array<number>(k).fill(0);
  if (nsample === 0 || k === 0) return out;
  if (nsample === totalColors) {
    for (let i = 0; i < k; i++) out[i] = colors[i];
    return out;
  }

  if (method === 'count' && totalColors <= 1_000_000) {
    // Urn sampling without replacement via partial Fisher-Yates over color indices
    const urn = new Int32Array(totalColors);
    let pos = 0;
    for (let c = 0; c < k; c++) {
      const cnt = colors[c];
      for (let j = 0; j < cnt; j++) urn[pos++] = c;
    }
    const drawCount = Math.min(nsample, totalColors - nsample);
    const complement = nsample > totalColors - nsample;
    for (let i = 0; i < drawCount; i++) {
      const j = i + lemireBoundedUint32(bg, totalColors - i - 1);
      const tmp = urn[i];
      urn[i] = urn[j];
      urn[j] = tmp;
    }
    if (!complement) {
      for (let i = 0; i < drawCount; i++) out[urn[i]]++;
    } else {
      for (let c = 0; c < k; c++) out[c] = colors[c];
      for (let i = 0; i < drawCount; i++) out[urn[i]]--;
    }
    return out;
  }

  // 'marginals' method (exact for arbitrarily large totalColors)
  let remTotal = totalColors;
  let remSample = nsample;
  for (let i = 0; i < k - 1; i++) {
    const good = colors[i];
    const bad = remTotal - good;
    if (remSample === 0) break;
    if (good > 0) {
      const draw = sampleHypergeometric(bg, good, bad, remSample);
      out[i] = draw;
      remSample -= draw;
    }
    remTotal = bad;
  }
  out[k - 1] = remSample;
  return out;
}
