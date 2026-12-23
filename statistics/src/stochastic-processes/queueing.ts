/**
 * Queueing theory processes and exact steady-state performance formulas:
 * `ErlangB`, `ErlangC`, `QueueingProcess`, `QueueingNetworkProcess`, and `QueueProperties`.
 */

import { lgammaNumber } from '@danielsimonjr/mathts-core/internal';
import { gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import {
  assertDistLike,
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertMatrix2D,
  assertNonNegativeFinite,
  assertPositiveFinite,
  assertPositiveInteger,
  solveLinear,
  type DistLike,
} from './helpers.js';

/** Queueing discipline classification. */
export type QueueKind = 'M/M/1' | 'M/M/c' | 'M/M/c/k' | 'M/M/c/k/m' | 'M/G/1' | 'G/M/1' | 'G/G/1';

/** Frozen specification of a single-station queueing process. */
export interface QueueingProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'QueueingProcess';
  readonly timeType: 'continuous';
  readonly queueType: QueueKind;
  readonly arrivalRate: number;
  readonly serviceRate: number;
  readonly arrivalDistribution?: DistLike;
  readonly serviceDistribution?: DistLike;
  readonly servers: number;
  readonly capacity: number;
  readonly population: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of an open Jackson or closed Gordon-Newell queueing network. */
export interface QueueingNetworkProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'QueueingNetworkProcess';
  readonly timeType: 'continuous';
  readonly networkType: 'open' | 'closed';
  readonly numNodes: number;
  readonly externalArrivals: readonly number[];
  readonly routingMatrix: readonly (readonly number[])[];
  readonly serviceRates: readonly number[];
  readonly servers: readonly number[];
  readonly totalJobs?: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Steady-state performance metrics for a single queue node. */
export interface SingleQueuePropertiesResult {
  readonly queueType: QueueKind;
  readonly stable: boolean;
  readonly arrivalRate: number;
  readonly effectiveArrivalRate: number;
  readonly serviceRate: number;
  readonly servers: number;
  readonly capacity: number;
  readonly population: number;
  readonly utilization: number;
  readonly throughput: number;
  readonly emptyProbability: number;
  readonly blockingProbability: number;
  readonly waitingProbability: number;
  readonly meanSystemSize: number;
  readonly meanQueueLength: number;
  readonly meanBusyServers: number;
  readonly meanSystemTime: number;
  readonly meanWaitingTime: number;
  readonly varianceSystemSize: number;
  readonly stateProbabilities?: readonly number[];
}

/** Steady-state performance metrics for a queueing network. */
export interface NetworkQueuePropertiesResult {
  readonly networkType: 'open' | 'closed';
  readonly numNodes: number;
  readonly stable: boolean;
  readonly effectiveArrivalRates: readonly number[];
  readonly utilizations: readonly number[];
  readonly totalThroughput: number;
  readonly totalMeanSystemSize: number;
  readonly totalMeanQueueLength: number;
  readonly totalMeanSystemTime: number;
  readonly nodes: readonly SingleQueuePropertiesResult[];
}

// ---------------------------------------------------------------------------
// Erlang B and Erlang C
// ---------------------------------------------------------------------------

/**
 * Largest integer server count that `ErlangB` evaluates with the stepwise recurrence.
 * `ErlangB(1e7, 3)` took about 70 ms. Above this count, and for any count that is not a
 * safe integer, the recurrence cannot finish: once the index reaches `2^53`, `k++` no
 * longer advances. Those cases use the incomplete-gamma continuation already used for a
 * non-integer server count.
 */
const MAX_ERLANG_RECURRENCE = 10_000_000;

function erlangBFromGamma(servers: number, traffic: number): number {
  // B(c, a) = (a^c e^(-a) / Gamma(c + 1)) / Q(c + 1, a)
  const q = gammaincpScalar(servers + 1, traffic);
  if (!(q > 0)) return 1;
  const logNum = servers * Math.log(traffic) - traffic - lgammaNumber(servers + 1);
  return Math.exp(logNum) / q;
}

/**
 * Compute the Erlang B blocking (loss) probability for an `M/M/c/c` loss system
 * with `c` servers and offered traffic intensity `a = lambda / mu >= 0`.
 *
 * Uses the exact overflow-free recursion `B(0, a) = 1`,
 * `B(k, a) = a * B(k - 1, a) / (k + a * B(k - 1, a))` for non-negative integers `c`,
 * and the exact incomplete-gamma continuation for non-integer real `c > 0`.
 */
export function ErlangB(c: number, a: number): number {
  const servers = assertNonNegativeFinite(c, 'c', 'ErlangB');
  const traffic = assertNonNegativeFinite(a, 'a', 'ErlangB');
  if (servers === 0) return 1;
  if (traffic === 0) return 0;

  if (
    Number.isInteger(servers) &&
    Number.isSafeInteger(servers) &&
    servers <= MAX_ERLANG_RECURRENCE
  ) {
    let b = 1;
    for (let k = 1; k <= servers; k++) {
      b = (traffic * b) / (k + traffic * b);
    }
    return b;
  }

  return erlangBFromGamma(servers, traffic);
}

/**
 * Compute the Erlang C queueing (delay) probability `P(W_q > 0)` for an `M/M/c` queue
 * with `c >= 1` servers and offered traffic `0 <= a <= c`.
 *
 * Uses the exact identity `C(c, a) = c * B(c, a) / (c - a * (1 - B(c, a)))`.
 */
export function ErlangC(c: number, a: number): number {
  const servers = assertPositiveFinite(c, 'c', 'ErlangC');
  const traffic = assertNonNegativeFinite(a, 'a', 'ErlangC');
  if (traffic > servers) {
    throw new RangeError(
      `ErlangC: offered traffic a (${traffic}) must not exceed server count c (${servers})`
    );
  }
  if (traffic === 0) return 0;
  if (traffic === servers) return 1;
  const b = ErlangB(servers, traffic);
  const den = servers - traffic * (1 - b);
  return (servers * b) / den;
}

// ---------------------------------------------------------------------------
// Single-station QueueingProcess & exact steady-state solver
// ---------------------------------------------------------------------------

function computeSingleQueueProperties(q: QueueingProcessSpec): SingleQueuePropertiesResult {
  const { queueType, arrivalRate, serviceRate, servers, capacity, population } = q;

  // Finite-state birth-death queue: M/M/c/k or M/M/c/k/m
  if (queueType === 'M/M/c/k' || queueType === 'M/M/c/k/m') {
    const isFinitePop = Number.isFinite(population);
    const maxState = isFinitePop ? Math.min(capacity, population) : capacity;
    // Use log-weights to stay overflow-free even for large capacity
    const logW = new Array<number>(maxState + 1);
    logW[0] = 0;
    let maxLogW = 0;
    for (let n = 1; n <= maxState; n++) {
      const birthRate = isFinitePop ? (population - n + 1) * arrivalRate : arrivalRate;
      const deathRate = Math.min(n, servers) * serviceRate;
      logW[n] = logW[n - 1] + Math.log(birthRate / deathRate);
      if (logW[n] > maxLogW) maxLogW = logW[n];
    }
    let sumW = 0;
    const probs = new Array<number>(maxState + 1);
    for (let n = 0; n <= maxState; n++) {
      probs[n] = Math.exp(logW[n] - maxLogW);
      sumW += probs[n];
    }
    for (let n = 0; n <= maxState; n++) probs[n] /= sumW;

    let L = 0;
    let L2 = 0;
    let Lq = 0;
    let Ls = 0;
    let effLambda = 0;
    let waitUncond = 0;
    for (let n = 0; n <= maxState; n++) {
      const p = probs[n];
      L += n * p;
      L2 += n * n * p;
      if (n > servers) Lq += (n - servers) * p;
      Ls += Math.min(n, servers) * p;
      if (n < maxState) {
        const rateN = isFinitePop ? (population - n) * arrivalRate : arrivalRate;
        effLambda += rateN * p;
        if (n >= servers) waitUncond += rateN * p;
      }
    }

    const totalAttemptRate = isFinitePop
      ? probs.reduce((acc, p, n) => acc + (population - n) * arrivalRate * p, 0)
      : arrivalRate;
    const blockingProb =
      capacity < population ? (totalAttemptRate > 0 ? 1 - effLambda / totalAttemptRate : 0) : 0;
    const waitingProb = effLambda > 0 ? waitUncond / effLambda : 0;
    const utilization = Ls / servers;
    const W = effLambda > 0 ? L / effLambda : 0;
    const Wq = effLambda > 0 ? Lq / effLambda : 0;

    return Object.freeze({
      queueType,
      stable: true,
      arrivalRate,
      effectiveArrivalRate: effLambda,
      serviceRate,
      servers,
      capacity,
      population,
      utilization,
      throughput: effLambda,
      emptyProbability: probs[0],
      blockingProbability: Math.max(0, Math.min(1, blockingProb)),
      waitingProbability: Math.max(0, Math.min(1, waitingProb)),
      meanSystemSize: L,
      meanQueueLength: Lq,
      meanBusyServers: Ls,
      meanSystemTime: W,
      meanWaitingTime: Wq,
      varianceSystemSize: Math.max(0, L2 - L * L),
      stateProbabilities: Object.freeze(probs),
    });
  }

  // Infinite-capacity M/M/1 or M/M/c
  if (queueType === 'M/M/1' || queueType === 'M/M/c') {
    const a = arrivalRate / serviceRate;
    const rho = a / servers;
    if (!(rho < 1)) {
      return Object.freeze({
        queueType,
        stable: false,
        arrivalRate,
        effectiveArrivalRate: arrivalRate,
        serviceRate,
        servers,
        capacity,
        population,
        utilization: rho,
        throughput: servers * serviceRate,
        emptyProbability: 0,
        blockingProbability: 0,
        waitingProbability: 1,
        meanSystemSize: Number.POSITIVE_INFINITY,
        meanQueueLength: Number.POSITIVE_INFINITY,
        meanBusyServers: servers,
        meanSystemTime: Number.POSITIVE_INFINITY,
        meanWaitingTime: Number.POSITIVE_INFINITY,
        varianceSystemSize: Number.POSITIVE_INFINITY,
      });
    }
    const cProb = ErlangC(servers, a);
    const Lq = (cProb * rho) / (1 - rho);
    const L = Lq + a;
    const Wq = Lq / arrivalRate;
    const W = Wq + 1 / serviceRate;

    // Exact empty probability p0 from sum_{k=0}^{c-1} a^k/k! + a^c/(c!(1-rho))
    let term = 1;
    let partial = 1;
    for (let k = 1; k < servers; k++) {
      term = (term * a) / k;
      partial += term;
    }
    const tail = (term * a) / (servers * (1 - rho));
    const p0 = 1 / (partial + tail);

    // Exact variance of system size L for M/M/1 and M/M/c
    let varL: number;
    if (servers === 1) {
      varL = rho / ((1 - rho) * (1 - rho));
    } else {
      let eN2 = 0;
      let t = p0;
      for (let n = 1; n < servers; n++) {
        t = (t * a) / n;
        eN2 += n * n * t;
      }
      // For n >= c: p_n = p_c * rho^(n - c), p_c = cProb * (1 - rho)
      // Sum_{m=0}^inf (c + m)^2 rho^m = c^2/(1-rho) + 2c*rho/(1-rho)^2 + rho(1+rho)/(1-rho)^3
      const omr = 1 - rho;
      const tailN2 =
        cProb *
        omr *
        ((servers * servers) / omr +
          (2 * servers * rho) / (omr * omr) +
          (rho * (1 + rho)) / (omr * omr * omr));
      eN2 += tailN2;
      varL = Math.max(0, eN2 - L * L);
    }

    return Object.freeze({
      queueType,
      stable: true,
      arrivalRate,
      effectiveArrivalRate: arrivalRate,
      serviceRate,
      servers,
      capacity,
      population,
      utilization: rho,
      throughput: arrivalRate,
      emptyProbability: p0,
      blockingProbability: 0,
      waitingProbability: cProb,
      meanSystemSize: L,
      meanQueueLength: Lq,
      meanBusyServers: a,
      meanSystemTime: W,
      meanWaitingTime: Wq,
      varianceSystemSize: varL,
    });
  }

  // M/G/1 — exact Pollaczek-Khinchine formulas
  if (queueType === 'M/G/1' && q.serviceDistribution) {
    const sDist = q.serviceDistribution;
    const meanS = sDist.mean;
    const varS = sDist.variance;
    const secondMoment = varS + meanS * meanS;
    const rho = arrivalRate * meanS;
    if (!(rho < 1)) {
      return Object.freeze({
        queueType,
        stable: false,
        arrivalRate,
        effectiveArrivalRate: arrivalRate,
        serviceRate: 1 / meanS,
        servers: 1,
        capacity,
        population,
        utilization: rho,
        throughput: 1 / meanS,
        emptyProbability: 0,
        blockingProbability: 0,
        waitingProbability: 1,
        meanSystemSize: Number.POSITIVE_INFINITY,
        meanQueueLength: Number.POSITIVE_INFINITY,
        meanBusyServers: 1,
        meanSystemTime: Number.POSITIVE_INFINITY,
        meanWaitingTime: Number.POSITIVE_INFINITY,
        varianceSystemSize: Number.POSITIVE_INFINITY,
      });
    }
    const Wq = (arrivalRate * secondMoment) / (2 * (1 - rho));
    const W = Wq + meanS;
    const Lq = arrivalRate * Wq;
    const L = arrivalRate * W;
    return Object.freeze({
      queueType,
      stable: true,
      arrivalRate,
      effectiveArrivalRate: arrivalRate,
      serviceRate: 1 / meanS,
      servers: 1,
      capacity,
      population,
      utilization: rho,
      throughput: arrivalRate,
      emptyProbability: 1 - rho,
      blockingProbability: 0,
      waitingProbability: rho,
      meanSystemSize: L,
      meanQueueLength: Lq,
      meanBusyServers: rho,
      meanSystemTime: W,
      meanWaitingTime: Wq,
      varianceSystemSize: Number.NaN,
    });
  }

  // G/M/1 and G/G/1 — Kingman's VUT heavy-traffic approximation (exact for M/M/1 and M/G/1!)
  const aDist = q.arrivalDistribution;
  const sDist = q.serviceDistribution;
  const meanA = aDist ? aDist.mean : 1 / arrivalRate;
  const varA = aDist ? aDist.variance : 1 / (arrivalRate * arrivalRate);
  const meanS = sDist ? sDist.mean : 1 / serviceRate;
  const varS = sDist ? sDist.variance : 1 / (serviceRate * serviceRate);
  const rho = meanS / meanA;
  const ca2 = varA / (meanA * meanA);
  const cs2 = varS / (meanS * meanS);
  if (!(rho < 1)) {
    return Object.freeze({
      queueType,
      stable: false,
      arrivalRate: 1 / meanA,
      effectiveArrivalRate: 1 / meanA,
      serviceRate: 1 / meanS,
      servers: 1,
      capacity,
      population,
      utilization: rho,
      throughput: 1 / meanS,
      emptyProbability: 0,
      blockingProbability: 0,
      waitingProbability: 1,
      meanSystemSize: Number.POSITIVE_INFINITY,
      meanQueueLength: Number.POSITIVE_INFINITY,
      meanBusyServers: 1,
      meanSystemTime: Number.POSITIVE_INFINITY,
      meanWaitingTime: Number.POSITIVE_INFINITY,
      varianceSystemSize: Number.POSITIVE_INFINITY,
    });
  }
  const Wq = (rho / (1 - rho)) * ((ca2 + cs2) / 2) * meanS;
  const W = Wq + meanS;
  const effLam = 1 / meanA;
  const Lq = effLam * Wq;
  const L = effLam * W;
  return Object.freeze({
    queueType,
    stable: true,
    arrivalRate: effLam,
    effectiveArrivalRate: effLam,
    serviceRate: 1 / meanS,
    servers: 1,
    capacity,
    population,
    utilization: rho,
    throughput: effLam,
    emptyProbability: 1 - rho,
    blockingProbability: 0,
    waitingProbability: rho,
    meanSystemSize: L,
    meanQueueLength: Lq,
    meanBusyServers: rho,
    meanSystemTime: W,
    meanWaitingTime: Wq,
    varianceSystemSize: Number.NaN,
  });
}

/**
 * Construct a queueing process specification:
 * - `QueueingProcess(lambda, mu)` -> `M/M/1`
 * - `QueueingProcess(lambda, mu, c)` -> `M/M/c`
 * - `QueueingProcess(lambda, mu, c, k)` -> `M/M/c/k` (finite system capacity `k`)
 * - `QueueingProcess(lambda, mu, c, k, m)` -> `M/M/c/k/m` (finite calling population `m`)
 * - `QueueingProcess(lambda, serviceDist)` -> `M/G/1`
 * - `QueueingProcess(arrivalDist, mu)` -> `G/M/1`
 * - `QueueingProcess(arrivalDist, serviceDist)` -> `G/G/1`
 */
export function QueueingProcess(
  arrival: number | DistLike,
  service: number | DistLike,
  c = 1,
  k = Number.POSITIVE_INFINITY,
  m = Number.POSITIVE_INFINITY
): QueueingProcessSpec {
  const arrivalIsNum = typeof arrival === 'number';
  const serviceIsNum = typeof service === 'number';
  const arrivalDist = arrivalIsNum
    ? undefined
    : assertDistLike(arrival, 'arrival', 'QueueingProcess');
  const serviceDist = serviceIsNum
    ? undefined
    : assertDistLike(service, 'service', 'QueueingProcess');

  let arrivalRate: number;
  if (arrivalIsNum) {
    arrivalRate = assertPositiveFinite(arrival, 'lambda', 'QueueingProcess');
  } else {
    if (!(arrivalDist!.mean > 0)) {
      throw new RangeError('QueueingProcess: arrival distribution must have positive mean');
    }
    arrivalRate = 1 / arrivalDist!.mean;
  }

  let serviceRate: number;
  if (serviceIsNum) {
    serviceRate = assertPositiveFinite(service, 'mu', 'QueueingProcess');
  } else {
    if (!(serviceDist!.mean > 0)) {
      throw new RangeError('QueueingProcess: service distribution must have positive mean');
    }
    serviceRate = 1 / serviceDist!.mean;
  }

  const servers = assertPositiveInteger(c, 'c', 'QueueingProcess');
  if (k !== Number.POSITIVE_INFINITY) {
    assertPositiveInteger(k, 'k', 'QueueingProcess');
    if (k < servers) {
      throw new RangeError(`QueueingProcess: capacity k (${k}) must be >= servers c (${servers})`);
    }
  }
  if (m !== Number.POSITIVE_INFINITY) {
    assertPositiveInteger(m, 'm', 'QueueingProcess');
  }

  let queueType: QueueKind;
  if (arrivalIsNum && serviceIsNum) {
    if (Number.isFinite(m)) queueType = 'M/M/c/k/m';
    else if (Number.isFinite(k)) queueType = 'M/M/c/k';
    else if (servers === 1) queueType = 'M/M/1';
    else queueType = 'M/M/c';
  } else if (arrivalIsNum && !serviceIsNum) {
    queueType = 'M/G/1';
  } else if (!arrivalIsNum && serviceIsNum) {
    queueType = 'G/M/1';
  } else {
    queueType = 'G/G/1';
  }

  let cachedProps: SingleQueuePropertiesResult | null = null;
  const spec: QueueingProcessSpec = Object.freeze({
    category: 'StochasticProcess',
    kind: 'QueueingProcess',
    timeType: 'continuous',
    queueType,
    arrivalRate,
    serviceRate,
    ...(arrivalDist ? { arrivalDistribution: arrivalDist } : {}),
    ...(serviceDist ? { serviceDistribution: serviceDist } : {}),
    servers,
    capacity: k,
    population: m,
    mean: () => {
      if (!cachedProps) cachedProps = computeSingleQueueProperties(spec);
      return cachedProps.meanSystemSize;
    },
    variance: () => {
      if (!cachedProps) cachedProps = computeSingleQueueProperties(spec);
      return cachedProps.varianceSystemSize;
    },
    covariance: () => Number.NaN,
  });
  return spec;
}

// ---------------------------------------------------------------------------
// QueueingNetworkProcess (Open Jackson & Closed Gordon-Newell)
// ---------------------------------------------------------------------------

function computeNetworkProperties(net: QueueingNetworkProcessSpec): NetworkQueuePropertiesResult {
  const n = net.numNodes;

  if (net.networkType === 'open') {
    // Solve Jackson traffic equations: (I - r^T) lambda = gamma
    const M: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => (i === j ? 1 : 0) - net.routingMatrix[j][i])
    );
    const effLambda = solveLinear(M, net.externalArrivals);
    const nodes: SingleQueuePropertiesResult[] = [];
    let allStable = true;
    let totalL = 0;
    let totalLq = 0;

    for (let i = 0; i < n; i++) {
      const lam = effLambda[i];
      if (lam < -1e-12) {
        throw new RangeError(
          `QueueingNetworkProcess: routing matrix yielded negative arrival rate at node ${i}`
        );
      }
      const posLam = Math.max(0, lam);
      if (posLam === 0) {
        nodes.push(
          Object.freeze({
            queueType: net.servers[i] === 1 ? 'M/M/1' : 'M/M/c',
            stable: true,
            arrivalRate: 0,
            effectiveArrivalRate: 0,
            serviceRate: net.serviceRates[i],
            servers: net.servers[i],
            capacity: Number.POSITIVE_INFINITY,
            population: Number.POSITIVE_INFINITY,
            utilization: 0,
            throughput: 0,
            emptyProbability: 1,
            blockingProbability: 0,
            waitingProbability: 0,
            meanSystemSize: 0,
            meanQueueLength: 0,
            meanBusyServers: 0,
            meanSystemTime: 1 / net.serviceRates[i],
            meanWaitingTime: 0,
            varianceSystemSize: 0,
          })
        );
      } else {
        const subQ = QueueingProcess(posLam, net.serviceRates[i], net.servers[i]);
        const props = computeSingleQueueProperties(subQ);
        nodes.push(props);
        if (!props.stable) allStable = false;
        totalL += props.meanSystemSize;
        totalLq += props.meanQueueLength;
      }
    }

    const totalGamma = net.externalArrivals.reduce((a, b) => a + b, 0);
    const totalW = totalGamma > 0 ? totalL / totalGamma : 0;

    return Object.freeze({
      networkType: 'open',
      numNodes: n,
      stable: allStable,
      effectiveArrivalRates: Object.freeze(effLambda),
      utilizations: Object.freeze(nodes.map((nd) => nd.utilization)),
      totalThroughput: totalGamma,
      totalMeanSystemSize: totalL,
      totalMeanQueueLength: totalLq,
      totalMeanSystemTime: totalW,
      nodes: Object.freeze(nodes),
    });
  }

  // Closed Gordon-Newell network with K = net.totalJobs jobs via exact Mean Value Analysis (MVA)
  const K = net.totalJobs ?? 1;
  // Compute visit ratios v satisfying v = v * r, with v[0] = 1
  const visitA: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const visitB = new Array<number>(n).fill(0);
  visitA[0][0] = 1;
  visitB[0] = 1;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < n; j++) {
      visitA[i][j] = (i === j ? 1 : 0) - net.routingMatrix[j][i];
    }
    visitB[i] = 0;
  }
  const visits = solveLinear(visitA, visitB);

  // Exact multi-server MVA (Reiser & Lavenberg 1980)
  // Maintain marginal queue-size probabilities P_i(j | k) for j = 0..c_i-1 and mean queue length L_i(k)
  const L = new Array<number>(n).fill(0);
  const W = new Array<number>(n).fill(0);
  const X = new Array<number>(n).fill(0);
  let sysX = 0;

  // Marginal probability tables for multi-server nodes
  const margP: number[][] = Array.from({ length: n }, (_, i) => {
    const arr = new Array<number>(net.servers[i]).fill(0);
    arr[0] = 1;
    return arr;
  });

  for (let k = 1; k <= K; k++) {
    let denom = 0;
    for (let i = 0; i < n; i++) {
      const ci = net.servers[i];
      const mui = net.serviceRates[i];
      if (ci === 1) {
        W[i] = (1 + L[i]) / mui;
      } else {
        let corr = 0;
        for (let j = 0; j < ci - 1; j++) {
          corr += (ci - 1 - j) * margP[i][j];
        }
        W[i] = (1 + L[i] + corr) / (ci * mui);
      }
      denom += visits[i] * W[i];
    }
    sysX = k / denom;
    for (let i = 0; i < n; i++) {
      const ci = net.servers[i];
      const mui = net.serviceRates[i];
      X[i] = visits[i] * sysX;
      L[i] = X[i] * W[i];
      if (ci > 1) {
        const nextP = new Array<number>(ci).fill(0);
        for (let j = ci - 1; j >= 1; j--) {
          nextP[j] = (X[i] / (j * mui)) * margP[i][j - 1];
        }
        let sumLow = 0;
        for (let j = 1; j < ci; j++) sumLow += (1 - j / ci) * nextP[j];
        const p0 = Math.max(0, 1 - X[i] / (ci * mui) - sumLow);
        nextP[0] = p0;
        margP[i] = nextP;
      }
    }
  }

  const nodes: SingleQueuePropertiesResult[] = [];
  let totalLq = 0;
  for (let i = 0; i < n; i++) {
    const ci = net.servers[i];
    const mui = net.serviceRates[i];
    const busy = X[i] / mui;
    const Lq = Math.max(0, L[i] - busy);
    const Wq = Math.max(0, W[i] - 1 / mui);
    const util = busy / ci;
    totalLq += Lq;
    nodes.push(
      Object.freeze({
        queueType: ci === 1 ? 'M/M/1' : 'M/M/c',
        stable: true,
        arrivalRate: X[i],
        effectiveArrivalRate: X[i],
        serviceRate: mui,
        servers: ci,
        capacity: K,
        population: K,
        utilization: util,
        throughput: X[i],
        emptyProbability: ci === 1 ? Math.max(0, 1 - util) : margP[i][0],
        blockingProbability: 0,
        waitingProbability: Math.min(1, util),
        meanSystemSize: L[i],
        meanQueueLength: Lq,
        meanBusyServers: busy,
        meanSystemTime: W[i],
        meanWaitingTime: Wq,
        varianceSystemSize: Number.NaN,
      })
    );
  }

  return Object.freeze({
    networkType: 'closed',
    numNodes: n,
    stable: true,
    effectiveArrivalRates: Object.freeze(X),
    utilizations: Object.freeze(nodes.map((nd) => nd.utilization)),
    totalThroughput: sysX,
    totalMeanSystemSize: K,
    totalMeanQueueLength: totalLq,
    totalMeanSystemTime: sysX > 0 ? K / sysX : 0,
    nodes: Object.freeze(nodes),
  });
}

