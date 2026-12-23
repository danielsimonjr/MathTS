/**
 * Additive decompositions of LTI systems by pole location: `stabsep`, `freqsep`,
 * `modalsep`/`modsep`.
 *
 * @packageDocumentation
 */

import { cAbs, mulMat, zerosMat } from '../linalg-helpers.js';
import { type LtiModelInput, StateSpaceModel } from '../models.js';
import type { ComplexPoint } from '../types.js';
import { splitInvariantSubspace } from '../system-kernels/equations.js';
import {
  ioMetadata,
  rebuildStateSpace,
  toStateSpaceModel,
} from '../system-kernels/model-access.js';
import { blockDiagonalSchur, normalizeModalBasis } from './block-schur.js';

/** Options of {@link stabsep}. */
export interface StabsepOptions {
  /** Boundary margin: continuous poles need `Re(s) < -offset * max(1, |Im(s)|)`, discrete `|z| < 1 - offset` (default `1e-8`). */
  offset?: number;
  /** `1` returns `{ stable, unstable }` split by stability (default); `2` mirrors the test: `stable` holds the poles outside the region. */
  mode?: 1 | 2;
}

/** Result of {@link stabsep}. */
export interface StabsepResult {
  /** Part with the poles inside the stability region; it carries the static gain. */
  stable: StateSpaceModel;
  /** Part with the remaining poles, strictly proper. */
  unstable: StateSpaceModel;
}

/** Result of {@link freqsep}. */
export interface FreqsepResult {
  /** Part with natural frequencies below the cutoff; it carries the static gain. */
  slow: StateSpaceModel;
  /** Part with the remaining modes, strictly proper. */
  fast: StateSpaceModel;
}

/** Result of {@link modalsep}. */
export interface ModalSeparationResult {
  /** Strictly proper components, one per region (or per modal block). */
  components: StateSpaceModel[];
  /** Static gain `D`. */
  staticGain: StateSpaceModel;
}

function splitModel(
  model: StateSpaceModel,
  select: (z: ComplexPoint) => boolean,
  name: string
): [StateSpaceModel, StateSpaceModel] {
  const { inputs: m, outputs: p, states: n } = model;
  const split = splitInvariantSubspace(model.A, select, name);
  const B = mulMat(split.Ti, model.B, m);
  const C = mulMat(model.C, split.T, n);
  const k = split.n1;
  const make = (A: number[][], lo: number, hi: number, D: number[][]): StateSpaceModel =>
    rebuildStateSpace(
      {
        A,
        B: B.slice(lo, hi),
        C: hi === lo ? [] : C.map((r) => r.slice(lo, hi)),
        D,
      },
      model
    );
  return [make(split.A1, 0, k, model.D), make(split.A2, k, n, zerosMat(p, m))];
}

/**
 * Stable/unstable additive decomposition `G = G_s + G_u` (MATLAB `stabsep`).
 *
 * The static gain `D` goes to the first part.
 *
 * @param sys - LTI model or state-space record
 * @param options - `{ offset, mode }`
 * @returns `{ stable, unstable }`
 *
 * @example
 * stabsep(ss([[-1, 0], [0, 2]], [[1], [1]], [[1, 1]], [[0]])).unstable.A; // => [[2]]
 */
export function stabsep(sys: LtiModelInput, options: StabsepOptions = {}): StabsepResult {
  const model = toStateSpaceModel(sys, 'stabsep');
  const offset = options.offset ?? 1e-8;
  const mode = options.mode ?? 1;
  if (typeof offset !== 'number' || !Number.isFinite(offset)) {
    throw new RangeError(`stabsep: offset must be finite, got ${String(offset)}`);
  }
  if (mode !== 1 && mode !== 2) {
    throw new RangeError(`stabsep: mode must be 1 or 2, got ${String(mode)}`);
  }
  const inside = (z: ComplexPoint): boolean =>
    model.dt === 0 ? z.re < -offset * Math.max(1, Math.abs(z.im)) : cAbs(z) < 1 - offset;
  const [stable, unstable] = splitModel(model, mode === 1 ? inside : (z) => !inside(z), 'stabsep');
  return { stable, unstable };
}

/** Natural frequency (rad/s) of a pole; discrete poles map through `log(z) / dt`. */
export function naturalFrequency(z: ComplexPoint, dt: number): number {
  if (dt === 0) return cAbs(z);
  const r = cAbs(z);
  if (r === 0) return Number.POSITIVE_INFINITY;
  return Math.hypot(Math.log(r), Math.atan2(z.im, z.re)) / dt;
}

