/**
 * Frequency-domain analysis and stability margins for LTI systems:
 * `freqs`, `freqresp`, `dfreqresp`, `bode`, `dbode`, `allmargin`, and `margin`.
 *
 * @packageDocumentation
 */

import type {
  AllMarginResult,
  BodeResult,
  ControlVectorInput,
  FreqRespResult,
  MarginResult,
} from './types.js';
import {
  cAbs,
  cArg,
  ctrlPolyAdd,
  ctrlPolyMul,
  polyRootsReal,
  ctrlPolyScale,
  ctrlPolySub,
  toFiniteVector,
  trimPoly,
} from './linalg-helpers.js';
import { evalRationalComplex } from './kernels-analysis.js';
import {
  dfreqrespSsRaw,
  dfreqrespTfRaw,
  dfreqrespZpkRaw,
  freqRespToBode,
  freqrespSsRaw,
  freqrespZpkRaw,
  freqsRaw,
} from './kernels-response.js';
import {
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  toLtiModel,
} from './models.js';
import { feedback } from './interconnect.js';

/**
 * Evaluate the continuous-time frequency response `H(jw) = B(jw) / A(jw)` of an
 * analog transfer function, matching `scipy.signal.freqs`.
 *
 * Polynomial coefficients `b` and `a` are ordered highest power of `s` first.
 *
 * @param b - Numerator polynomial coefficients
 * @param a - Denominator polynomial coefficients
 * @param worN - Number of log-spaced frequencies (default `200`) or explicit frequency array (`rad/s`)
 * @returns `{ w, H }` frequencies (`rad/s`) and complex responses
 *
 * @example
 * freqs([1], [1, 1], [0, 1, 10]);
 */
export function controlFreqs(
  b: ControlVectorInput,
  a: ControlVectorInput,
  worN?: number | ControlVectorInput
): FreqRespResult {
  const bVec = trimPoly(toFiniteVector(b, 'freqs'));
  const aVec = trimPoly(toFiniteVector(a, 'freqs'));
  if (aVec.length === 0 || aVec[0] === 0) {
    throw new RangeError('freqs: denominator leading coefficient must be non-zero');
  }
  const zeros = bVec.length === 1 && bVec[0] === 0 ? [] : polyRootsReal(bVec);
  const poles = polyRootsReal(aVec);
  return freqsRaw(bVec, aVec, worN, zeros, poles);
}

/**
 * Compute the continuous-time complex frequency response `H(jw)` of a SISO LTI system,
 * matching `scipy.signal.freqresp`.
 *
 * Throws `RangeError` if the system is discrete-time or not SISO.
 *
 * @param system - Continuous LTI model, `{ A, B, C, D }`, or tuple `(num, den)` / `(z, p, k)` / `(A, B, C, D)`
 * @param w - Optional frequency array (`rad/s`)
 * @param n - Number of log-spaced frequencies when `w` is omitted (default `10000`)
 * @returns `{ w, H }` frequencies (`rad/s`) and complex responses
 *
 * @example
 * freqresp(lti([1], [1, 1]), [0.1, 1, 10]);
 */
export function freqresp(system: LtiModelInput, w?: ControlVectorInput, n = 10000): FreqRespResult {
  const model = toLtiModel(system, 'continuous', 'freqresp');
  if (!model.isSiso) {
    throw new RangeError('freqresp: requires a SISO (single-input, single-output) system');
  }
  if (model instanceof TransferFunctionModel) {
    return freqsRaw(model.num, model.den, w ?? n, model.zeros(), model.poles());
  }
  if (model instanceof ZerosPolesGainModel) {
    return freqrespZpkRaw(model.zerosList, model.polesList, model.gain, w, n);
  }
  return freqrespSsRaw(model, w, n);
}

/**
 * Compute the discrete-time complex frequency response `H(e^{jw})` of a SISO DLTI system,
 * matching `scipy.signal.dfreqresp`.
 *
 * Frequencies `w` are in `radians/sample` (default linearly spaced on `[0, pi)` or `[0, 2*pi)` if `whole = true`).
 * Throws `RangeError` if the system is continuous-time or not SISO.
 *
 * @param system - Discrete LTI model or discrete tuple `(..., dt)`
 * @param w - Optional frequency array (`rad/sample`)
 * @param n - Number of frequency points when `w` is omitted (default `10000`)
 * @param whole - If `true`, span `[0, 2*pi)` instead of `[0, pi)` (default `false`)
 * @returns `{ w, H }` frequencies (`rad/sample`) and complex responses
 *
 * @example
 * dfreqresp(dlti([0.5], [1, -0.5], { dt: 0.1 }), [0.1, 0.5, 1.0]);
 */