/**
 * Construct an open Jackson or closed Gordon-Newell queueing network process.
 *
 * - Open network: `QueueingNetworkProcess(gamma, r, mu[, c])` where `gamma` is the external
 *   arrival rate vector, `r` is the `n x n` routing probability matrix (row sums `<= 1`),
 *   `mu` is the service rate vector, and `c` is the server count vector (defaults to all `1`s).
 * - Closed network: pass `totalJobs` as the 5th argument (with `gamma` all zeros and row sums of `r` equal to `1`).
 */
export function QueueingNetworkProcess(
  gamma: readonly number[],
  routingMatrix: readonly (readonly number[])[],
  mu: readonly number[],
  c?: readonly number[],
  totalJobs?: number
): QueueingNetworkProcessSpec {
  const gVec = assertStochasticFiniteVector(gamma, 'gamma', 'QueueingNetworkProcess', 1);
  const n = gVec.length;
  for (let i = 0; i < n; i++) {
    assertNonNegativeFinite(gVec[i], `gamma[${i}]`, 'QueueingNetworkProcess');
  }
  const rMat = assertMatrix2D(routingMatrix, 'routingMatrix', 'QueueingNetworkProcess', true);
  if (rMat.length !== n) {
    throw new RangeError(
      `QueueingNetworkProcess: routingMatrix dimension (${rMat.length}) must match gamma length (${n})`
    );
  }
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      if (rMat[i][j] < -1e-9 || rMat[i][j] > 1 + 1e-9) {
        throw new RangeError(`QueueingNetworkProcess: routingMatrix[${i}][${j}] must be in [0, 1]`);
      }
      rowSum += rMat[i][j];
    }
    if (rowSum > 1 + 1e-6) {
      throw new RangeError(
        `QueueingNetworkProcess: row ${i} of routingMatrix sums to ${rowSum} > 1`
      );
    }
  }
  const muVec = assertStochasticFiniteVector(mu, 'mu', 'QueueingNetworkProcess', n);
  if (muVec.length !== n) {
    throw new RangeError(`QueueingNetworkProcess: mu length (${muVec.length}) must equal ${n}`);
  }
  for (let i = 0; i < n; i++) {
    assertPositiveFinite(muVec[i], `mu[${i}]`, 'QueueingNetworkProcess');
  }

  const cVec =
    c !== undefined
      ? assertStochasticFiniteVector(c, 'c', 'QueueingNetworkProcess', n)
      : Object.freeze(new Array<number>(n).fill(1));
  if (cVec.length !== n) {
    throw new RangeError(`QueueingNetworkProcess: c length (${cVec.length}) must equal ${n}`);
  }
  for (let i = 0; i < n; i++) {
    assertPositiveInteger(cVec[i], `c[${i}]`, 'QueueingNetworkProcess');
  }

  const isClosed = totalJobs !== undefined;
  const jobs = isClosed
    ? assertPositiveInteger(totalJobs, 'totalJobs', 'QueueingNetworkProcess')
    : undefined;

  let cached: NetworkQueuePropertiesResult | null = null;
  const spec: QueueingNetworkProcessSpec = Object.freeze({
    category: 'StochasticProcess',
    kind: 'QueueingNetworkProcess',
    timeType: 'continuous',
    networkType: isClosed ? 'closed' : 'open',
    numNodes: n,
    externalArrivals: gVec,
    routingMatrix: rMat,
    serviceRates: muVec,
    servers: cVec,
    ...(jobs !== undefined ? { totalJobs: jobs } : {}),
    mean: () => {
      if (!cached) cached = computeNetworkProperties(spec);
      return cached.totalMeanSystemSize;
    },
    variance: () => Number.NaN,
    covariance: () => Number.NaN,
  });
  return spec;
}

