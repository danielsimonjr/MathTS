/**
 * Exact interconnection of state-space models with internal delays.
 *
 * Every matrix is a polynomial in the delays, `M0 + sum M_j exp(-s tau_j)`. A static wiring
 * `u = K y + E w` then gives a model of the same kind, because the algebraic loop
 * `(I - D K)^-1` is a finite sum unless a delayed feedthrough feeds itself.
 *
 * @packageDocumentation
 */

import {
  addMat,
  frobeniusNorm,
  invertMatrix,
  mulMat,
  eyeMat,
  scaleMat,
  subMat,
  zerosMat,
} from '../linalg-helpers.js';
import { assertSameDt } from '../system-kernels/delay-channels.js';
import type { LtiModelInput } from '../models.js';
import { DelayStateSpaceModel, type DelayTerm, toDelayModel } from './delays.js';

/** LTI model or delay model. */
export type DelaySystemInput = LtiModelInput | DelayStateSpaceModel;

/** Coefficients of `sum M_tau exp(-s tau)`, keyed by the delay. */
type DelayPolynomial = Map<number, number[][]>;

/** Key of a delay, merged with an existing key that differs only by rounding. */
function keyOf(P: DelayPolynomial, tau: number): number {
  for (const k of P.keys()) if (Math.abs(k - tau) <= 1e-12 * Math.max(1, tau)) return k;
  return tau;
}

function accumulate(P: DelayPolynomial, tau: number, M: number[][]): void {
  if (M.every((row) => row.every((v) => v === 0))) return;
  const k = keyOf(P, tau);
  const old = P.get(k);
  P.set(k, old === undefined ? M : addMat(old, M));
}

function add(P: DelayPolynomial, Q: DelayPolynomial): DelayPolynomial {
  const out: DelayPolynomial = new Map(P);
  Q.forEach((M, tau) => accumulate(out, tau, M));
  return out;
}

function multiply(P: DelayPolynomial, Q: DelayPolynomial, cols: number): DelayPolynomial {
  const out: DelayPolynomial = new Map();
  P.forEach((A, a) => Q.forEach((B, b) => accumulate(out, a + b, mulMat(A, B, cols))));
  return out;
}

const constant = (M: number[][]): DelayPolynomial => new Map([[0, M]]);

/** Block-diagonal matrix polynomial of one matrix of every model. */
function stack(
  models: readonly DelayStateSpaceModel[],
  key: 'A' | 'B' | 'C' | 'D',
  rows: (m: DelayStateSpaceModel) => number,
  cols: (m: DelayStateSpaceModel) => number
): DelayPolynomial {
  const out: DelayPolynomial = new Map();
  const totalRows = models.reduce((s, m) => s + rows(m), 0);
  const totalCols = models.reduce((s, m) => s + cols(m), 0);
  let top = 0;
  let left = 0;
  for (const m of models) {
    const place = (M: number[][]): number[][] => {
      const W = zerosMat(totalRows, totalCols);
      M.forEach((row, i) =>
        row.forEach((v, j) => {
          W[top + i][left + j] = v;
        })
      );
      return W;
    };
    accumulate(out, 0, place(m[key]));
    for (const t of m.terms) accumulate(out, t.delay, place(t[key]));
    top += rows(m);
    left += cols(m);
  }
  return out;
}

/** `(I - N)^-1` for a delay polynomial `N`, as a finite sum. */
function invertLoop(N: DelayPolynomial, size: number, name: string): DelayPolynomial {
  const now = N.get(0) ?? zerosMat(size, size);
  let base: number[][];
  try {
    base = invertMatrix(subMat(eyeMat(size), now), name);
  } catch {
    throw new RangeError(`${name}: algebraic loop is singular (I - D K is not invertible)`);
  }
  const late: DelayPolynomial = new Map();
  N.forEach((M, tau) => {
    if (tau !== 0) accumulate(late, tau, mulMat(base, M, size));
  });
  const scale = [...late.values()].reduce((s, M) => s + frobeniusNorm(M), 0);
  let sum = constant(base);
  let power = constant(base);
  for (let k = 1; k <= size; k++) {
    if (late.size === 0) return sum;
    power = multiply(late, power, size);
    // Products that cancel up to rounding count as zero.
    const floor = 1e-14 * scale ** k * frobeniusNorm(base);
    for (const [tau, M] of power) if (frobeniusNorm(M) <= floor) power.delete(tau);
    if (power.size === 0) return sum;
    sum = add(sum, power);
  }
  throw new RangeError(
    `${name}: a delayed feedthrough feeds itself, so the loop is a neutral system; ` +
      'use a strictly proper element or pade'
  );
}