export function dfreqresp(
  system: LtiModelInput,
  w?: ControlVectorInput,
  n = 10000,
  whole = false
): FreqRespResult {
  const model = toLtiModel(system, 'discrete', 'dfreqresp');
  if (!model.isSiso) {
    throw new RangeError('dfreqresp: requires a SISO (single-input, single-output) system');
  }
  if (model instanceof TransferFunctionModel) {
    return dfreqrespTfRaw(model.num, model.den, w, n, whole);
  }
  if (model instanceof ZerosPolesGainModel) {
    return dfreqrespZpkRaw(model.zerosList, model.polesList, model.gain, w, n, whole);
  }
  return dfreqrespSsRaw(model, w, n, whole);
}

/**
 * Compute Bode magnitude (dB) and unwrapped phase (deg) of an LTI system,
 * matching `scipy.signal.bode` (continuous) and MATLAB `bode` (continuous & discrete).
 *
 * For continuous systems, `w` is in `rad/s`. For discrete systems passed to `bode`,
 * `w` is also in `rad/s` (evaluated at `z = exp(j w dt)`). Use {@link dbode} for SciPy's
 * discrete convention where input `w` is in `rad/sample`.
 *
 * @param system - LTI model, `{ A, B, C, D }`, or tuple
 * @param w - Optional frequency vector (`rad/s`)
 * @param n - Number of frequency points when `w` is omitted (default `100`)
 * @returns `{ w, mag, phase }` (`w` in rad/s, `mag` in dB, `phase` in degrees)
 *
 * @example
 * bode(tf([1], [1, 1]), [0.1, 1, 10]);
 */
export function bode(system: LtiModelInput, w?: ControlVectorInput, n = 100): BodeResult {
  const model = toLtiModel(system, 'any', 'bode');
  if (!model.isSiso) {
    throw new RangeError('bode: requires a SISO (single-input, single-output) system');
  }
  return model.bode(w, n);
}

/**
 * Compute Bode magnitude (dB) and unwrapped phase (deg) of a discrete-time LTI system,
 * matching `scipy.signal.dbode`.
 *
 * Following SciPy, input `w` is in `rad/sample` (if given), and returned `w` is in
 * `rad/s` (`w_rad_per_sample / dt`). Throws `RangeError` for continuous-time systems.
 *
 * @param system - Discrete LTI model or discrete tuple `(..., dt)`
 * @param w - Optional frequency array (`rad/sample`)
 * @param n - Number of frequency points when `w` is omitted (default `100`)
 * @returns `{ w, mag, phase }` (`w` in rad/s, `mag` in dB, `phase` in degrees)
 *
 * @example
 * dbode(dlti([0.5], [1, -0.5], { dt: 0.1 }), [0.1, 0.5, 1.0]);
 */
export function dbode(system: LtiModelInput, w?: ControlVectorInput, n = 100): BodeResult {
  const model = toLtiModel(system, 'discrete', 'dbode');
  if (!model.isSiso) {
    throw new RangeError('dbode: requires a SISO (single-input, single-output) system');
  }
  const fr = dfreqresp(model, w, n, false);
  const wRadPerSec = fr.w.map((omega) => omega / model.dt);
  return freqRespToBode(wRadPerSec, fr.H);
}

// ---------------------------------------------------------------------------
// Stability margins: allmargin and margin (exact polynomial crossover solver)
// ---------------------------------------------------------------------------

/**
 * Split a descending-power real polynomial `P(s)` evaluated at `s = j w` into
 * `P(j w) = R(u) + j w I(u)` where `u = w^2`, returning descending-power polynomials `R(u)` and `I(u)`.
 */
