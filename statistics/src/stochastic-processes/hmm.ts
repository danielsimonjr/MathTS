/**
 * Hidden Markov Models (HMMs):
 * - Wolfram Language surface: `HiddenMarkovProcess`, `FindHiddenMarkovStates`
 * - MATLAB Statistics Toolbox surface: `hmmdecode`, `hmmestimate`, `hmmgenerate`, `hmmtrain`, `hmmviterbi`
 */

import {
  assertDistLike,
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertMatrix2D,
  assertNonNegativeInteger,
  assertPositiveFinite,
  assertPositiveInteger,
  assertRowStochasticMatrix,
  makeRng,
  sampleCategorical,
  type DistLike,
  type ProcessSeedOptions,
} from './helpers.js';

/** Frozen specification of a discrete-time finite-state Hidden Markov Model. */
export interface HiddenMarkovProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'HiddenMarkovProcess';
  readonly timeType: 'discrete';
  readonly numStates: number;
  readonly numSymbols: number | null;
  readonly initialDistribution: readonly number[];
  readonly transitionMatrix: readonly (readonly number[])[];
  readonly emissionMatrix?: readonly (readonly number[])[];
  readonly emissionDistributions?: readonly DistLike[];
  readonly symbols?: readonly (number | string)[];
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Shared options for MATLAB-style HMM functions. */
export interface HMMOptions {
  /**
   * Optional explicit initial state probability vector `P(S_0 = j)`.
   * When omitted in MATLAB functions (`hmmdecode`, `hmmviterbi`, `hmmgenerate`, `hmmtrain`),
   * follows MATLAB's convention that the model begins in state 0 prior to `t = 0` and takes
   * its first transition according to `trans[0]`.
   */
  readonly init?: readonly number[];
  /** Custom symbol alphabet mapping observation tokens to emission column indices `0..M-1`. */
  readonly symbols?: readonly (number | string)[];
  /** Custom state labels mapping hidden state indices `0..N-1` to state names/values. */
  readonly stateNames?: readonly (number | string)[];
}

/** Result of {@link hmmdecode}. */
export interface HMMDecodeResult {
  /** Posterior state probabilities `pStates[i][t] = P(S_t = i | seq)` of shape `N x T`. */
  readonly pStates: readonly (readonly number[])[];
  /** Natural logarithm of the observation sequence probability `ln P(seq)`. */
  readonly logPSeq: number;
  /** Scaled forward variables `forward[i][t]` of shape `N x T`. */
  readonly forward: readonly (readonly number[])[];
  /** Scaled backward variables `backward[i][t]` of shape `N x T`. */
  readonly backward: readonly (readonly number[])[];
  /** Scaling constants `scaling[t]` of length `T` (`logPSeq = sum(log(scaling[t]))`). */
  readonly scaling: readonly number[];
}

/** Result of {@link hmmgenerate}. */
export interface HMMGenerateResult<S = number, T = number> {
  /** Generated emission sequence of length `L`. */
  readonly seq: readonly S[];
  /** Generated hidden state sequence of length `L`. */
  readonly states: readonly T[];
}

/** Options for {@link hmmgenerate}. */
export interface HMMGenerateOptions extends HMMOptions, ProcessSeedOptions {}

/** Options for {@link hmmestimate}. */
export interface HMMEstimateOptions {
  /** Number of hidden states (inferred from max state index + 1 if omitted). */
  readonly numStates?: number;
  /** Number of emission symbols (inferred from max symbol index + 1 if omitted). */
  readonly numSymbols?: number;
  /** Pseudocount matrix added to transition counts prior to row normalization. */
  readonly pseudoTransitions?: readonly (readonly number[])[];
  /** Pseudocount matrix added to emission counts prior to row normalization. */
  readonly pseudoEmissions?: readonly (readonly number[])[];
  /** Custom symbol alphabet. */
  readonly symbols?: readonly (number | string)[];
  /** Custom state alphabet. */
  readonly stateNames?: readonly (number | string)[];
}

/** Result of {@link hmmestimate}. */
export interface HMMEstimateResult {
  /** Estimated `N x N` transition probability matrix. */
  readonly trans: readonly (readonly number[])[];
  /** Estimated `N x M` emission probability matrix. */
  readonly emis: readonly (readonly number[])[];
}