// ---------------------------------------------------------------------------
// QueueProperties
// ---------------------------------------------------------------------------

function lookupQueueProperty(
  props: SingleQueuePropertiesResult | NetworkQueuePropertiesResult,
  property: string
): unknown {
  const key = property.toLowerCase();
  if ('queueType' in props) {
    const map: Record<string, unknown> = {
      queuetype: props.queueType,
      stable: props.stable,
      arrivalrate: props.arrivalRate,
      effectivearrivalrate: props.effectiveArrivalRate,
      servicerate: props.serviceRate,
      servers: props.servers,
      capacity: props.capacity,
      population: props.population,
      utilization: props.utilization,
      throughput: props.throughput,
      emptyprobability: props.emptyProbability,
      blockingprobability: props.blockingProbability,
      waitingprobability: props.waitingProbability,
      meansystemsize: props.meanSystemSize,
      meanqueuelength: props.meanQueueLength,
      meanbusyservers: props.meanBusyServers,
      meansystemtime: props.meanSystemTime,
      meanwaitingtime: props.meanWaitingTime,
      variancesystemsize: props.varianceSystemSize,
      stateprobabilities: props.stateProbabilities,
    };
    if (!(key in map)) {
      throw new RangeError(`QueueProperties: unknown property '${property}'`);
    }
    return map[key];
  }
  const map: Record<string, unknown> = {
    networktype: props.networkType,
    numnodes: props.numNodes,
    stable: props.stable,
    effectivearrivalrates: props.effectiveArrivalRates,
    utilizations: props.utilizations,
    totalthroughput: props.totalThroughput,
    totalmeansystemsize: props.totalMeanSystemSize,
    totalmeanqueuelength: props.totalMeanQueueLength,
    totalmeansystemtime: props.totalMeanSystemTime,
    nodes: props.nodes,
  };
  if (!(key in map)) {
    throw new RangeError(`QueueProperties: unknown network property '${property}'`);
  }
  return map[key];
}

