/**
 * Natural frequencies, damping ratios and mode shapes from frequency-response functions
 * (`modalfit`), and the stabilization diagram (`modalsd`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { eig, lstsq } from '@danielsimonjr/mathts-matrix';
import { assertAllocSize } from '../../shared/limits.js';
import { polyRootsAberth } from '../filters/filter-transforms.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Receptance of one input and output, or `frf[k][output][input]` as {@link modalfrf} gives it. */
export type FrequencyResponses = readonly Complex[] | readonly (readonly (readonly Complex[])[])[];

/** Options for {@link modalfit}. */
export interface ModalfitOptions {
  /**
   * `'lsce'` (default): least-squares complex exponentials on the impulse responses. `'lsrf'`: a
   * rational function that fits the frequency responses, the most exact method. `'pp'`: a fit of one
   * mode about each peak, for modes that are far apart.
   */
  fitMethod?: 'lsce' | 'lsrf' | 'pp';
  /** Frequencies in Hz that the fit uses (default: all). */
  frequencyRange?: readonly [number, number];
  /** Output and input at the same place, which scales the mode shapes (default `[0, 0]`). */
  driveIndex?: readonly [number, number];
  /** Add a constant to each rational function for the modes above the range (default `false`). */
  feedthrough?: boolean;
}

/** Result of {@link modalfit}. The modes have increasing frequencies. */
export interface ModalfitResult {
  /** Natural frequencies in Hz. There are fewer than requested when the fit finds no more. */
  frequencies: number[];
  /** Damping ratios. */
  dampingRatios: number[];
  /** Mode shapes with unit modal mass: `modeShapes[output][mode]`. */
  modeShapes: Complex[][];
  /** Frequency responses of the modal model, with the layout `frf[k][output][input]`. */
  frf: Complex[][][];
}

/** Pole pair `-decay ± j rotation` of a mode in rad/s. */
interface ModePole {
  decay: number;
  rotation: number;
}

interface Responses {
  /** One response per output and input: `h[output * inputs + input][k]`. */
  h: Complex[][];
  outputs: number;
  inputs: number;
  frequencies: number[];
}

const naturalFrequency = (p: ModePole): number => Math.hypot(p.decay, p.rotation) / (2 * Math.PI);

/** Check the responses, and keep the finite values within the range. */
function readResponses(
  fn: string,
  frf: FrequencyResponses,
  f: SignalInput,
  range: readonly [number, number] | undefined
): Responses {
  if (!Array.isArray(frf)) throw new TypeError(`${fn}: frf must be an array`);
  const all = finiteSignal(fn, f, 'f', 4);
  if (frf.length !== all.length) {
    throw new RangeError(
      `${fn}: frf must have one entry per frequency (got ${frf.length} for ${all.length})`
    );
  }
  const step = (all[all.length - 1] - all[0]) / (all.length - 1);
  if (!(step > 0) || all.some((v, i) => Math.abs(v - all[0] - i * step) > 1e-6 * step)) {
    throw new RangeError(`${fn}: f must increase in equal steps`);
  }
  if (all[0] < 0) throw new RangeError(`${fn}: f must not be negative`);
  const cube = (frf as readonly unknown[]).map((v): readonly (readonly unknown[])[] =>
    Array.isArray(v) ? (v as unknown[][]) : [[v]]
  );
  const [outputs, inputs] = [cube[0].length, cube[0][0]?.length ?? 0];
  if (outputs === 0 || inputs === 0) throw new RangeError(`${fn}: frf is empty`);
  const [low, high] =
    range === undefined ? [0, Infinity] : numberInterval(fn, 'frequencyRange', range);
  const kept = all.map((_, k) => k).filter((k) => all[k] >= low && all[k] <= high);
  const h = Array.from({ length: outputs * inputs }, (_, r) =>
    kept.map((k): Complex => {
      const v = cube[k][Math.floor(r / inputs)]?.[r % inputs];
      if (typeof v === 'number') return new Complex(v, 0);
      if (!(v instanceof Complex)) {
        throw new TypeError(`${fn}: frf must hold complex numbers in frf[k][output][input]`);
      }
      return v;
    })
  );
  // The receptance at frequency 0 is not known when the sensor measures acceleration.
  while (kept.length > 0 && kept[0] === 0 && h.some((r) => !Number.isFinite(r[0].abs()))) {
    kept.shift();
    for (const r of h) r.shift();
  }
  if (kept.length < 4) throw new RangeError(`${fn}: the range must hold at least 4 frequencies`);
  if (h.some((r) => r.some((v) => !Number.isFinite(v.re) || !Number.isFinite(v.im)))) {
    throw new RangeError(`${fn}: frf must be finite`);
  }
  return { h, outputs, inputs, frequencies: kept.map((k) => all[k]) };
}

