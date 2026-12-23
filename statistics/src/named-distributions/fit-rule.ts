/**
 * The types that `fitdist` and its tables of fit rules share.
 *
 * @packageDocumentation
 */
import { type KernelDistOptions } from '../families/parametric-families/data-families.js';
import { type FitScale } from './maximum-likelihood.js';

/** Options of {@link fitdist}. */
export interface FitdistOptions {
  /** 1 (or `true`) for a right-censored observation, 0 for an exact one. */
  censoring?: ArrayLike<number | boolean>;
  /** Non-negative integer count of each observation (default: 1 each). */
  frequency?: ArrayLike<number>;
  /** Number of trials of a `'Binomial'` fit (default 1). */
  ntrials?: number;
  /** Known threshold of a `'GeneralizedPareto'` fit (default 0). */
  theta?: number;
  /** Known location of a `'HalfNormal'` fit (default 0). */
  mu?: number;
  /** Kernel of a `'Kernel'` fit. */
  kernel?: KernelDistOptions['kernel'];
  /** Bandwidth of a `'Kernel'` fit. */
  bandwidth?: number;
  /** Support of a `'Kernel'` fit. */
  support?: KernelDistOptions['support'];
}

/** Weighted sample that a fit reads. */
export interface FitData {
  x: number[];
  censored: boolean[];
  freq: number[];
  /** Number of observations, with multiplicity. */
  n: number;
  /** Number of exact (not censored) observations. */
  events: number;
  isComplete: boolean;
}

/** How one family is fitted. */
export interface FitRule {
  /** Whether an observation can come from the family. */
  accepts: (x: number) => boolean;
  /** Message for an observation that cannot. */
  requires: string;
  /** Free coordinate of each parameter. */
  scales: readonly FitScale[];
  /** Start values; for `closed` they are the estimates of complete data. */
  start: (d: FitData, fixed: readonly (number | undefined)[]) => number[];
  /** Whether `start` is the exact estimate when no observation is censored. */
  closed?: boolean;
  /** Fixed parameters from the options. */
  fixed?: (options: FitdistOptions) => (number | undefined)[];
  /** Exact confidence limits; `undefined` asks for Wald limits. */
  exactLimits?: (d: FitData, values: readonly number[], alpha: number) => Limits | undefined;
  /** Scale of the Wald limits, when it is not `scales`. */
  waldScales?: readonly FitScale[];
}

/** Lower and upper limit of each parameter. */
export type Limits = [number, number][];
