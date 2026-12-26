/**
 * Extra window functions (`scipy.signal.windows` / MATLAB / Mathcad / Mathematica parity).
 *
 * Every window takes `opts.sym` (default `true`, symmetric). `sym: false` builds
 * the periodic variant (length `n + 1`, last sample dropped), as SciPy does.
 *
 * @packageDocumentation
 */

import { windowFunctionCore } from '../spectral/spectral-segments.js';
import { besselIScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import {
  barthann,
  blackmanNuttallWindow,
  buildWindowCore,
  cauchyWindow,
  chebwin,
  connesWindow,
  cosineSumCore,
  costaper,
  dirichletWindow,
  dpss,
  gausswin,
  generalCosine,
  generalGaussian,
  generalHamming,
  hannPoissonWindow,
  kaiserBesselDerived,
  lanczos,
  poissonWindow,
  taprect,
  taylorWindow,
  taylorwin,
  triang,
  welchWindow,
  type WindowOptions,
} from './windows-extra-families.js';

export type { WindowOptions } from './windows-extra-families.js';

/** Window names accepted by {@link getWindow}. */
export type ExtraWindowName =
  | 'kaiser'
  | 'kaiser_bessel_derived'
  | 'kbd'
  | 'gaussian'
  | 'gausswin'
  | 'tukey'
  | 'costaper'
  | 'taprect'
  | 'blackmanharris'
  | 'nuttall'
  | 'blackmannuttall'
  | 'flattop'
  | 'bohman'
  | 'parzen'
  | 'cosine'
  | 'exponential'
  | 'poisson'
  | 'barthann'
  | 'barthannwin'
  | 'triang'
  | 'chebwin'
  | 'dolph_chebyshev'
  | 'dpss'
  | 'taylor'
  | 'taylorwin'
  | 'general_cosine'
  | 'general_gaussian'
  | 'general_hamming'
  | 'lanczos'
  | 'sinc'
  | 'cauchy'
  | 'connes'
  | 'dirichlet'
  | 'boxcar'
  | 'hann_poisson'
  | 'hannpoisson'
  | 'welch';

/** Classic window names accepted by {@link getWindow}. */
export type ClassicWindowName =
  'hamming' | 'hann' | 'hanning' | 'blackman' | 'bartlett' | 'rectangular' | 'rect';

/** Union of all string window names accepted by {@link getWindow}. */
export type WindowName = ExtraWindowName | ClassicWindowName;

/** SciPy-style tuple specification `[windowName, ...params]` accepted by {@link getWindow}. */
export type WindowSpec = WindowName | readonly [WindowName, ...unknown[]];

/** Options for {@link getWindow}. */
export interface GetWindowOptions extends WindowOptions {
  /**
   * SciPy `fftbins` flag: when `true`, creates a DFT-periodic window (`sym = false`);
   * when `false`, creates a symmetric window (`sym = true`). Defaults to `false` to
   * preserve backward compatibility with `getWindow(name, n)`.
   */
  fftbins?: boolean;
  /** Alias for `fftbins`: when `true`, creates a DFT-periodic window (`sym = false`). */
  periodic?: boolean;
}

/**
 * Kaiser window with shape parameter beta (`beta = 0` gives a rectangular window).
 *
 * @example
 * kaiserWindow(5, 0); // [1, 1, 1, 1, 1]
 */
export function kaiserWindow(n: number, beta: number, opts?: WindowOptions): number[] {
  assertLoopOrder('kaiserWindow', 'n', n, 1_000_000);
  if (typeof beta !== 'number') {
    throw new TypeError(`kaiserWindow: beta must be a number, got ${typeof beta}`);
  }
  if (!Number.isFinite(beta)) {
    throw new RangeError(`kaiserWindow: beta must be finite, got ${beta}`);
  }
  return buildWindowCore('kaiserWindow', n, opts, (M) => {
    const alpha = (M - 1) / 2;
    const denom = besselIScalar(0, beta);
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const r = (i - alpha) / alpha;
      out[i] = besselIScalar(0, beta * Math.sqrt(Math.max(0, 1 - r * r))) / denom;
    }
    return out;
  });
}