/** Poles with a frequency and a damping ratio in (0, 1), by increasing frequency. */
function physicalModes(poles: readonly ModePole[]): ModePole[] {
  return poles
    .filter((p) => p.rotation > 0 && p.decay > 0 && Number.isFinite(naturalFrequency(p)))
    .sort((a, b) => naturalFrequency(a) - naturalFrequency(b));
}

/**
 * Least-squares complex exponentials: the impulse responses of all pairs satisfy one linear
 * recursion of the order `2 modes`, whose characteristic roots are `exp(s Δt)`. A band that does not
 * start at 0 is shifted there first.
 */
function complexExponentials(fn: string, r: Responses, modes: number): ModePole[] {
  const bins = r.frequencies.length;
  const step = r.frequencies[1] - r.frequencies[0];
  // Below a tenth of the band the missing values are close to the first one.
  const lead =
    r.frequencies[0] < 0.1 * r.frequencies[bins - 1] ? Math.round(r.frequencies[0] / step) : 0;
  const offset = r.frequencies[0] - lead * step;
  const size = 2 * (bins + lead - 1);
  const order = 2 * modes;
  const usable = (size >> 1) - order;
  if (usable < order) throw new RangeError(`${fn}: too few frequencies for ${modes} modes`);
  const rowsPerPair = Math.min(usable, Math.max(2 * order, Math.floor(6000 / r.h.length)));
  assertAllocSize(fn, [rowsPerPair * r.h.length, order]);
  const A: number[][] = [];
  const y: number[] = [];
  for (const h of r.h) {
    const [re, im] = [new Float64Array(size), new Float64Array(size)];
    for (let k = 0; k < bins + lead; k++) {
      const v = h[Math.max(0, k - lead)];
      const real = k === 0 || k === bins + lead - 1;
      re[k] = v.re;
      im[k] = real || k < lead ? 0 : v.im;
      if (!real) [re[size - k], im[size - k]] = [re[k], -im[k]];
    }
    const x = fftExactFloat64(re, im, true).real;
    // Sample 0 lies on the jump of the impulse response at the time 0.
    for (let i = 1; i <= rowsPerPair; i++) {
      A.push(Array.from({ length: order }, (_, j) => x[i + j]));
      y.push(-x[i + order]);
    }
  }
  const scale = Math.max(...y.map(Math.abs));
  if (!(scale > 0)) throw new RangeError(`${fn}: frf is 0 everywhere`);
  const c = lstsq(
    A.map((row) => row.map((v) => v / scale)),
    y.map((v) => v / scale)
  );
  const roots = polyRootsAberth([1, ...Array.from(c).reverse()]);
  const rate = size * step;
  return physicalModes(
    roots
      .filter((z) => z.im > 0)
      .map((z) => ({
        decay: -Math.log(Math.hypot(z.re, z.im)) * rate,
        rotation: Math.atan2(z.im, z.re) * rate + 2 * Math.PI * offset,
      }))
  );
}

/** Real basis functions of the pole pairs at the frequencies, as rows of real and imaginary parts. */
function partialFractions(poles: readonly ModePole[], omega: readonly number[]): Float64Array[] {
  const n = omega.length;
  return poles.flatMap(({ decay, rotation }) => {
    // Pair -a ± jb: 1/(s-p) + 1/(s-p*) and j/(s-p) - j/(s-p*). Real poles -a ± b: one term each.
    const [first, second] = [new Float64Array(2 * n), new Float64Array(2 * n)];
    omega.forEach((w, k) => {
      const inverse = (re: number, im: number): [number, number] => {
        const d = re * re + im * im;
        return [re / d, -im / d];
      };
      if (rotation > 0) {
        const [ar, ai] = inverse(decay, w - rotation);
        const [br, bi] = inverse(decay, w + rotation);
        [first[k], first[n + k]] = [ar + br, ai + bi];
        [second[k], second[n + k]] = [bi - ai, ar - br];
      } else {
        [first[k], first[n + k]] = inverse(decay - rotation, w);
        [second[k], second[n + k]] = inverse(decay + rotation, w);
      }
    });
    return [first, second];
  });
}