/** Channel names of an interconnected delay model. */
export interface ChannelNames {
  /** Input names. */
  inputName?: readonly string[];
  /** Output names. */
  outputName?: readonly string[];
}

/**
 * Close the wiring `u = K y + EIn w`, `z = EOut y` around delay models with stacked inputs
 * and outputs.
 *
 * @param systems - LTI or delay models with a common sample time
 * @param K - Gains from the stacked outputs to the stacked inputs
 * @param EIn - External inputs to stacked inputs
 * @param EOut - Stacked outputs to external outputs
 * @param name - Function name for error messages
 * @param names - Optional channel names of the result
 * @returns Exact delay model
 */
export function interconnectDelays(
  systems: readonly DelaySystemInput[],
  K: number[][],
  EIn: number[][],
  EOut: number[][],
  name: string,
  names: ChannelNames = {}
): DelayStateSpaceModel {
  const models = systems.map((s) => toDelayModel(s));
  models.forEach((m) => assertSameDt(models[0].dt, m.dt, name));
  const n = models.reduce((s, m) => s + m.states, 0);
  const m = models.reduce((s, g) => s + g.inputs, 0);
  const p = models.reduce((s, g) => s + g.outputs, 0);
  const w = EIn[0].length;
  const states = (g: DelayStateSpaceModel): number => g.states;
  const ins = (g: DelayStateSpaceModel): number => g.inputs;
  const outs = (g: DelayStateSpaceModel): number => g.outputs;
  const A = stack(models, 'A', states, states);
  const B = stack(models, 'B', states, ins);
  const C = stack(models, 'C', outs, states);
  const D = stack(models, 'D', outs, ins);
  // y = L (C x + D EIn w), u = K y + EIn w, with L = (I - D K)^-1.
  const L = invertLoop(multiply(D, constant(K), p), p, name);
  const yx = multiply(L, C, n);
  const yw = multiply(multiply(L, D, m), constant(EIn), w);
  const BK = multiply(B, constant(K), p);
  const parts = {
    a: add(A, multiply(BK, yx, n)),
    b: add(multiply(B, constant(EIn), w), multiply(BK, yw, w)),
    c: multiply(constant(EOut), yx, n),
    d: multiply(constant(EOut), yw, w),
  };
  const terms: DelayTerm[] = [];
  for (const key of ['a', 'b', 'c', 'd'] as const) {
    parts[key].forEach((M, delay) => {
      if (delay !== 0) terms.push({ delay, [key]: M });
    });
  }
  return new DelayStateSpaceModel(
    {
      A: parts.a.get(0) ?? zerosMat(n, n),
      B: parts.b.get(0) ?? zerosMat(n, w),
      C: parts.c.get(0) ?? zerosMat(EOut.length, n),
      D: parts.d.get(0) ?? zerosMat(EOut.length, w),
    },
    terms,
    models[0].dt,
    names
  );
}

/** Wiring matrices of a two-system feedback loop `u1 = w + sign y2`, `u2 = y1`, output `y1`. */
export function feedbackWiring(
  inputs: number,
  outputs: number,
  sign: 1 | -1
): { K: number[][]; EIn: number[][]; EOut: number[][] } {
  const K = zerosMat(inputs + outputs, outputs + inputs);
  for (let i = 0; i < inputs; i++) K[i][outputs + i] = sign;
  for (let i = 0; i < outputs; i++) K[inputs + i][i] = 1;
  return {
    K,
    EIn: [...eyeMat(inputs), ...zerosMat(outputs, inputs)],
    EOut: eyeMat(outputs).map((row) => [...row, ...new Array<number>(inputs).fill(0)]),
  };
}

/** Feedback gain `k I` as a static wiring of one system. */
export function gainWiring(
  size: number,
  gain: number
): { K: number[][]; EIn: number[][]; EOut: number[][] } {
  return { K: scaleMat(eyeMat(size), gain), EIn: eyeMat(size), EOut: eyeMat(size) };
}