/** Options for {@link hmmtrain}. */
export interface HMMTrainOptions extends HMMOptions {
  /** Maximum number of Baum-Welch EM iterations (default `500`). */
  readonly maxIterations?: number;
  /** Convergence tolerance on log-likelihood and parameter change (default `1e-6`). */
  readonly tolerance?: number;
  /** Pseudocount matrix added to expected transition counts at each M-step. */
  readonly pseudoTransitions?: readonly (readonly number[])[];
  /** Pseudocount matrix added to expected emission counts at each M-step. */
  readonly pseudoEmissions?: readonly (readonly number[])[];
}

/** Result of {@link hmmtrain}. */
export interface HMMTrainResult {
  /** Trained `N x N` transition probability matrix. */
  readonly trans: readonly (readonly number[])[];
  /** Trained `N x M` emission probability matrix. */
  readonly emis: readonly (readonly number[])[];
  /** Updated initial state distribution (when `opts.init` was supplied). */
  readonly init: readonly number[];
  /** Log-likelihood trajectory across EM iterations. */
  readonly logLikelihoods: readonly number[];
  /** Whether the convergence criterion was satisfied within `maxIterations`. */
  readonly converged: boolean;
  /** Number of completed EM iterations. */
  readonly iterations: number;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function resolveSymbolIndices(
  seq: readonly (number | string)[],
  numSymbols: number,
  symbols: readonly (number | string)[] | undefined,
  fn: string
): number[] {
  if (!Array.isArray(seq)) {
    throw new TypeError(`${fn}: seq must be an array`);
  }
  if (seq.length === 0) {
    throw new RangeError(`${fn}: seq must be non-empty`);
  }
  if (symbols !== undefined) {
    if (symbols.length !== numSymbols) {
      throw new RangeError(`${fn}: symbols length ${symbols.length} must equal ${numSymbols}`);
    }
    const indexMap = new Map<number | string, number>();
    for (let j = 0; j < symbols.length; j++) indexMap.set(symbols[j], j);
    return seq.map((tok, t) => {
      const idx = indexMap.get(tok);
      if (idx === undefined) {
        throw new RangeError(`${fn}: unknown symbol '${String(tok)}' at position ${t}`);
      }
      return idx;
    });
  }
  const out = new Array<number>(seq.length);
  for (let t = 0; t < seq.length; t++) {
    const idx = assertNonNegativeInteger(seq[t], `seq[${t}]`, fn);
    if (idx >= numSymbols) {
      throw new RangeError(
        `${fn}: seq[${t}]=${idx} out of range for ${numSymbols} emission symbols`
      );
    }
    out[t] = idx;
  }
  return out;
}

function resolveInitialProbs(
  trans: readonly (readonly number[])[],
  init: readonly number[] | undefined,
  fn: string
): readonly number[] {
  const n = trans.length;
  if (init === undefined) {
    // MATLAB convention: starts in state 0 before t = 0, first transition uses trans[0]
    return trans[0];
  }
  const vec = assertStochasticFiniteVector(init, 'init', fn, n);
  if (vec.length !== n) {
    throw new RangeError(`${fn}: init length ${vec.length} must equal ${n}`);
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    if (vec[i] < -1e-9 || vec[i] > 1 + 1e-9) {
      throw new RangeError(`${fn}: init[${i}] must be in [0, 1]`);
    }
    sum += vec[i];
  }
  if (Math.abs(sum - 1) > 1e-6) {
    throw new RangeError(`${fn}: init must sum to 1 (got ${sum})`);
  }
  return vec;
}

function validateTransEmis(
  trans: unknown,
  emis: unknown,
  fn: string
): {
  readonly A: readonly (readonly number[])[];
  readonly B: readonly (readonly number[])[];
} {
  const A = assertRowStochasticMatrix(trans, 'trans', fn, true);
  const B = assertRowStochasticMatrix(emis, 'emis', fn, false);
  if (B.length !== A.length) {
    throw new RangeError(
      `${fn}: emission matrix row count (${B.length}) must equal transition state count (${A.length})`
    );
  }
  return { A, B };
}

/** Core scaled forward-backward pass accepting arbitrary per-time emission likelihoods `lik[i][t]`. */
function forwardBackwardCore(
  p0: readonly number[],
  A: readonly (readonly number[])[],
  lik: readonly (readonly number[])[]
): HMMDecodeResult {
  const n = A.length;
  const T = lik[0].length;
  const forward: number[][] = Array.from({ length: n }, () => new Array<number>(T).fill(0));
  const backward: number[][] = Array.from({ length: n }, () => new Array<number>(T).fill(0));
  const pStates: number[][] = Array.from({ length: n }, () => new Array<number>(T).fill(0));
  const scaling = new Array<number>(T).fill(0);

  let logPSeq = 0;
  let zeroProb = false;

  // t = 0
  let s0 = 0;
  for (let j = 0; j < n; j++) {
    const val = p0[j] * lik[j][0];
    forward[j][0] = val;
    s0 += val;
  }
  scaling[0] = s0;
  if (s0 > 0) {
    for (let j = 0; j < n; j++) forward[j][0] /= s0;
    logPSeq += Math.log(s0);
  } else {
    zeroProb = true;
    logPSeq = Number.NEGATIVE_INFINITY;
  }

  // t = 1 .. T - 1
  for (let t = 1; t < T; t++) {
    let st = 0;
    for (let j = 0; j < n; j++) {
      let acc = 0;
      for (let i = 0; i < n; i++) {
        acc += forward[i][t - 1] * A[i][j];
      }
      const val = acc * lik[j][t];
      forward[j][t] = val;
      st += val;
    }
    scaling[t] = st;
    if (st > 0) {
      for (let j = 0; j < n; j++) forward[j][t] /= st;
      if (!zeroProb) logPSeq += Math.log(st);
    } else {
      zeroProb = true;
      logPSeq = Number.NEGATIVE_INFINITY;
    }
  }

  // Backward pass
  for (let i = 0; i < n; i++) backward[i][T - 1] = 1;
  for (let t = T - 2; t >= 0; t--) {
    const sNext = scaling[t + 1];
    if (sNext > 0) {
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let j = 0; j < n; j++) {
          acc += A[i][j] * lik[j][t + 1] * backward[j][t + 1];
        }
        backward[i][t] = acc / sNext;
      }
    }
  }

  // Posterior probabilities P(S_t = i | seq) = forward[i][t] * backward[i][t]
  for (let t = 0; t < T; t++) {
    let colSum = 0;
    for (let i = 0; i < n; i++) {
      const p = forward[i][t] * backward[i][t];
      pStates[i][t] = p;
      colSum += p;
    }
    if (colSum > 0) {
      for (let i = 0; i < n; i++) pStates[i][t] /= colSum;
    }
  }

  return Object.freeze({
    pStates: Object.freeze(pStates.map((r) => Object.freeze(r))),
    logPSeq,
    forward: Object.freeze(forward.map((r) => Object.freeze(r))),
    backward: Object.freeze(backward.map((r) => Object.freeze(r))),
    scaling: Object.freeze(scaling),
  });
}