/** Inner product of two columns. */
function innerProduct(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Remove the parts of `columns` that lie in the span of `basis`, whose columns get orthonormal. */
function projectOut(basis: Float64Array[], columns: Float64Array[]): void {
  const remove = (q: Float64Array, c: Float64Array): void => {
    const g = innerProduct(q, c);
    for (let i = 0; i < c.length; i++) c[i] -= g * q[i];
  };
  basis.forEach((q, i) => {
    const before = Math.sqrt(innerProduct(q, q));
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < i; j++) remove(basis[j], q);
    const size = Math.sqrt(innerProduct(q, q));
    q.forEach((v, k) => (q[k] = size > 1e-13 * before ? v / size : 0));
    for (let pass = 0; pass < 2; pass++) for (const c of columns) remove(q, c);
  });
}

/** Upper triangular `R` with `R' R = C' C` for the matrix `C` of the columns, which are overwritten. */
function triangle(columns: Float64Array[]): number[][] {
  const m = columns.length;
  const R = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  columns.forEach((c, j) => {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        const g = innerProduct(columns[i], c);
        R[i][j] += g;
        for (let k = 0; k < c.length; k++) c[k] -= g * columns[i][k];
      }
    }
    const size = Math.sqrt(innerProduct(c, c));
    R[j][j] = size;
    if (size > 0) for (let k = 0; k < c.length; k++) c[k] /= size;
  });
  return R;
}

/**
 * Rational functions with common poles: the vector fitting iteration of Gustavsen and Semlyen
 * (1999), which moves the poles to the zeros of the weighting function, for all pairs together.
 */
function rationalFit(fn: string, r: Responses, modes: number, constant: boolean): ModePole[] {
  const n = r.frequencies.length;
  const top = 2 * Math.PI * r.frequencies[n - 1];
  const omega = r.frequencies.map((f) => (2 * Math.PI * f) / top);
  if (2 * n * r.h.length < 4 * modes + 1) {
    throw new RangeError(`${fn}: too few frequencies for ${modes} modes`);
  }
  assertAllocSize(fn, [2 * n * r.h.length, 2 * modes]);
  const span = omega[n - 1] - omega[0];
  let poles: ModePole[] = Array.from({ length: modes }, (_, i) => {
    const rotation = omega[0] + (span * (i + 0.5)) / modes;
    return { decay: 0.01 * rotation, rotation };
  });
  const scales = r.h.map((h) => Math.sqrt(h.reduce((s, v) => s + v.re ** 2 + v.im ** 2, 0)) || 1);
  for (let iteration = 0; iteration < 40; iteration++) {
    const basis = partialFractions(poles, omega);
    const rows: number[][] = [];
    const rhs: number[] = [];
    r.h.forEach((h, pair) => {
      const own = basis.map((b) => b.slice());
      if (constant) own.push(Float64Array.from({ length: 2 * n }, (_, i) => (i < n ? 1 : 0)));
      const times = (b: Float64Array | undefined): Float64Array => {
        const out = new Float64Array(2 * n);
        for (let k = 0; k < n; k++) {
          const [br, bi] = b === undefined ? [1, 0] : [b[k], b[n + k]];
          out[k] = (h[k].re * br - h[k].im * bi) / scales[pair];
          out[n + k] = (h[k].re * bi + h[k].im * br) / scales[pair];
        }
        return out;
      };
      const columns = [...basis.map((b) => times(b)), times(undefined)];
      projectOut(own, columns);
      for (const row of triangle(columns)) {
        rhs.push(-(row.pop() ?? 0));
        rows.push(row);
      }
    });
    const sizes = basis.map((_, j) => Math.sqrt(rows.reduce((s, v) => s + v[j] ** 2, 0)) || 1);
    const c = lstsq(
      rows.map((row) => row.map((v, j) => v / sizes[j])),
      rhs
    ).map((v, j) => v / sizes[j]);
    // Zeros of 1 + Σ c φ: eigenvalues of A - b c' for the real form of the poles
    const size = 2 * modes;
    const M = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    poles.forEach(({ decay, rotation }, i) => {
      const pair = rotation > 0;
      M[2 * i][2 * i] = pair ? -decay : -decay + rotation;
      M[2 * i + 1][2 * i + 1] = pair ? -decay : -decay - rotation;
      if (pair) [M[2 * i][2 * i + 1], M[2 * i + 1][2 * i]] = [rotation, -rotation];
      for (let j = 0; j < size; j++) {
        M[2 * i][j] -= (pair ? 2 : 1) * c[j];
        if (!pair) M[2 * i + 1][j] -= c[j];
      }
    });
    const next = polesFromMatrix(M);
    const change = Math.max(
      ...next.map((p) =>
        Math.min(...poles.map((q) => Math.hypot(p.decay - q.decay, p.rotation - q.rotation)))
      )
    );
    poles = next;
    if (change < 1e-12) break;
  }
  return physicalModes(poles.map((p) => ({ decay: p.decay * top, rotation: p.rotation * top })));
}