function splitEvenOddInW2(p: readonly number[]): { realPart: number[]; imagOverW: number[] } {
  const deg = p.length - 1;
  const maxEven = Math.floor(deg / 2);
  const maxOdd = deg >= 1 ? Math.floor((deg - 1) / 2) : -1;
  const reDesc = new Array<number>(maxEven + 1).fill(0);
  const imDesc = maxOdd >= 0 ? new Array<number>(maxOdd + 1).fill(0) : [0];

  for (let i = 0; i < p.length; i++) {
    const power = deg - i;
    const c = p[i];
    if (power % 2 === 0) {
      const k = power / 2; // s^(2k) = (-1)^k u^k
      const sign = k % 2 === 0 ? 1 : -1;
      reDesc[maxEven - k] = sign * c;
    } else {
      const k = (power - 1) / 2; // s^(2k+1) = j w (-1)^k u^k
      const sign = k % 2 === 0 ? 1 : -1;
      imDesc[maxOdd - k] = sign * c;
    }
  }
  return { realPart: trimPoly(reDesc), imagOverW: trimPoly(imDesc) };
}

/** Multiply polynomial `p(u)` by `u` (shift left by one power). */
function polyMulByU(p: readonly number[]): number[] {
  if (p.length === 1 && p[0] === 0) return [0];
  return [...p, 0];
}

/** Extract positive real roots `w = sqrt(u)` from a real polynomial in `u = w^2`. */
function positiveSqrtRoots(polyInU: readonly number[]): number[] {
  const trimmed = trimPoly(polyInU);
  if (trimmed.length <= 1) return [];
  const roots = polyRootsReal(trimmed);
  const freqs: number[] = [];
  for (const r of roots) {
    if (r.re > 1e-14 && Math.abs(r.im) <= 1e-7 * Math.max(1, r.re)) {
      freqs.push(Math.sqrt(r.re));
    }
  }
  freqs.sort((a, b) => a - b);
  const unique: number[] = [];
  for (const w of freqs) {
    if (unique.length === 0 || Math.abs(w - unique[unique.length - 1]) > 1e-9 * Math.max(1, w)) {
      unique.push(w);
    }
  }
  return unique;
}

/** Transform discrete `N(z)/D(z)` into continuous `w`-plane `Nw(s)/Dw(s)` via `z = (1 + s)/(1 - s)`. */
function bilinearToWPlane(
  num: readonly number[],
  den: readonly number[]
): { numW: number[]; denW: number[] } {
  const d = Math.max(num.length - 1, den.length - 1);
  // Precompute powers of (1 + s) and (1 - s) in descending powers of s: [1, 1] and [-1, 1].
  const powPlus: number[][] = [[1]];
  const powMinus: number[][] = [[1]];
  for (let k = 1; k <= d; k++) {
    powPlus.push(ctrlPolyMul(powPlus[k - 1], [1, 1]));
    powMinus.push(ctrlPolyMul(powMinus[k - 1], [-1, 1]));
  }
  const transform = (poly: readonly number[]): number[] => {
    const pDeg = poly.length - 1;
    let acc: number[] = [0];
    for (let i = 0; i < poly.length; i++) {
      const k = pDeg - i; // z^k -> (1+s)^k (1-s)^(d-k)
      const c = poly[i];
      if (c === 0) continue;
      const term = ctrlPolyScale(ctrlPolyMul(powPlus[k], powMinus[d - k]), c);
      acc = ctrlPolyAdd(acc, term);
    }
    return trimPoly(acc);
  };
  return { numW: transform(num), denW: transform(den) };
}

/** Compute closed-loop stability of unity negative feedback `L / (1 + L)`. */
function isUnityClosedLoopStable(
  model: TransferFunctionModel | StateSpaceModel | ZerosPolesGainModel
): boolean {
  try {
    const cl = feedback(model, 1, -1);
    const poles = cl.poles();
    if (model.isContinuous) {
      return poles.every((p) => p.re < -1e-11);
    }
    return poles.every((p) => cAbs(p) < 1 - 1e-11);
  } catch {
    return false;
  }
}

/** Wrap a phase angle in degrees into `(-180, 180]` and compute MATLAB phase margin `PM` in `(-180, 180]`. */
function phaseMarginFromResponse(re: number, im: number): number {
  const argDeg = (cArg({ re, im }) * 180) / Math.PI; // in (-180, 180]
  // Phase margin = (argDeg + 180) wrapped to (-180, 180] (note: -180° -> 0°, -135° -> +45°, +150° (-210°) -> -30°).
  let pm = argDeg + 180;
  while (pm > 180) pm -= 360;
  while (pm <= -180) pm += 360;
  return pm === 0 ? 0 : pm;
}