/** Core log-space Viterbi dynamic programming decoder for arbitrary likelihoods `lik[i][t]`. */
function viterbiCore(
  p0: readonly number[],
  A: readonly (readonly number[])[],
  lik: readonly (readonly number[])[]
): number[] {
  const n = A.length;
  const T = lik[0].length;
  const logA: number[][] = A.map((row) =>
    row.map((v) => (v > 0 ? Math.log(v) : Number.NEGATIVE_INFINITY))
  );
  const dpPrev = new Array<number>(n);
  const dpCurr = new Array<number>(n);
  const ptr: Int32Array[] = Array.from({ length: T }, () => new Int32Array(n));

  for (let j = 0; j < n; j++) {
    const lp = p0[j] > 0 ? Math.log(p0[j]) : Number.NEGATIVE_INFINITY;
    const le = lik[j][0] > 0 ? Math.log(lik[j][0]) : Number.NEGATIVE_INFINITY;
    dpPrev[j] = lp + le;
  }

  for (let t = 1; t < T; t++) {
    for (let j = 0; j < n; j++) {
      let bestScore = Number.NEGATIVE_INFINITY;
      let bestPrev = 0;
      for (let i = 0; i < n; i++) {
        const candidate = dpPrev[i] + logA[i][j];
        if (candidate > bestScore) {
          bestScore = candidate;
          bestPrev = i;
        }
      }
      const le = lik[j][t] > 0 ? Math.log(lik[j][t]) : Number.NEGATIVE_INFINITY;
      dpCurr[j] = bestScore + le;
      ptr[t][j] = bestPrev;
    }
    for (let j = 0; j < n; j++) dpPrev[j] = dpCurr[j];
  }

  let bestLast = 0;
  let bestVal = dpPrev[0];
  for (let j = 1; j < n; j++) {
    if (dpPrev[j] > bestVal) {
      bestVal = dpPrev[j];
      bestLast = j;
    }
  }

  const states = new Array<number>(T);
  states[T - 1] = bestLast;
  for (let t = T - 1; t >= 1; t--) {
    states[t - 1] = ptr[t][states[t]];
  }
  return states;
}