/** Pole pairs of a real matrix in the left half-plane; a pair of real poles has `rotation <= 0`. */
function polesFromMatrix(M: number[][]): ModePole[] {
  const { values } = eig(M, { right: false });
  const roots = values.map((v) => (typeof v === 'number' ? new Complex(v, 0) : v));
  const pairs = roots
    .filter((z) => z.im > 0)
    .map((z) => ({ decay: Math.max(Math.abs(z.re), 1e-12), rotation: z.im }));
  const real = roots
    .filter((z) => z.im === 0)
    .map((z) => -Math.max(Math.abs(z.re), 1e-12))
    .sort((a, b) => a - b);
  for (let i = 0; i + 1 < real.length; i += 2) {
    const middle = -(real[i] + real[i + 1]) / 2;
    pairs.push({ decay: middle, rotation: Math.min(-1e-9 * middle, (real[i] - real[i + 1]) / 2) });
  }
  return pairs;
}

/** One mode for each of the largest peaks of the sum of the squared magnitudes. */
function peakPicking(r: Responses, modes: number): ModePole[] {
  const n = r.frequencies.length;
  const total = Array.from({ length: n }, (_, k) =>
    r.h.reduce((s, h) => s + h[k].re ** 2 + h[k].im ** 2, 0)
  );
  const peaks = total
    .map((_, k) => k)
    .filter((k) => k > 0 && k < n - 1 && total[k] > total[k - 1] && total[k] >= total[k + 1])
    .sort((a, b) => total[b] - total[a])
    .slice(0, modes);
  return physicalModes(
    peaks.map((k) => {
      let [from, to] = [k - 1, k + 1];
      while (from > 0 && total[from - 1] > total[k] / 2 && total[from - 1] < total[from]) from--;
      while (to < n - 1 && total[to + 1] > total[k] / 2 && total[to + 1] < total[to]) to++;
      // (ω0² - ω² + jωc) H = A, linear in ω0², c and the complex A of each pair
      const w0 = 2 * Math.PI * r.frequencies[k];
      const size = 2 + 2 * r.h.length;
      const rows: number[][] = [];
      const y: number[] = [];
      const top = Math.sqrt(total[k]);
      r.h.forEach((h, pair) => {
        for (let i = from; i <= to; i++) {
          const w = (2 * Math.PI * r.frequencies[i]) / w0;
          const [re, im] = [h[i].re / top, h[i].im / top];
          const [a, b] = [new Array<number>(size).fill(0), new Array<number>(size).fill(0)];
          [a[0], a[1], a[2 + 2 * pair]] = [re, -w * im, -1];
          [b[0], b[1], b[3 + 2 * pair]] = [im, w * re, -1];
          rows.push(a, b);
          y.push(w * w * re, w * w * im);
        }
      });
      const c = lstsq(rows, y);
      const decay = (c[1] * w0) / 2;
      return { decay, rotation: Math.sqrt(Math.max(0, c[0] * w0 * w0 - decay * decay)) };
    })
  );
}