/**
 * Compute steady-state performance metrics for a {@link QueueingProcess}, a
 * {@link QueueingNetworkProcess}, or a specific node `[networkProcess, nodeIndex]`.
 *
 * Optionally accepts a property name (camelCase or Wolfram PascalCase) to extract a single metric.
 */
export function QueueProperties(qproc: QueueingProcessSpec): SingleQueuePropertiesResult;
export function QueueProperties(qproc: QueueingNetworkProcessSpec): NetworkQueuePropertiesResult;
export function QueueProperties(
  nodeRef: readonly [QueueingNetworkProcessSpec, number]
): SingleQueuePropertiesResult;
export function QueueProperties(
  target:
    | QueueingProcessSpec
    | QueueingNetworkProcessSpec
    | readonly [QueueingNetworkProcessSpec, number],
  property: string
): unknown;
export function QueueProperties(
  target:
    | QueueingProcessSpec
    | QueueingNetworkProcessSpec
    | readonly [QueueingNetworkProcessSpec, number],
  property?: string
): unknown {
  if (Array.isArray(target)) {
    if (target.length !== 2) {
      throw new TypeError(
        'QueueProperties: node reference must be [QueueingNetworkProcess, nodeIndex]'
      );
    }
    const [net, idxRaw] = target;
    if (typeof net !== 'object' || net === null || net.kind !== 'QueueingNetworkProcess') {
      throw new TypeError(
        'QueueProperties: first element of node tuple must be a QueueingNetworkProcess'
      );
    }
    const idx = requireStochasticFinite(idxRaw, 'nodeIndex', 'QueueProperties');
    if (!Number.isInteger(idx) || idx < 0 || idx >= net.numNodes) {
      throw new RangeError(
        `QueueProperties: nodeIndex ${idx} out of bounds for ${net.numNodes} nodes`
      );
    }
    const netProps = computeNetworkProperties(net);
    const nodeProps = netProps.nodes[idx];
    return property === undefined ? nodeProps : lookupQueueProperty(nodeProps, property);
  }

  if (typeof target !== 'object' || target === null || !('kind' in target)) {
    throw new TypeError('QueueProperties: expected a QueueingProcess or QueueingNetworkProcess');
  }
  if (target.kind === 'QueueingProcess') {
    const props = computeSingleQueueProperties(target);
    return property === undefined ? props : lookupQueueProperty(props, property);
  }
  if (target.kind === 'QueueingNetworkProcess') {
    const props = computeNetworkProperties(target);
    return property === undefined ? props : lookupQueueProperty(props, property);
  }
  throw new TypeError('QueueProperties: expected a QueueingProcess or QueueingNetworkProcess');
}