/**
 * Compute all gain margins, phase margins, delay margins, and crossover frequencies
 * of a SISO open-loop LTI system, matching MATLAB `allmargin(sys)`.
 *
 * Uses exact algebraic polynomial equations in `w^2` (continuous) and in the bilinear
 * `w`-plane `v^2 = tan^2(w dt / 2)` (discrete) so all crossover frequencies are found
 * to near machine precision without coarse frequency-grid bias.
 *
 * @param system - SISO continuous or discrete LTI model
 * @returns Stability margins ({@link AllMarginResult}) with linear `gainMargin`, `gmFrequency`, `phaseMargin` (deg),
 *   `pmFrequency`, `delayMargin`, `dmFrequency`, and `stable`
 *
 * @example
 * allmargin(tf([1], [1, 3, 3, 1])); // gainMargin = [8], gmFrequency = [sqrt(3)]
 */
export function allmargin(system: LtiModelInput): AllMarginResult {
  const model = toLtiModel(system, 'any', 'allmargin');
  if (!model.isSiso) {
    throw new RangeError('allmargin: requires a SISO (single-input, single-output) system');
  }
  const tfModel = model.toTf();
  const isDiscrete = tfModel.isDiscrete;
  const dt = tfModel.dt;
  const stable = isUnityClosedLoopStable(tfModel);

  const { numW, denW } = isDiscrete
    ? bilinearToWPlane(tfModel.num, tfModel.den)
    : { numW: tfModel.num.slice(), denW: tfModel.den.slice() };

  const evalL = (wRadPerSec: number) => {
    if (!isDiscrete) {
      return evalRationalComplex(tfModel.num, tfModel.den, { re: 0, im: wRadPerSec });
    }
    const theta = wRadPerSec * dt;
    return evalRationalComplex(tfModel.num, tfModel.den, {
      re: Math.cos(theta),
      im: Math.sin(theta),
    });
  };

  const nSplit = splitEvenOddInW2(numW);
  const dSplit = splitEvenOddInW2(denW);

  // 1. Gain crossovers: |N(jv)|^2 - |D(jv)|^2 = 0
  const nMag2 = ctrlPolyAdd(
    ctrlPolyMul(nSplit.realPart, nSplit.realPart),
    polyMulByU(ctrlPolyMul(nSplit.imagOverW, nSplit.imagOverW))
  );
  const dMag2 = ctrlPolyAdd(
    ctrlPolyMul(dSplit.realPart, dSplit.realPart),
    polyMulByU(ctrlPolyMul(dSplit.imagOverW, dSplit.imagOverW))
  );
  const gainPoly = ctrlPolySub(nMag2, dMag2);
  const vGainRoots = positiveSqrtRoots(gainPoly);

  const pmFrequency: number[] = [];
  const phaseMargin: number[] = [];
  const delayMargin: number[] = [];
  const dmFrequency: number[] = [];

  for (const v of vGainRoots) {
    const w = isDiscrete ? (2 * Math.atan(v)) / dt : v;
    const h = evalL(w);
    const mag = cAbs(h);
    if (!Number.isFinite(mag) || Math.abs(mag - 1) > 1e-5) continue;
    const pm = phaseMarginFromResponse(h.re, h.im);
    pmFrequency.push(w);
    phaseMargin.push(pm);
    const pmRad = (pm * Math.PI) / 180;
    const posPhaseRad = pmRad >= 0 ? pmRad : pmRad + 2 * Math.PI;
    const dm = isDiscrete ? posPhaseRad / (w * dt) : posPhaseRad / w;
    delayMargin.push(dm);
    dmFrequency.push(w);
  }

  // Also check discrete Nyquist endpoint w = pi / dt for gain crossover.
  if (isDiscrete) {
    const wNyq = Math.PI / dt;
    const hNyq = evalL(wNyq);
    if (Math.abs(cAbs(hNyq) - 1) <= 1e-8) {
      const pm = phaseMarginFromResponse(hNyq.re, hNyq.im);
      pmFrequency.push(wNyq);
      phaseMargin.push(pm);
      const pmRad = (pm * Math.PI) / 180;
      const posPhaseRad = pmRad >= 0 ? pmRad : pmRad + 2 * Math.PI;
      delayMargin.push(posPhaseRad / Math.PI);
      dmFrequency.push(wNyq);
    }
  }

  // 2. Phase crossovers: Im(N(jv) * conj(D(jv))) / v = I_N*R_D - R_N*I_D = 0 with Re < 0
  const phasePoly = ctrlPolySub(
    ctrlPolyMul(nSplit.imagOverW, dSplit.realPart),
    ctrlPolyMul(nSplit.realPart, dSplit.imagOverW)
  );
  const vPhaseRoots = positiveSqrtRoots(phasePoly);

  const gmFrequency: number[] = [];
  const gainMargin: number[] = [];

  // Constant negative real gain (phasePoly === 0 everywhere, L(0) < 0): crossover at w = 0.
  if (phasePoly.length === 1 && phasePoly[0] === 0) {
    const h0 = evalL(0);
    if (Number.isFinite(h0.re) && h0.re < 0 && Math.abs(h0.im) < 1e-12) {
      gmFrequency.push(0);
      gainMargin.push(-1 / h0.re);
    }
  } else {
    for (const v of vPhaseRoots) {
      const w = isDiscrete ? (2 * Math.atan(v)) / dt : v;
      const h = evalL(w);
      if (
        Number.isFinite(h.re) &&
        h.re < 0 &&
        Math.abs(h.im) <= 1e-6 * Math.max(1, Math.abs(h.re))
      ) {
        gmFrequency.push(w);
        gainMargin.push(-1 / h.re);
      }
    }
    // Check discrete Nyquist endpoint z = -1 (w = pi / dt) where Im(L(-1)) = 0 automatically.
    if (isDiscrete) {
      const wNyq = Math.PI / dt;
      const hNyq = evalL(wNyq);
      if (
        Number.isFinite(hNyq.re) &&
        hNyq.re < 0 &&
        Math.abs(hNyq.im) <= 1e-9 * Math.max(1, Math.abs(hNyq.re))
      ) {
        gmFrequency.push(wNyq);
        gainMargin.push(-1 / hNyq.re);
      }
    }
  }

  return {
    gainMargin,
    gmFrequency,
    phaseMargin,
    pmFrequency,
    delayMargin,
    dmFrequency,
    stable,
  };
}