// ---------------------------------------------------------------------------
// Public Wolfram-style HMM Surface
// ---------------------------------------------------------------------------

/**
 * Construct a finite-state Hidden Markov Process with initial state/distribution `init`,
 * row-stochastic transition matrix `transitionMatrix`, and either a row-stochastic discrete
 * `emissionMatrix` or an array of per-state emission distribution objects (`DistLike[]`).
 */
export function HiddenMarkovProcess(
  init: number | readonly number[],
  transitionMatrix: readonly (readonly number[])[],
  emissions: readonly (readonly number[])[] | readonly DistLike[],
  opts?: { readonly symbols?: readonly (number | string)[] }
): HiddenMarkovProcessSpec {
  const A = assertRowStochasticMatrix(
    transitionMatrix,
    'transitionMatrix',
    'HiddenMarkovProcess',
    true
  );
  const n = A.length;

  let p0: readonly number[];
  if (typeof init === 'number') {
    const idx = assertNonNegativeInteger(init, 'init', 'HiddenMarkovProcess');
    if (idx >= n) {
      throw new RangeError(
        `HiddenMarkovProcess: initial state ${idx} out of range for ${n} states`
      );
    }
    const vec = new Array<number>(n).fill(0);
    vec[idx] = 1;
    p0 = Object.freeze(vec);
  } else {
    p0 = resolveInitialProbs(A, init, 'HiddenMarkovProcess');
  }

  if (!Array.isArray(emissions) || emissions.length !== n) {
    throw new TypeError(
      `HiddenMarkovProcess: emissions must be an array of length ${n} (rows or distributions)`
    );
  }

  const isDiscreteMatrix = Array.isArray(emissions[0]);
  if (isDiscreteMatrix) {
    const B = assertRowStochasticMatrix(emissions, 'emissionMatrix', 'HiddenMarkovProcess', false);
    const numSymbols = B[0].length;
    const symbols = opts?.symbols ? Object.freeze([...opts.symbols]) : undefined;
    if (symbols && symbols.length !== numSymbols) {
      throw new RangeError(
        `HiddenMarkovProcess: symbols length ${symbols.length} must equal ${numSymbols}`
      );
    }
    return Object.freeze({
      category: 'StochasticProcess',
      kind: 'HiddenMarkovProcess',
      timeType: 'discrete',
      numStates: n,
      numSymbols,
      initialDistribution: p0,
      transitionMatrix: A,
      emissionMatrix: B,
      ...(symbols ? { symbols } : {}),
      mean: () => Number.NaN,
      variance: () => Number.NaN,
      covariance: () => Number.NaN,
    });
  }

  const dists = (emissions as readonly unknown[]).map((d, i) =>
    assertDistLike(d, `emissions[${i}]`, 'HiddenMarkovProcess')
  );
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'HiddenMarkovProcess',
    timeType: 'discrete',
    numStates: n,
    numSymbols: null,
    initialDistribution: p0,
    transitionMatrix: A,
    emissionDistributions: Object.freeze(dists),
    mean: () => Number.NaN,
    variance: () => Number.NaN,
    covariance: () => Number.NaN,
  });
}

/**
 * Find the most probable hidden state sequence for `observations` under a {@link HiddenMarkovProcess}.
 *
 * Supports `method = 'Viterbi'` (default, global MAP path) or `'PosteriorDecoding'` / `'Posterior'`
 * (pointwise marginal MAP `argmax_i P(S_t = i | observations)`).
 */
