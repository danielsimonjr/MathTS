/**
 * Maximum likelihood by Newton's method with exact derivatives, and the observed information.
 *
 * @packageDocumentation
 */
import {
  invertPositiveDefinite,
  minimizeLikelihood,
  type FitScale,
} from '../named-distributions/maximum-likelihood.js';
import { expJet, parameterJet, composeJet, type ParameterJet } from './parameter-jets.js';

/** Negative log-likelihood as a function of the free parameters. */
export type JetObjective = (parameters: readonly ParameterJet[]) => ParameterJet;

/** The rows of the Hessian of a jet. */
export function hessianRows({ g, h }: ParameterJet): number[][] {
  return g.map((_, i) => h.slice(i * g.length, (i + 1) * g.length));
}

/** The jet of `nll` in its own parameters at `values`. */
export const evaluateObjective = (nll: JetObjective, values: readonly number[]): ParameterJet =>
  nll(values.map((v, i) => parameterJet(v, i, values.length)));

/** The parameter as a function of its free coordinate. */
function fromFreeJet(scale: FitScale, u: ParameterJet): ParameterJet {
  if (scale === 'real') return u;
  if (scale === 'log') return expJet(u);
  const p = 1 / (1 + Math.exp(-u.v));
  return composeJet(u, p, p * (1 - p), p * (1 - p) * (1 - 2 * p));
}

const toFree = (scale: FitScale, v: number): number =>
  scale === 'log' ? Math.log(v) : scale === 'logit' ? Math.log(v / (1 - v)) : v;

const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((acc, v, i) => acc + v * b[i], 0);

/** Damped Newton steps in the free coordinates; `null` when they do not reach a minimum. */
function newton(f: (u: readonly number[]) => ParameterJet, start: number[]): number[] | null {
  let u = start;
  let at = f(u);
  let last = Infinity;
  for (let iteration = 0; iteration < 200; iteration++) {
    if (!Number.isFinite(at.v) || !at.g.every(Number.isFinite)) return null;
    const inverse = invertPositiveDefinite(hessianRows(at));
    if (!inverse) return null;
    const step = inverse.map((row) => -dot(row, at.g));
    // Twice the distance to the minimum of the quadratic model, in units of the log-likelihood.
    const decrement = -dot(at.g, step);
    if (!(decrement >= 0)) return decrement > -1e-20 ? u : null;
    if (decrement < 1e-8) {
      // Newton's method converges quadratically here: stop when rounding ends the progress.
      if (decrement === 0 || decrement >= last) return u;
      last = decrement;
      u = u.map((v, i) => v + step[i]);
      at = f(u);
      continue;
    }
    last = Infinity;
    let scale = 1;
    for (; scale > 1e-9; scale /= 2) {
      const trial = u.map((v, i) => v + scale * step[i]);
      const next = f(trial);
      if (next.v <= at.v - 1e-4 * scale * decrement) {
        u = trial;
        at = next;
        break;
      }
    }
    // For data far from 0 compared with their spread, rounding ends the progress earlier.
    if (scale <= 1e-9) return decrement < 1e-5 ? u : null;
  }
  return null;
}

/**
 * Minimize a negative log-likelihood with exact derivatives.
 *
 * @param nll - Objective of the natural parameters
 * @param start - Valid start values
 * @param scales - Free coordinate of each parameter
 * @returns The parameters, or `null` when the search finds no interior minimum
 */
export function solveLikelihood(
  nll: JetObjective,
  start: readonly number[],
  scales: readonly FitScale[]
): number[] | null {
  const d = start.length;
  const natural = (u: readonly number[]): ParameterJet[] =>
    u.map((v, i) => fromFreeJet(scales[i], parameterJet(v, i, d)));
  const f = (u: readonly number[]): ParameterJet => nll(natural(u));
  const solve = (x: readonly number[]): number[] | null =>
    newton(
      f,
      x.map((v, i) => toFree(scales[i], v))
    );
  const value = (x: readonly number[]): number => evaluateObjective(nll, x).v;
  const free = solve(start) ?? solve(minimizeLikelihood(value, start, scales));
  return free && natural(free).map((p) => p.v);
}
