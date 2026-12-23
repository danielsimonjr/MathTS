/** Shared interface for linear discrete-time stochastic processes. */
export interface BaseLinearProcess<K extends string> {
  readonly category: 'StochasticProcess';
  readonly kind: K;
  readonly timeType: 'discrete';
  readonly c: number;
  readonly v: number;
  readonly isStationary: boolean;
  readonly isInvertible: boolean;
  /** Exact theoretical mean (stationary mean, or `NaN` for non-stationary integrated processes). */
  readonly mean: (t?: number) => number;
  /** Exact theoretical stationary variance (`NaN` if non-stationary). */
  readonly variance: (t?: number) => number;
  /** Exact theoretical covariance `Cov(X_s, X_t)`. */
  readonly covariance: (s: number, t: number) => number;
  /** Exact theoretical autocovariance at integer lag `h`. */
  readonly autocovariance: (lag: number) => number;
  /** Exact analytical power spectral density `S(omega)` at angular frequency `omega`. */
  readonly spectralDensity: (omega: number) => number;
}