function findModes(
  fn: string,
  r: Responses,
  modes: number,
  method: 'lsce' | 'lsrf' | 'pp',
  constant: boolean
): ModePole[] {
  if (method === 'pp') return peakPicking(r, modes);
  return method === 'lsrf'
    ? rationalFit(fn, r, modes, constant)
    : complexExponentials(fn, r, modes);
}

/** Check that the frequencies agree with the sampling frequency. */
function checkRate(fn: string, fs: unknown, f: readonly number[]): void {
  const rate = positiveNumber(fn, 'fs', fs);
  if (f[f.length - 1] > (rate / 2) * (1 + 1e-9)) {
    throw new RangeError(`${fn}: f must not exceed half the sampling frequency ${rate}`);
  }
}

/**
 * Modal parameters of a structure from its frequency-response functions, matching MATLAB `[fn, dr,
 * ms, ofrf] = modalfit(frf, f, fs, mnum)`.
 *
 * The poles are common to all outputs and inputs. A linear least-squares fit then gives the residue of
 * each mode, and the residues of the input `driveIndex[1]` its shape.
 *
 * @param frf - Receptances, from {@link modalfrf}
 * @param f - Frequencies in Hz, with equal steps
 * @param fs - Sampling frequency in Hz
 * @param modes - Number of modes
 * @param opts - {@link ModalfitOptions}
 */
export function modalfit(
  frf: FrequencyResponses,
  f: SignalInput,
  fs: number,
  modes: number,
  opts?: ModalfitOptions
): ModalfitResult {
  const fn = 'modalfit';
  const o = checkOptions(fn, opts, ['fitMethod', 'frequencyRange', 'driveIndex', 'feedthrough']);
  integerInRange(fn, 'modes', modes, 1, 200);
  const method = oneOf(fn, 'fitMethod', o.fitMethod ?? 'lsce', ['lsce', 'lsrf', 'pp']);
  const constant = o.feedthrough ?? false;
  if (typeof constant !== 'boolean') throw new TypeError(`${fn}: feedthrough must be a boolean`);
  if (constant && method !== 'lsrf') {
    throw new TypeError(`${fn}: feedthrough is for the method 'lsrf'`);
  }
  const r = readResponses(fn, frf, f, o.frequencyRange);
  const all = finiteSignal(fn, f, 'f');
  checkRate(fn, fs, all);
  const drive = finiteSignal(fn, o.driveIndex ?? [0, 0], 'driveIndex', 2);
  integerInRange(fn, 'driveIndex[0]', drive[0], 0, r.outputs - 1);
  integerInRange(fn, 'driveIndex[1]', drive[1], 0, r.inputs - 1);

  const poles = findModes(fn, r, modes, method, constant);
  const top = 2 * Math.PI * r.frequencies[r.frequencies.length - 1];
  const scaled = poles.map((p) => ({ decay: p.decay / top, rotation: p.rotation / top }));
  const columns = (list: readonly number[]): Float64Array[] => {
    const out = partialFractions(
      scaled,
      list.map((v) => (2 * Math.PI * v) / top)
    );
    const n = list.length;
    if (constant) out.push(Float64Array.from({ length: 2 * n }, (_, i) => (i < n ? 1 : 0)));
    return out;
  };
  const basis = columns(r.frequencies);
  const everywhere = columns(all);
  const sizes = basis.map((b) => Math.sqrt(b.reduce((s, v) => s + v * v, 0)));
  const rows = Array.from({ length: 2 * r.frequencies.length }, (_, i) =>
    basis.map((b, j) => b[i] / sizes[j])
  );
  const weights = r.h.map((h) =>
    poles.length === 0
      ? []
      : lstsq(rows, [...h.map((v) => v.re), ...h.map((v) => v.im)]).map((v, j) => v / sizes[j])
  );
  // H = Σ A_k / (ω_k² - ω² + 2jζ_k ω_k ω) with A = 2j rotation R for the residue R = c1 + j c2
  const modal = (output: number, input: number, k: number): Complex => {
    const c = weights[output * r.inputs + input];
    const g = 2 * poles[k].rotation * top;
    return new Complex(-g * c[2 * k + 1], g * c[2 * k]);
  };
  const roots = poles.map((_, k) => modal(drive[0], drive[1], k).sqrt());
  return {
    frequencies: poles.map(naturalFrequency),
    dampingRatios: poles.map((p) => p.decay / Math.hypot(p.decay, p.rotation)),
    modeShapes: Array.from({ length: r.outputs }, (_, a) =>
      poles.map((__, k) => modal(a, drive[1], k).divide(roots[k]))
    ),
    frf: all.map((_, k) =>
      Array.from({ length: r.outputs }, (__, a) =>
        Array.from({ length: r.inputs }, (___, b) => {
          const c = weights[a * r.inputs + b];
          let [re, im] = [0, 0];
          c.forEach((v, j) => {
            re += v * everywhere[j][k];
            im += v * everywhere[j][all.length + k];
          });
          return new Complex(re, im);
        })
      )
    ),
  };
}