/** Gaussian window with standard deviation `std` (in samples). */
export function gaussianWindow(n: number, std: number, opts?: WindowOptions): number[] {
  if (typeof std !== 'number') {
    throw new TypeError(`gaussianWindow: std must be a number, got ${typeof std}`);
  }
  if (!(std > 0) || !Number.isFinite(std)) {
    throw new RangeError(`gaussianWindow: std must be finite and > 0, got ${std}`);
  }
  return buildWindowCore('gaussianWindow', n, opts, (M) => {
    const alpha = (M - 1) / 2;
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const d = i - alpha;
      out[i] = Math.exp(-(d * d) / (2 * std * std));
    }
    return out;
  });
}

/**
 * Tukey (tapered cosine) window. `alpha = 0` gives rectangular, `alpha = 1` gives Hann.
 */
export function tukeyWindow(n: number, alpha: number = 0.5, opts?: WindowOptions): number[] {
  if (typeof alpha !== 'number') {
    throw new TypeError(`tukeyWindow: alpha must be a number, got ${typeof alpha}`);
  }
  if (!(alpha >= 0 && alpha <= 1)) {
    throw new RangeError(`tukeyWindow: alpha must be in [0, 1]`);
  }
  return costaper(n, alpha, opts);
}

/** Blackman-Harris 4-term window (SciPy coefficients). */
export function blackmanHarrisWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('blackmanHarrisWindow', n, opts, (M) =>
    cosineSumCore(M, [0.35875, 0.48829, 0.14128, 0.01168])
  );
}

/** Nuttall 4-term window. */
export function nuttallWindow(n: number, opts?: WindowOptions): number[] {
  return blackmanNuttallWindow(n, opts);
}

/** Flat-top 5-term window (SciPy coefficients). */
export function flattopWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('flattopWindow', n, opts, (M) =>
    cosineSumCore(M, [0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368])
  );
}

/** Bohman window (zero at both ends). */
export function bohmanWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('bohmanWindow', n, opts, (M) => {
    const out = new Array<number>(M).fill(0);
    for (let i = 1; i < M - 1; i++) {
      const x = Math.abs(-1 + (2 * i) / (M - 1));
      out[i] = (1 - x) * Math.cos(Math.PI * x) + Math.sin(Math.PI * x) / Math.PI;
    }
    return out;
  });
}

/** Parzen window (piecewise cubic). */
export function parzenWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('parzenWindow', n, opts, (M) => {
    const half = M / 2;
    const quarter = (M - 1) / 4;
    const out = new Array<number>(M);
    for (let i = 0; i < M; i++) {
      const a = Math.abs(i - (M - 1) / 2);
      const r = a / half;
      out[i] = a > quarter ? 2 * (1 - r) ** 3 : 1 - 6 * r * r + 6 * r * r * r;
    }
    return out;
  });
}

/** Cosine (half-sine) window: `sin(pi * (i + 0.5) / M)`. */
export function cosineWindow(n: number, opts?: WindowOptions): number[] {
  return buildWindowCore('cosineWindow', n, opts, (M) =>
    Array.from({ length: M }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / M))
  );
}

/**
 * Exponential (two-sided) window `exp(-|i - center| / tau)`, centred on `(M - 1) / 2`.
 */
export function exponentialWindow(n: number, tau: number, opts?: WindowOptions): number[] {
  if (typeof tau !== 'number') {
    throw new TypeError(`exponentialWindow: tau must be a number, got ${typeof tau}`);
  }
  if (!(tau > 0) || !Number.isFinite(tau)) {
    throw new RangeError(`exponentialWindow: tau must be finite and > 0, got ${tau}`);
  }
  return buildWindowCore('exponentialWindow', n, opts, (M) => {
    const center = (M - 1) / 2;
    return Array.from({ length: M }, (_, i) => Math.exp(-Math.abs(i - center) / tau));
  });
}