export function FindHiddenMarkovStates(
  observations: readonly (number | string)[],
  hmm: HiddenMarkovProcessSpec,
  method: 'Viterbi' | 'PosteriorDecoding' | 'Posterior' = 'Viterbi'
): number[] {
  if (typeof hmm !== 'object' || hmm === null || hmm.kind !== 'HiddenMarkovProcess') {
    throw new TypeError('FindHiddenMarkovStates: expected a HiddenMarkovProcess');
  }
  if (!Array.isArray(observations) || observations.length === 0) {
    throw new RangeError('FindHiddenMarkovStates: observations must be a non-empty array');
  }

  const n = hmm.numStates;
  const T = observations.length;
  const lik: number[][] = Array.from({ length: n }, () => new Array<number>(T));

  if (hmm.emissionMatrix) {
    const seqIdx = resolveSymbolIndices(
      observations,
      hmm.emissionMatrix[0].length,
      hmm.symbols,
      'FindHiddenMarkovStates'
    );
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < T; t++) lik[i][t] = hmm.emissionMatrix[i][seqIdx[t]];
    }
  } else if (hmm.emissionDistributions) {
    for (let t = 0; t < T; t++) {
      const obs = requireStochasticFinite(
        observations[t],
        `observations[${t}]`,
        'FindHiddenMarkovStates'
      );
      for (let i = 0; i < n; i++) {
        const dist = hmm.emissionDistributions[i];
        if (typeof dist.pdf !== 'function') {
          throw new TypeError(
            `FindHiddenMarkovStates: emission distribution ${i} must provide a pdf(x) method`
          );
        }
        lik[i][t] = Math.max(0, dist.pdf(obs));
      }
    }
  } else {
    throw new TypeError('FindHiddenMarkovStates: HMM lacks emission matrix or distributions');
  }

  if (method === 'Viterbi') {
    return viterbiCore(hmm.initialDistribution, hmm.transitionMatrix, lik);
  }
  if (method === 'PosteriorDecoding' || method === 'Posterior') {
    const decoded = forwardBackwardCore(hmm.initialDistribution, hmm.transitionMatrix, lik);
    const states = new Array<number>(T);
    for (let t = 0; t < T; t++) {
      let best = 0;
      let bestP = decoded.pStates[0][t];
      for (let i = 1; i < n; i++) {
        if (decoded.pStates[i][t] > bestP) {
          bestP = decoded.pStates[i][t];
          best = i;
        }
      }
      states[t] = best;
    }
    return states;
  }
  throw new RangeError(
    `FindHiddenMarkovStates: unknown method '${String(method)}' (expected 'Viterbi' or 'PosteriorDecoding')`
  );
}

// ---------------------------------------------------------------------------
// Public MATLAB-style HMM Surface
// ---------------------------------------------------------------------------

/**
 * Compute posterior state probabilities and sequence log-likelihood via the scaled
 * forward-backward algorithm (MATLAB `hmmdecode` parity).
 *
 * When `opts.init` is omitted, uses MATLAB's initial-state convention (starts in state 0
 * prior to `t = 0`, so `P(S_0 = j) = trans[0][j]`). Pass `opts.init` to supply an explicit
 * initial distribution `P(S_0 = j)`.
 */
export function hmmdecode(
  seq: readonly (number | string)[],
  trans: readonly (readonly number[])[],
  emis: readonly (readonly number[])[],
  opts?: HMMOptions
): HMMDecodeResult {
  const { A, B } = validateTransEmis(trans, emis, 'hmmdecode');
  const seqIdx = resolveSymbolIndices(seq, B[0].length, opts?.symbols, 'hmmdecode');
  const p0 = resolveInitialProbs(A, opts?.init, 'hmmdecode');
  const n = A.length;
  const T = seqIdx.length;
  const lik: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: T }, (__, t) => B[i][seqIdx[t]])
  );
  return forwardBackwardCore(p0, A, lik);
}

/**
 * Compute the most probable hidden state sequence for `seq` via the log-space Viterbi
 * algorithm (MATLAB `hmmviterbi` parity).
 */
export function hmmviterbi(
  seq: readonly (number | string)[],
  trans: readonly (readonly number[])[],
  emis: readonly (readonly number[])[],
  opts?: HMMOptions
): (number | string)[] {
  const { A, B } = validateTransEmis(trans, emis, 'hmmviterbi');
  const seqIdx = resolveSymbolIndices(seq, B[0].length, opts?.symbols, 'hmmviterbi');
  const p0 = resolveInitialProbs(A, opts?.init, 'hmmviterbi');
  const n = A.length;
  const T = seqIdx.length;
  const lik: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: T }, (__, t) => B[i][seqIdx[t]])
  );
  const raw = viterbiCore(p0, A, lik);
  if (opts?.stateNames !== undefined) {
    if (opts.stateNames.length !== n) {
      throw new RangeError(
        `hmmviterbi: stateNames length ${opts.stateNames.length} must equal ${n}`
      );
    }
    return raw.map((s) => opts.stateNames![s]);
  }
  return raw;
}