/**
 * Slow/fast additive decomposition `G = G_slow + G_fast` (MATLAB `freqsep`).
 *
 * Modes with natural frequency below `fcut` (rad/s) go to the slow part, which also
 * carries the static gain.
 *
 * @param sys - LTI model or state-space record
 * @param fcut - Cutoff frequency in rad/s
 * @returns `{ slow, fast }`
 *
 * @example
 * freqsep(ss([[-1, 0], [0, -100]], [[1], [1]], [[1, 1]], [[0]]), 10).slow.A; // => [[-1]]
 */
export function freqsep(sys: LtiModelInput, fcut: number): FreqsepResult {
  const model = toStateSpaceModel(sys, 'freqsep');
  if (typeof fcut !== 'number' || !(fcut > 0)) {
    throw new RangeError(`freqsep: fcut must be a positive frequency, got ${String(fcut)}`);
  }
  const [slow, fast] = splitModel(model, (z) => naturalFrequency(z, model.dt) < fcut, 'freqsep');
  return { slow, fast };
}

/**
 * Region-based modal decomposition `G = D + H_1 + ... + H_N` (MATLAB `modalsep`).
 *
 * With `count` and `region`, component `j` holds the poles for which `region(pole)`
 * returns `j` (1-based). A region must keep conjugate poles together. Without them,
 * every block of the modal form gives one component.
 *
 * @param sys - LTI model or state-space record
 * @param count - Number of regions `N`
 * @param region - Maps a pole to its region index `1..N`
 * @returns `{ components, staticGain }`
 *
 * @example
 * modalsep(sys, 2, (p) => (Math.abs(p.im) > 1 ? 2 : 1)).components.length; // => 2
 */
export function modalsep(
  sys: LtiModelInput,
  count?: number,
  region?: (pole: ComplexPoint) => number
): ModalSeparationResult {
  const model = toStateSpaceModel(sys, 'modalsep');
  const { inputs: m, outputs: p } = model;
  const zero = zerosMat(p, m);
  const staticGain = new StateSpaceModel([], [], [], model.D, {
    ...ioMetadata(model),
  });
  if (count === undefined && region === undefined) {
    const res = normalizeModalBasis(blockDiagonalSchur(model.A, 1e8, 'modalsep'));
    const B = mulMat(res.Ti, model.B, m);
    const C = mulMat(model.C, res.T, model.states);
    let at = 0;
    const components = res.blks.map((size) => {
      const lo = at;
      at += size;
      return rebuildStateSpace(
        {
          A: res.B.slice(lo, at).map((r) => r.slice(lo, at)),
          B: B.slice(lo, at),
          C: C.map((r) => r.slice(lo, at)),
          D: zero,
        },
        model
      );
    });
    return { components, staticGain };
  }
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) {
    throw new RangeError(`modalsep: count must be a positive integer, got ${String(count)}`);
  }
  if (typeof region !== 'function') {
    throw new TypeError('modalsep: region must be a function of a pole');
  }
  const index = (z: ComplexPoint): number => {
    const k = region({ re: z.re, im: z.im });
    if (!Number.isInteger(k) || k < 1 || k > count) {
      throw new RangeError(`modalsep: region must return an integer in 1..${count}, got ${k}`);
    }
    if (z.im !== 0 && region({ re: z.re, im: -z.im }) !== k) {
      throw new RangeError('modalsep: region must place conjugate poles in the same region');
    }
    return k;
  };
  let rest = new StateSpaceModel(model.A, model.B, model.C, zero, ioMetadata(model));
  const components: StateSpaceModel[] = [];
  for (let k = 1; k <= count; k++) {
    const [part, remaining] = splitModel(rest, (z) => index(z) === k, 'modalsep');
    components.push(part);
    rest = remaining;
  }
  return { components, staticGain };
}

/**
 * Older MATLAB name of {@link modalsep} with a mandatory region function
 * (`[H, H0] = modsep(G, N, REGIONFCN)`).
 *
 * @param sys - LTI model or state-space record
 * @param count - Number of regions `N`
 * @param region - Maps a pole to its region index `1..N`
 * @returns `{ components, staticGain }`
 *
 * @example
 * modsep(sys, 2, (p) => (p.re < -10 ? 2 : 1));
 */
export function modsep(
  sys: LtiModelInput,
  count: number,
  region: (pole: ComplexPoint) => number
): ModalSeparationResult {
  return modalsep(sys, count, region);
}