function isOptionsObject(v: unknown): v is GetWindowOptions {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function resolveGetWindowSym(opts: GetWindowOptions | undefined): boolean {
  if (opts === undefined) return true;
  if (opts.fftbins !== undefined) {
    if (typeof opts.fftbins !== 'boolean') {
      throw new TypeError('getWindow: opts.fftbins must be a boolean');
    }
    return !opts.fftbins;
  }
  if (opts.periodic !== undefined) {
    if (typeof opts.periodic !== 'boolean') {
      throw new TypeError('getWindow: opts.periodic must be a boolean');
    }
    return !opts.periodic;
  }
  if (opts.sym !== undefined) {
    if (typeof opts.sym !== 'boolean') {
      throw new TypeError('getWindow: opts.sym must be a boolean');
    }
    return opts.sym;
  }
  return true;
}

function asNumberArg(fn: string, val: unknown, fallback: number): number {
  if (val === undefined) return fallback;
  if (typeof val !== 'number') {
    throw new TypeError(`${fn}: expected numeric window parameter, got ${typeof val}`);
  }
  return val;
}

function isWindowSpecTuple(x: WindowSpec): x is readonly [WindowName, ...unknown[]] {
  return Array.isArray(x);
}

/**
 * Build a window by name or SciPy tuple specification `[name, ...params]`.
 *
 * Supports all classic (`hamming`, `hann`, `blackman`, `bartlett`, `rectangular`,
 * `boxcar`), SciPy (`kaiser`, `kaiser_bessel_derived`, `gaussian`, `tukey`,
 * `blackmanharris`, `nuttall`, `flattop`, `bohman`, `parzen`, `cosine`,
 * `exponential`, `barthann`, `triang`, `chebwin`, `dpss`, `taylor`,
 * `general_cosine`, `general_gaussian`, `general_hamming`, `lanczos`), MATLAB
 * (`barthannwin`, `gausswin`, `taylorwin`), Mathcad (`costaper`, `taprect`), and
 * Mathematica (`blackmannuttall`, `cauchy`, `connes`, `dirichlet`, `hann_poisson`,
 * `poisson`, `welch`) windows.
 *
 * Pass `{ fftbins: true }` (or `{ periodic: true }` / `{ sym: false }`) for the
 * DFT-periodic form used by `scipy.signal.get_window(..., fftbins=True)`. Defaults
 * to symmetric (`sym = true`) when options are omitted.
 *
 * @param window - Window name string or SciPy tuple `[name, ...params]`
 * @param n - Number of points in the output window
 * @param paramOrOpts - Optional numeric parameter (when `window` is a string) or {@link GetWindowOptions}
 * @param opts - Optional {@link GetWindowOptions} when a numeric parameter is passed third
 * @returns Window samples of length `n`
 */
export function getWindow(
  window: WindowSpec,
  n: number,
  paramOrOpts?: number | readonly number[] | GetWindowOptions,
  opts?: GetWindowOptions
): number[] {
  let rawName: unknown;
  let tupleParams: readonly unknown[] = [];
  let resolvedOpts: GetWindowOptions | undefined = opts;

  if (isWindowSpecTuple(window)) {
    if (window.length === 0) {
      throw new RangeError('getWindow: tuple specification must not be empty');
    }
    rawName = window[0];
    tupleParams = window.slice(1);
    if (isOptionsObject(paramOrOpts)) {
      resolvedOpts = paramOrOpts;
    } else if (paramOrOpts !== undefined) {
      throw new TypeError(
        'getWindow: third argument must be an options object when using tuple spec'
      );
    }
  } else {
    rawName = window;
    if (isOptionsObject(paramOrOpts)) {
      resolvedOpts = paramOrOpts;
    } else if (paramOrOpts !== undefined) {
      tupleParams = [paramOrOpts];
    }
  }

  if (typeof rawName !== 'string' || rawName.length === 0) {
    throw new TypeError(`getWindow: window name must be a non-empty string, got ${typeof rawName}`);
  }
  if (resolvedOpts !== undefined && !isOptionsObject(resolvedOpts)) {
    throw new TypeError('getWindow: options must be a plain object');
  }

  const sym = resolveGetWindowSym(resolvedOpts);
  const winOpts: WindowOptions = { sym };
  const key = rawName.toLowerCase();

  switch (key) {
    case 'kaiser':
      return kaiserWindow(n, asNumberArg('getWindow', tupleParams[0], 0), winOpts);
    case 'kaiser_bessel_derived':
    case 'kbd':
      return kaiserBesselDerived(n, asNumberArg('getWindow', tupleParams[0], 4), winOpts);
    case 'gaussian':
      return gaussianWindow(n, asNumberArg('getWindow', tupleParams[0], 1), winOpts);
    case 'gausswin':
      return gausswin(n, asNumberArg('getWindow', tupleParams[0], 2.5), winOpts);
    case 'tukey':
      return tukeyWindow(n, asNumberArg('getWindow', tupleParams[0], 0.5), winOpts);
    case 'costaper':
      return costaper(n, asNumberArg('getWindow', tupleParams[0], 0.5), winOpts);
    case 'taprect':
      return taprect(n, winOpts);
    case 'exponential':
      return exponentialWindow(n, asNumberArg('getWindow', tupleParams[0], 1), winOpts);
    case 'poisson':
      return poissonWindow(n, asNumberArg('getWindow', tupleParams[0], 3), winOpts);
    case 'blackmanharris':
      return blackmanHarrisWindow(n, winOpts);
    case 'nuttall':
    case 'blackmannuttall':
      return blackmanNuttallWindow(n, winOpts);
    case 'flattop':
      return flattopWindow(n, winOpts);
    case 'bohman':
      return bohmanWindow(n, winOpts);
    case 'parzen':
      return parzenWindow(n, winOpts);
    case 'cosine':
      return cosineWindow(n, winOpts);
    case 'barthann':
    case 'barthannwin':
      return barthann(n, winOpts);
    case 'triang':
      return triang(n, winOpts);
    case 'chebwin':
    case 'dolph_chebyshev':
      return chebwin(n, asNumberArg('getWindow', tupleParams[0], 100), winOpts);
    case 'dpss': {
      const nw = asNumberArg('getWindow', tupleParams[0], 2.5);
      const res = dpss(n, nw, { sym });
      return res as number[];
    }
    case 'taylor': {
      const nbar = asNumberArg('getWindow', tupleParams[0], 4);
      const sll = asNumberArg('getWindow', tupleParams[1], 30);
      const normRaw = tupleParams[2];
      const norm = normRaw === undefined ? true : Boolean(normRaw);
      return taylorWindow(n, nbar, sll, { norm, sym });
    }
    case 'taylorwin': {
      const nbar = asNumberArg('getWindow', tupleParams[0], 4);
      const sll = asNumberArg('getWindow', tupleParams[1], -30);
      return taylorwin(n, nbar, sll, winOpts);
    }
    case 'general_cosine': {
      const coeffs = tupleParams[0];
      if (!Array.isArray(coeffs)) {
        throw new TypeError('getWindow(general_cosine): coefficients array is required');
      }
      return generalCosine(n, coeffs as readonly number[], winOpts);
    }
    case 'general_gaussian':
      return generalGaussian(
        n,
        asNumberArg('getWindow', tupleParams[0], 1),
        asNumberArg('getWindow', tupleParams[1], 1),
        winOpts
      );
    case 'general_hamming':
      return generalHamming(n, asNumberArg('getWindow', tupleParams[0], 0.54), winOpts);
    case 'lanczos':
    case 'sinc':
      return lanczos(n, winOpts);
    case 'cauchy':
      return cauchyWindow(n, asNumberArg('getWindow', tupleParams[0], 3), winOpts);
    case 'connes':
      return connesWindow(n, winOpts);
    case 'dirichlet':
    case 'boxcar':
      return dirichletWindow(n, winOpts);
    case 'hann_poisson':
    case 'hannpoisson':
      return hannPoissonWindow(n, asNumberArg('getWindow', tupleParams[0], 1), winOpts);
    case 'welch':
      return welchWindow(n, asNumberArg('getWindow', tupleParams[0], 1), winOpts);
    case 'hamming':
    case 'hann':
    case 'hanning':
    case 'blackman':
    case 'bartlett':
    case 'rectangular':
    case 'rect': {
      if (typeof n !== 'number') {
        throw new TypeError(`getWindow: window length must be a number, got ${typeof n}`);
      }
      if (!Number.isInteger(n) || n < 0) {
        throw new RangeError(`getWindow: window length must be a non-negative integer, got ${n}`);
      }
      if (n === 0) return [];
      if (n === 1 && key === 'bartlett') return [1];
      return windowFunctionCore(n, key, !sym);
    }
    default:
      throw new Error(`getWindow: unknown window '${rawName}'`);
  }
}