/**
 * Generate a random sequence of emissions and hidden states of length `L` from an HMM
 * (MATLAB `hmmgenerate` parity).
 */
export function hmmgenerate(
  length: number,
  trans: readonly (readonly number[])[],
  emis: readonly (readonly number[])[],
  opts?: HMMGenerateOptions
): HMMGenerateResult<number | string, number | string> {
  const L = assertNonNegativeInteger(length, 'length', 'hmmgenerate');
  const { A, B } = validateTransEmis(trans, emis, 'hmmgenerate');
  const n = A.length;
  const m = B[0].length;
  const p0 = resolveInitialProbs(A, opts?.init, 'hmmgenerate');
  if (opts?.symbols !== undefined && opts.symbols.length !== m) {
    throw new RangeError(`hmmgenerate: symbols length ${opts.symbols.length} must equal ${m}`);
  }
  if (opts?.stateNames !== undefined && opts.stateNames.length !== n) {
    throw new RangeError(
      `hmmgenerate: stateNames length ${opts.stateNames.length} must equal ${n}`
    );
  }

  const rng = makeRng(opts?.seed);
  const seq: (number | string)[] = new Array(L);
  const states: (number | string)[] = new Array(L);

  let curState = -1;
  for (let t = 0; t < L; t++) {
    curState = t === 0 ? sampleCategorical(p0, rng) : sampleCategorical(A[curState], rng);
    const symIdx = sampleCategorical(B[curState], rng);
    states[t] = opts?.stateNames ? opts.stateNames[curState] : curState;
    seq[t] = opts?.symbols ? opts.symbols[symIdx] : symIdx;
  }

  return Object.freeze({
    seq: Object.freeze(seq),
    states: Object.freeze(states),
  });
}

/**
 * Compute maximum-likelihood transition and emission matrices from observed `seq` and
 * known hidden `states` (MATLAB `hmmestimate` parity).
 */
export function hmmestimate(
  seq: readonly (number | string)[],
  states: readonly (number | string)[],
  opts?: HMMEstimateOptions
): HMMEstimateResult {
  if (!Array.isArray(seq) || !Array.isArray(states)) {
    throw new TypeError('hmmestimate: seq and states must be arrays');
  }
  if (seq.length === 0 || states.length === 0) {
    throw new RangeError('hmmestimate: seq and states must be non-empty');
  }
  if (seq.length !== states.length) {
    throw new RangeError(
      `hmmestimate: seq (${seq.length}) and states (${states.length}) must have equal length`
    );
  }

  // Resolve state indices
  let stateIdx: number[];
  let numStates: number;
  if (opts?.stateNames !== undefined) {
    numStates = opts.stateNames.length;
    const map = new Map<number | string, number>();
    for (let i = 0; i < numStates; i++) map.set(opts.stateNames[i], i);
    stateIdx = states.map((s, t) => {
      const idx = map.get(s);
      if (idx === undefined)
        throw new RangeError(`hmmestimate: unknown state '${String(s)}' at ${t}`);
      return idx;
    });
  } else {
    stateIdx = states.map((s, t) => assertNonNegativeInteger(s, `states[${t}]`, 'hmmestimate'));
    const maxS = Math.max(...stateIdx);
    numStates =
      opts?.numStates ?? (opts?.pseudoTransitions ? opts.pseudoTransitions.length : maxS + 1);
    if (numStates <= maxS) {
      throw new RangeError(
        `hmmestimate: numStates (${numStates}) must exceed max state index (${maxS})`
      );
    }
  }

  // Resolve symbol indices
  let seqIdx: number[];
  let numSymbols: number;
  if (opts?.symbols !== undefined) {
    numSymbols = opts.symbols.length;
    seqIdx = resolveSymbolIndices(seq, numSymbols, opts.symbols, 'hmmestimate');
  } else {
    seqIdx = seq.map((s, t) => assertNonNegativeInteger(s, `seq[${t}]`, 'hmmestimate'));
    const maxM = Math.max(...seqIdx);
    numSymbols =
      opts?.numSymbols ??
      (opts?.pseudoEmissions && opts.pseudoEmissions[0]
        ? opts.pseudoEmissions[0].length
        : maxM + 1);
    if (numSymbols <= maxM) {
      throw new RangeError(
        `hmmestimate: numSymbols (${numSymbols}) must exceed max symbol index (${maxM})`
      );
    }
  }

  const transCounts: number[][] = Array.from({ length: numStates }, () =>
    new Array<number>(numStates).fill(0)
  );
  const emisCounts: number[][] = Array.from({ length: numStates }, () =>
    new Array<number>(numSymbols).fill(0)
  );

  if (opts?.pseudoTransitions) {
    const pt = assertMatrix2D(opts.pseudoTransitions, 'pseudoTransitions', 'hmmestimate', true);
    if (pt.length !== numStates) {
      throw new RangeError(`hmmestimate: pseudoTransitions must be ${numStates}x${numStates}`);
    }
    for (let i = 0; i < numStates; i++) {
      for (let j = 0; j < numStates; j++) {
        if (pt[i][j] < 0)
          throw new RangeError('hmmestimate: pseudoTransitions entries must be >= 0');
        transCounts[i][j] += pt[i][j];
      }
    }
  }
  if (opts?.pseudoEmissions) {
    const pe = assertMatrix2D(opts.pseudoEmissions, 'pseudoEmissions', 'hmmestimate', false);
    if (pe.length !== numStates || pe[0].length !== numSymbols) {
      throw new RangeError(`hmmestimate: pseudoEmissions must be ${numStates}x${numSymbols}`);
    }
    for (let i = 0; i < numStates; i++) {
      for (let k = 0; k < numSymbols; k++) {
        if (pe[i][k] < 0) throw new RangeError('hmmestimate: pseudoEmissions entries must be >= 0');
        emisCounts[i][k] += pe[i][k];
      }
    }
  }

  for (let t = 0; t < seqIdx.length; t++) {
    emisCounts[stateIdx[t]][seqIdx[t]] += 1;
    if (t > 0) {
      transCounts[stateIdx[t - 1]][stateIdx[t]] += 1;
    }
  }

  const trans = transCounts.map((row) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Object.freeze(sum > 0 ? row.map((v) => v / sum) : row.map(() => 0));
  });
  const emis = emisCounts.map((row) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Object.freeze(sum > 0 ? row.map((v) => v / sum) : row.map(() => 0));
  });

  return Object.freeze({
    trans: Object.freeze(trans),
    emis: Object.freeze(emis),
  });
}