/**
 * Compute minimum gain margin, phase margin, and crossover frequencies of a SISO
 * open-loop LTI system, matching MATLAB `margin(sys)`.
 *
 * When no phase crossover exists, `gm = Infinity`, `gmDb = Infinity`, `wcg = NaN`.
 * When no gain crossover exists, `pm = Infinity`, `wcp = NaN`.
 *
 * @param system - SISO continuous or discrete LTI model
 * @returns Minimum stability margins ({@link MarginResult}): `{ gm, gmDb, pm, wcg, wcp, stable }`
 *
 * @example
 * margin(tf([1], [1, 3, 3, 1])); // gm = 8, gmDb ≈ 18.06 dB, wcg = sqrt(3)
 */
export function margin(system: LtiModelInput): MarginResult {
  const all = allmargin(system);

  let gm = Number.POSITIVE_INFINITY;
  let wcg = Number.NaN;
  if (all.gainMargin.length > 0) {
    // Choose the gain margin closest to unity in log space (smallest |log(gm)|), matching MATLAB `margin`.
    let bestIdx = 0;
    let bestScore = Math.abs(Math.log(all.gainMargin[0]));
    for (let i = 1; i < all.gainMargin.length; i++) {
      const score = Math.abs(Math.log(all.gainMargin[i]));
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    gm = all.gainMargin[bestIdx];
    wcg = all.gmFrequency[bestIdx];
  }

  let pm = Number.POSITIVE_INFINITY;
  let wcp = Number.NaN;
  if (all.phaseMargin.length > 0) {
    // Choose the phase margin with smallest absolute value (matching MATLAB `margin`).
    let bestIdx = 0;
    let bestScore = Math.abs(all.phaseMargin[0]);
    for (let i = 1; i < all.phaseMargin.length; i++) {
      const score = Math.abs(all.phaseMargin[i]);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    pm = all.phaseMargin[bestIdx];
    wcp = all.pmFrequency[bestIdx];
  }

  return {
    gm,
    gmDb: gm === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : 20 * Math.log10(gm),
    pm,
    wcg,
    wcp,
    stable: all.stable,
  };
}