/** Options for {@link modalsd}. */
export interface ModalsdOptions {
  /** Highest number of modes (default 50, or fewer for a few frequencies). */
  maxModes?: number;
  /** `'lsce'` (default) or `'lsrf'`. */
  fitMethod?: 'lsce' | 'lsrf';
  /** Frequencies in Hz that the fit uses (default: all). */
  frequencyRange?: readonly [number, number];
  /** Largest relative change of the frequency and of the damping ratio of a stable pole (default `[0.01, 0.05]`). */
  criteria?: readonly [number, number];
}

/** One pole of the stabilization diagram. */
export interface StabilizationPole {
  frequency: number;
  dampingRatio: number;
  /** The model with one mode less has a pole with nearly the same frequency. */
  stableFrequency: boolean;
  /** Such a pole also has nearly the same damping ratio. */
  stableDamping: boolean;
}

/**
 * Stabilization diagram of modal analysis, matching MATLAB `modalsd(frf, f, fs)`: the poles of the
 * models with 1, 2, ..., `maxModes` modes. The poles of the structure stay in place as the order
 * grows, and those of the noise move.
 *
 * @param frf - Receptances, from {@link modalfrf}
 * @param f - Frequencies in Hz, with equal steps
 * @param fs - Sampling frequency in Hz
 * @param opts - {@link ModalsdOptions}
 * @returns One list of poles per number of modes, by increasing frequency
 */
export function modalsd(
  frf: FrequencyResponses,
  f: SignalInput,
  fs: number,
  opts?: ModalsdOptions
): StabilizationPole[][] {
  const fn = 'modalsd';
  const o = checkOptions(fn, opts, ['maxModes', 'fitMethod', 'frequencyRange', 'criteria']);
  const method = oneOf(fn, 'fitMethod', o.fitMethod ?? 'lsce', ['lsce', 'lsrf']);
  const r = readResponses(fn, frf, f, o.frequencyRange);
  checkRate(fn, fs, finiteSignal(fn, f, 'f'));
  const room = Math.floor((r.frequencies.length - 1) / 4);
  const most = integerInRange(fn, 'maxModes', o.maxModes ?? Math.min(50, room), 1, 200);
  const criteria = finiteSignal(fn, o.criteria ?? [0.01, 0.05], 'criteria', 2);
  if (criteria.length !== 2 || criteria.some((v) => !(v > 0))) {
    throw new RangeError(`${fn}: criteria must be two positive numbers`);
  }
  let previous: StabilizationPole[] = [];
  return Array.from({ length: most }, (_, i) => {
    previous = findModes(fn, r, i + 1, method, false).map((p) => {
      const frequency = naturalFrequency(p);
      const dampingRatio = p.decay / Math.hypot(p.decay, p.rotation);
      const near = previous.filter(
        (q) => Math.abs(q.frequency - frequency) <= criteria[0] * frequency
      );
      return {
        frequency,
        dampingRatio,
        stableFrequency: near.length > 0,
        stableDamping: near.some(
          (q) => Math.abs(q.dampingRatio - dampingRatio) <= criteria[1] * dampingRatio
        ),
      };
    });
    return previous;
  });
}