/**
 * Train HMM transition and emission matrices from one or more observation sequences
 * using the Baum-Welch EM algorithm (MATLAB `hmmtrain` parity).
 */
export function hmmtrain(
  seqs: readonly (number | string)[] | readonly (readonly (number | string)[])[],
  transGuess: readonly (readonly number[])[],
  emisGuess: readonly (readonly number[])[],
  opts?: HMMTrainOptions
): HMMTrainResult {
  const { A: initA, B: initB } = validateTransEmis(transGuess, emisGuess, 'hmmtrain');
  const n = initA.length;
  const m = initB[0].length;
  const maxIterations =
    opts?.maxIterations !== undefined
      ? assertPositiveInteger(opts.maxIterations, 'maxIterations', 'hmmtrain')
      : 500;
  const tolerance =
    opts?.tolerance !== undefined
      ? assertPositiveFinite(opts.tolerance, 'tolerance', 'hmmtrain')
      : 1e-6;

  if (!Array.isArray(seqs) || seqs.length === 0) {
    throw new RangeError('hmmtrain: seqs must be a non-empty sequence or array of sequences');
  }
  const rawSeqs: readonly (readonly (number | string)[])[] = Array.isArray(seqs[0])
    ? (seqs as readonly (readonly (number | string)[])[])
    : [seqs as readonly (number | string)[]];

  const encodedSeqs = rawSeqs.map((s) => resolveSymbolIndices(s, m, opts?.symbols, 'hmmtrain'));

  const pseudoTR = opts?.pseudoTransitions
    ? assertMatrix2D(opts.pseudoTransitions, 'pseudoTransitions', 'hmmtrain', true)
    : null;
  const pseudoEM = opts?.pseudoEmissions
    ? assertMatrix2D(opts.pseudoEmissions, 'pseudoEmissions', 'hmmtrain', false)
    : null;

  if (pseudoTR && pseudoTR.length !== n) {
    throw new RangeError(`hmmtrain: pseudoTransitions must be ${n}x${n}`);
  }
  if (pseudoEM && (pseudoEM.length !== n || pseudoEM[0].length !== m)) {
    throw new RangeError(`hmmtrain: pseudoEmissions must be ${n}x${m}`);
  }

  const hasExplicitInit = opts?.init !== undefined;
  let A: number[][] = initA.map((r) => [...r]);
  let B: number[][] = initB.map((r) => [...r]);
  let pi: number[] = hasExplicitInit
    ? [...resolveInitialProbs(initA, opts.init, 'hmmtrain')]
    : [...A[0]];

  const logLikelihoods: number[] = [];
  let prevLL = Number.NEGATIVE_INFINITY;
  let converged = false;
  let iter = 0;

  for (; iter < maxIterations; iter++) {
    const trAcc: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => (pseudoTR ? pseudoTR[i][j] : 0))
    );
    const emAcc: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: m }, (__, k) => (pseudoEM ? pseudoEM[i][k] : 0))
    );
    const piAcc = new Array<number>(n).fill(0);

    let totalLL = 0;

    for (const seqIdx of encodedSeqs) {
      const T = seqIdx.length;
      const lik: number[][] = Array.from({ length: n }, (_, i) =>
        Array.from({ length: T }, (__, t) => B[i][seqIdx[t]])
      );
      const p0 = hasExplicitInit ? pi : A[0];
      const fb = forwardBackwardCore(p0, A, lik);
      totalLL += fb.logPSeq;
      if (!Number.isFinite(fb.logPSeq)) continue;

      // Initial state expected counts
      for (let j = 0; j < n; j++) {
        piAcc[j] += fb.pStates[j][0];
        if (!hasExplicitInit) {
          // MATLAB convention: implicit transition from state 0 into S_0
          trAcc[0][j] += fb.pStates[j][0];
        }
      }

      // Emission expected counts
      for (let t = 0; t < T; t++) {
        const sym = seqIdx[t];
        for (let i = 0; i < n; i++) {
          emAcc[i][sym] += fb.pStates[i][t];
        }
      }

      // Transition expected counts xi_t(i, j)
      for (let t = 0; t < T - 1; t++) {
        const sNext = fb.scaling[t + 1];
        if (!(sNext > 0)) continue;
        const nextSym = seqIdx[t + 1];
        for (let i = 0; i < n; i++) {
          const fi = fb.forward[i][t];
          if (fi === 0) continue;
          for (let j = 0; j < n; j++) {
            trAcc[i][j] += (fi * A[i][j] * B[j][nextSym] * fb.backward[j][t + 1]) / sNext;
          }
        }
      }
    }

    logLikelihoods.push(totalLL);

    // M-step: normalize rows
    const nextA: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const nextB: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
    const nextPi = new Array<number>(n).fill(0);

    let maxDelta = 0;
    for (let i = 0; i < n; i++) {
      const trSum = trAcc[i].reduce((a, b) => a + b, 0);
      for (let j = 0; j < n; j++) {
        nextA[i][j] = trSum > 0 ? trAcc[i][j] / trSum : A[i][j];
        const diff = Math.abs(nextA[i][j] - A[i][j]);
        if (diff > maxDelta) maxDelta = diff;
      }
      const emSum = emAcc[i].reduce((a, b) => a + b, 0);
      for (let k = 0; k < m; k++) {
        nextB[i][k] = emSum > 0 ? emAcc[i][k] / emSum : B[i][k];
        const diff = Math.abs(nextB[i][k] - B[i][k]);
        if (diff > maxDelta) maxDelta = diff;
      }
    }

    if (hasExplicitInit) {
      const piSum = piAcc.reduce((a, b) => a + b, 0);
      for (let i = 0; i < n; i++) {
        nextPi[i] = piSum > 0 ? piAcc[i] / piSum : pi[i];
      }
      pi = nextPi;
    } else {
      pi = [...nextA[0]];
    }

    A = nextA;
    B = nextB;

    const llChange = Math.abs(totalLL - prevLL) / (1 + Math.abs(prevLL === -Infinity ? 0 : prevLL));
    if (iter > 0 && llChange < tolerance && maxDelta < tolerance) {
      converged = true;
      iter++;
      break;
    }
    prevLL = totalLL;
  }

  return Object.freeze({
    trans: Object.freeze(A.map((r) => Object.freeze(r))),
    emis: Object.freeze(B.map((r) => Object.freeze(r))),
    init: Object.freeze(pi),
    logLikelihoods: Object.freeze(logLikelihoods),
    converged,
    iterations: iter,
  });
}
