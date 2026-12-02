import { coreCollectionCalls } from './core-collection-calls.js';
import type { Dual } from '@danielsimonjr/mathts-core';

const xs = [1, 2, 3, 4];
const f64 = new Float64Array(xs);
const f = (x: number) => x * x - 2;
const unitSlope = (_t: number, _state: number[]) => [1];
const sampleMean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const graph = { A: ['B'], B: [] };
const I2 = [
  [1, 0],
  [0, 1],
];
const A2 = [
  [2, 1],
  [1, 2],
];

/** Representative calls — one or more argument lists per export name. */
export const CALLS: Record<string, unknown[][]> = {
  solveODESystem: [[unitSlope, [2], [0, 1], { dt: 0.1 }]],
  stiffODESolver: [[unitSlope, [0, 1], [2]]],
  solveBVP: [
    [
      (_t: number, y: number[]) => [y[1], 0],
      (a: number[], b: number[]) => [a[0], b[0] - 1],
      [0, 1],
      [0, 1],
    ],
  ],
  odeAdaptiveStep: [[unitSlope, [2], 0, 0.25]],
  eventDetection: [[unitSlope, [0], [0, 1], (_t: number, y: number[]) => y[0] - 0.5]],
  dct: [[xs]],
  jackknife: [[xs, sampleMean]],
  bootstrapCI: [[xs, sampleMean, { seed: 1, resamples: 100 }]],
  permutationTest: [
    [
      [1, 2, 3],
      [10, 11, 12],
      (a: number[], b: number[]) => sampleMean(a) - sampleMean(b),
      { seed: 1, resamples: 100 },
    ],
  ],
  distance2D: [
    [
      [0, 0],
      [3, 4],
    ],
  ],
  cross3D: [
    [
      [1, 0, 0],
      [0, 1, 0],
    ],
  ],
  andersonDarlingTest: [[[1, 2, 4, 3, 5, 9, 8, 6, 7, 10]]],
  shapiroWilkTest: [[[1, 2, 4, 3, 5, 9, 8, 6, 7, 10]]],
  mahalanobis: [[[1, 2], [3, 4], I2]],
  hotellingT2: [
    [
      [
        [1, 2],
        [3, 4],
        [5, 3],
        [4, 2],
      ],
      [0, 0],
    ],
  ],
  polyFit: [[[0, 1, 2], [0, 1, 4], 2]],
  convolve: [
    [
      [1, 2, 3],
      [2, 1],
    ],
  ],
  connectedComponents: [
    [
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 0],
      ],
    ],
  ],
  quickSelect: [[[4, 1, 3, 2], 1]],
  minSelect: [[xs, 2]],
  maxSelect: [[xs, 2]],
  autoCorrelation: [[xs]],
  crossCorrelation: [
    [
      [1, 2],
      [3, 4],
    ],
  ],
  lagrangeInterp: [[[0, 1, 2], [0, 1, 4], 1.5]],
  add: [
    [1, 2],
    [
      [1, 2],
      [3, 4],
    ],
  ],
  subtract: [[5, 3]],
  multiply: [
    [3, 4],
    [A2, I2],
  ],
  divide: [[8, 2]],
  pow: [[2, 10]],
  sqrt: [[9]],
  cbrt: [[8]],
  polyval: [[[1, 2, 3], 2]],
  degree: [[[1, 2, 0]]],
  discriminant: [[[-4, 0, 1]]],
  coefficientList: [[[1, 2, 0]]],
  polyder: [[[1, 2, 3]], [[1, 2, 3], 2]],
  polyadd: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  polynomialGCD: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  polynomialLCM: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  polynomialQuotient: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  polynomialRemainder: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  resultant: [
    [
      [-1, 0, 1],
      [-1, 1],
    ],
  ],
  residue: [[[2], [-1, 1]]],
  padeApproximant: [[[1, 1, 0.5], 1, 1]],
  sturmSequence: [[[-4, 0, 1]]],
  sturmRootCount: [[[-4, 0, 1], -3, 3]],
  descartesSignChanges: [[[-4, 0, 1]]],
  isolateRealRoots: [[[-4, 0, 1]]],
  realRoots: [[[-4, 0, 1]]],
  abs: [[-3]],
  sign: [[-2]],
  exp: [[0]],
  expm1: [[0]],
  log: [[Math.E]],
  log10: [[100]],
  log2: [[8]],
  log1p: [[0]],
  sin: [[0]],
  cos: [[0]],
  tan: [[0]],
  asin: [[0]],
  acos: [[1]],
  atan: [[0]],
  atan2: [[1, 1]],
  sinh: [[0]],
  cosh: [[0]],
  tanh: [[0]],
  asinh: [[0]],
  acosh: [[1]],
  atanh: [[0]],
  sec: [[1]],
  csc: [[1]],
  cot: [[1]],
  asec: [[2]],
  acsc: [[2]],
  acot: [[1]],
  floor: [[1.7]],
  ceil: [[1.2]],
  round: [[1.5]],
  fix: [[1.7]],
  hypot: [[3, 4]],
  differences: [[[1, 4, 9, 16], 2]],
  trapz: [
    [[1, 2, 3, 4]],
    [
      [1, 2, 3],
      [0, 1, 3],
    ],
  ],
  finiteDifferenceCoefficients: [[2, [-1, 0, 1]]],
  frobeniusNumber: [[[3, 5]]],
  gcd: [[12, 18]],
  lcm: [[4, 6]],
  factorial: [[5]],
  gamma: [[5]],
  lgamma: [[5]],
  erf: [[0]],
  erfc: [[0]],
  beta: [[2, 3]],
  besselJ: [[0, 1]],
  besselY: [[0, 1]],
  besselI: [[0, 1]],
  besselK: [[0, 1]],
  airyAi: [[0]],
  airyBi: [[0]],
  zeta: [[2]],
  mean: [[xs]],
  std: [[xs]],
  variance: [[xs]],
  median: [[xs]],
  min: [[xs]],
  max: [[xs]],
  sum: [[xs]],
  prod: [[xs]],
  mode: [[[1, 1, 2]]],
  quantileSeq: [[xs, 0.5]],
  evaluate: [['2+3'], ['sin(0)']],
  compileExpr: [['x^2']],
  parse: [['1+2']],
  symbolicIntegral: [['x'], ['1/(x^2+1)'], ['1/(x^3-2)']],
  integrate: [['x^2', 'x']],
  derivative: [['x^2', 'x']],
  simplify: [['2*x+3*x']],
  expand: [['(x+1)^2']],
  factor: [['x^2-1']],
  apart: [['1/(x^2-1)']],
  together: [['1/x+1/(x+1)']],
  cancel: [['(x^2-1)/(x-1)']],
  rationalize: [['(x+1)^2']],
  spheroidalLambda: [
    [0, 0, 0],
    [0, 1, 0.3],
  ],
  spheroidalCharacteristic: [[0, 1, 0.3]],
  spheroidalAngular: [[0, 0, 0, 0.2]],
  spheroidalRadial: [[0, 0, 0, 1.2]],
  ferrersP: [[2, 0, 0.5]],
  mathieuA: [[0, 0]],
  mathieuB: [[1, 0]],
  mathieuCe: [[0, 0, 0]],
  mathieuSe: [[1, 0, 0.3]],
  coulombF: [[0, 0, 1]],
  coulombG: [[0, 0, 1]],
  coulombFG: [[0, 0, 1]],
  siegelZ: [[14.134725]],
  riemannSiegelZ: [[14.134725]],
  lerchPhi: [[0.3, 2, 1]],
  parabolicCylinderD: [[0, 0.5]],
  hyp0f1: [[1, 0.3]],
  hyp1f1: [[1, 2, 0.3]],
  hyp2f1: [[0.5, 0.5, 1, 0.2]],
  pFq: [[[1], [2], 0.3]],
  jacobiSN: [[0.3, 0.5]],
  jacobiCN: [[0.3, 0.5]],
  jacobiDN: [[0.3, 0.5]],
  jacobiP: [[2, 0.5, 0.5, 0.3]],
  gegenbauerC: [[2, 0.5, 0.3]],
  polygamma: [[1, 2]],
  trigamma: [[2]],
  polylog: [[2, 0.3]],
  struveH: [[0, 1]],
  struveL: [[0, 1]],
  kelvinBer: [[1]],
  kelvinBei: [[1]],
  barnesG: [[3]],
  newton: [[f, 1.5]],
  secant: [[f, 1, 2]],
  halley: [[f, 1.5]],
  fsolve: [[(x: number[]) => [x[0] * x[0] - 2], [1.5]]],
  root: [[(x: number[]) => [x[0] * x[0] - 2], [1.5]]],
  minimizeScalar: [[(x: number) => (x - 3) ** 2, 0, 5]],
  quad: [[(x: number) => x * x, 0, 1]],
  numericJacobian: [[(x: number[]) => [x[0] * x[0]], [1]]],
  hessian: [[(x: number[]) => x[0] * x[0] + x[1] * x[1], [1, 1]]],
  gradient: [
    [
      [0, 1, 9],
      [0, 1, 3],
    ],
  ],
  fft: [[[1, 0, 0, 0]]],
  rfft: [[f64]],
  irfft: [[{ re: [10, -2, -2], im: [0, 2, 0] }, 4]],
  fftshift: [[f64], [[1, 2, 3, 4, 5]]],
  ifftshift: [[f64], [[1, 2, 3, 4, 5]]],
  fftfreq: [[4]],
  rfftfreq: [[4]],
  fftn: [[[1, 0, 0, 0]]],
  continuedFraction: [[Math.PI, 8]],
  eulerNumbers: [[4]],
  kroneckerSymbol: [[5, 3]],
  stirlingS1: [[5, 2]],
  discreteLog: [[3, 2, 5]],
  linprog: [[[-2, -1], I2, [3, 2]]],
  quadprog: [[I2, [-4, -3], I2, [3, 2]]],
  primitiveRoot: [[7]],
  multiplicativeOrder: [[3, 7]],
  permutationsGen: [[3]],
  combinationsGen: [[4, 2]],
  gmean: [[xs]],
  hmean: [[xs]],
  moment: [[xs, 2]],
  skewness: [[xs]],
  kurtosis: [[xs]],
  iqr: [[xs]],
  sem: [[xs]],
  zscore: [[xs]],
  gstd: [[xs], [xs, { ddof: 0 }]],
  gzscore: [[xs], [xs, { ddof: 0 }]],
  pmean: [[xs, 2]],
  theilSen: [[xs, [2, 4, 5, 8]]],
  siegelSlopes: [[xs, [2, 4, 5, 8]]],
  partialCorrelation: [[xs, [2, 4, 5, 8], [0, 1, 1, 0]]],
  energyDistance: [[xs, [2, 4, 5, 8]]],
  wassersteinDistance: [[xs, [2, 4, 5, 8]]],
  ecdf: [[[4, 2, 2, 1]]],
  cov: [[xs, xs]],
  corrcoef: [
    [
      [
        [1, 2],
        [2, 5],
        [3, 6],
      ],
    ],
  ],
  rankdata: [[xs]],
  spearman: [[xs, [4, 3, 2, 1]]],
  kendallTau: [[xs, [4, 3, 2, 1]]],
  linregress: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  pearsonr: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  spearmanr: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  kendalltau: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  kendallTauTest: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  ptp: [[xs]],
  variation: [[xs]],
  trimmedMean: [[xs, 0]],
  describe: [[xs]],
  histogram: [[xs, 2]],
  clamp: [
    [5, 0, 3],
    [A2, 0, 1],
  ],
  sigmoid: [[0], [A2]],
  softmax: [[f64]],
  logsumexp: [[f64]],
  cumprod: [[f64]],
  cummax: [[f64]],
  cummin: [[f64]],
  cumtrapz: [[f64]],
  normalQuantile: [[0.975]],
  studentTTest: [
    [[1, 2, 3, 4]],
    [[1, 2, 3, 4], 2],
    [
      [1, 2, 3, 4],
      [0, 1, 2, 3],
    ],
  ],
  intersectLines2D: [
    [
      [0, 0],
      [1, 1],
      [0, 2],
      [1, -1],
    ],
  ],
  intersectSegments2D: [
    [
      [0, 0],
      [2, 2],
      [0, 2],
      [2, 0],
    ],
  ],
  nearestNeighbor: [
    [
      [
        [0, 0],
        [3, 4],
      ],
      [2, 4],
    ],
  ],
  meanCI: [[[1, 2, 3, 4, 5], 0.95]],
  studentTTestPaired: [
    [
      [1, 3, 5, 7],
      [1, 2, 3, 4],
    ],
  ],
  dagostinoTest: [[[0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89]]],
  pointInPolygon: [
    [
      [1, 1],
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ],
    ],
  ],
  studentTCDF: [[0, 10]],
  studentTQuantile: [[0.975, 10]],
  chiSquaredCDF: [[1, 2]],
  chiSquaredQuantile: [[0.95, 2]],
  fCDF: [[1, 5, 5]],
  fQuantile: [[0.95, 5, 5]],
  gammaCDF: [[1, 2, 1]],
  gammaQuantile: [[0.5, 2, 1]],
  betaCDF: [[0.5, 2, 2]],
  betaQuantile: [[0.5, 2, 2]],
  cauchyPDF: [[0]],
  cauchyCDF: [[0]],
  cauchyQuantile: [[0.5]],
  laplacePDF: [[0]],
  laplaceCDF: [[0]],
  laplaceQuantile: [[0.5]],
  logisticPDF: [[0]],
  logisticCDF: [[0]],
  logisticQuantile: [[0.5]],
  fTest: [
    [
      [1, 2, 3],
      [1, 2, 4],
    ],
  ],
  jarqueBera: [[xs]],
  kruskalWallis: [
    [
      [1, 2, 3],
      [2, 3, 4],
    ],
  ],
  wilcoxon: [[xs, [2, 3, 4, 5]]],
  fisherExact: [
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ],
  studentizedRangeCDF: [[1, 3, 10]],
  studentizedRangeQuantile: [[0.95, 3, 10]],
  tukeyHSD: [
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ],
  haversine: [[0, 0, 0, 1]],
  bfs: [[graph, 'A']],
  dfs: [[graph, 'A']],
  floydWarshall: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  bellmanFord: [
    [
      [
        [0, 1],
        [0, 0],
      ],
      0,
    ],
  ],
  closenessCentrality: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  harmonicCentrality: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  maxFlow: [
    [
      [
        [0, 1],
        [0, 0],
      ],
      0,
      1,
    ],
  ],
  minCut: [
    [
      [
        [0, 1],
        [0, 0],
      ],
      0,
      1,
    ],
  ],
  astar: [
    [
      [
        [0, 1],
        [0, 0],
      ],
      0,
      1,
      () => 0,
    ],
  ],
  hungarian: [
    [
      [
        [1, 2],
        [2, 1],
      ],
    ],
  ],
  graphColoring: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  maxClique: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  louvainCommunities: [
    [
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  katzCentrality: [
    [
      [
        [0, 1],
        [1, 0],
      ],
      0.1,
    ],
  ],
  isIsomorphic: [
    [
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 1],
        [1, 0],
      ],
    ],
  ],
  pchip: [[[0, 1, 2], [1, 3, 5], 1.5]],
  expfit: [
    [
      [0, 1, 2],
      [2, 4, 8],
    ],
  ],
  logfit: [
    [
      [1, Math.E, Math.E ** 2],
      [1, 3, 5],
    ],
  ],
  powerfit: [
    [
      [1, 2, 3],
      [3, 12, 27],
    ],
  ],
  leastSquares: [
    [
      [
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [2, 3, 5],
    ],
  ],
  griddata: [
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [0, 1, 2, 3],
      [0, 1],
      [0, 1],
    ],
  ],
  interpolate: [
    [
      [0, 1, 2],
      [1, 3, 5],
    ],
  ],
  cspline: [
    [
      [0, 1, 2],
      [1, 3, 5],
    ],
  ],
  curvefit: [[(x: number, p: number[]) => p[0] * x + p[1], [0, 1, 2], [1, 3, 5], [0, 0]]],
  interpn: [
    [
      [
        [0, 1],
        [0, 1],
      ],
      [
        [0, 1],
        [2, 3],
      ],
      [[0.5, 0.5]],
    ],
  ],
  ols: [
    [
      [[0], [1], [2], [3]],
      [1, 3, 4, 7],
    ],
  ],
  ridge: [[[[0], [1], [2], [3]], [1, 3, 4, 7], 0.5]],
  lasso: [[[[0], [1], [2], [3]], [1, 3, 4, 7], 0.5]],
  elasticNet: [[[[0], [1], [2], [3]], [1, 3, 4, 7], 0.5, 0.5]],
  logisticRegression: [
    [
      [[0], [1], [2], [3], [4], [5]],
      [0, 1, 0, 1, 0, 1],
    ],
  ],
  fitDistribution: [['normal', [0, 0.1, -0.1, 0.2]]],
  tTestPower: [[0.5, 30]],
  linearRegression: [
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
  ],
  movingAverage: [[xs, 2]],
  ewma: [[xs, 0.5]],
  detrend: [[xs]],
  acf: [[xs, 1]],
  chiSquareTest: [
    [
      [12, 8],
      [10, 10],
    ],
    [
      [
        [6, 2],
        [2, 6],
      ],
    ],
  ],
  gTest: [
    [
      [12, 8],
      [10, 10],
    ],
  ],
  moodMedianTest: [
    [
      [
        [1, 3, 5, 7],
        [2, 4, 6, 9],
        [3, 6, 7, 8],
      ],
    ],
  ],
  powerDivergence: [[[12, 8], [10, 10], 1]],
  proportionZTest: [
    [
      [6, 14],
      [10, 20],
    ],
  ],
  runsTest: [[[1, 2, 4, 3, 5, 9, 8, 6, 7, 10]]],
  signTest: [[[-2, -1, 0, 1, 2, 3]]],
  pacf: [[xs, 1]],
  ljungBox: [[xs, 1]],
  durbinWatson: [[xs]],
  adfuller: [[xs]],
  cg: [[A2, [1, 1]]],
  minres: [[A2, [1, 1]]],
  gmres: [[A2, [1, 1]]],
  bicgstab: [[A2, [1, 1]]],
  incompleteLU: [[A2]],
  incompleteCholesky: [[A2]],
  eigsh: [[A2, 1]],
  svds: [[A2, 1]],
  thomasSolve: [
    [
      [1, 1],
      [2, 2, 2],
      [1, 1],
      [1, 2, 1],
    ],
  ],
  solveBanded: [[1, 1, A2, [1, 1]]],
  toeplitzSolve: [
    [
      [2, -1],
      [2, -1],
      [1, 1],
    ],
  ],
  ldl: [[A2]],
  funm: [[A2, ({ re, im }: { re: number; im: number }) => ({ re, im })]],
  cosm: [[I2]],
  sinm: [[I2]],
  complexCos: [[0, 0]],
  complexSin: [[0, 0]],
  dlyap: [[[[0.5]], [[1]]]],
  care: [[[[-1]], [[1]], [[1]], [[1]]]],
  dare: [[[[0.5]], [[1]], [[1]], [[1]]]],
  svd: [[A2]],
  orth: [[A2]],
  tril: [[A2]],
  triu: [[A2]],
  vander: [[[1, 2, 3]]],
  toeplitz: [[[1, 2, 3]]],
  circulant: [[[1, 2, 3]]],
  companion: [[[1, 2, 3]]],
  logdet: [[A2]],
  laplacianMatrix: [[graph]],
  generalizedEig: [[A2, I2]],
  qz: [[A2, I2]],
  nnls: [[A2, [1, 1]]],
  lsqBounded: [[I2, [-1, 3], [0, 0], [2, 2]]],
  bfgs: [[(x: number[]) => (x[0] - 1) ** 2, [0]]],
  nelderMead: [[(x: number[]) => (x[0] - 1) ** 2, [0]]],
  differentialEvolution: [[(x: number[]) => x[0] ** 2, [[-2, 2]], { maxIter: 3, seed: 2 }]],
  simulatedAnnealing: [
    [(x: number[]) => x[0] ** 2, [1], { maxIter: 3, seed: 2, polish: false }],
    [(x: number[]) => x[0] ** 2 + x[1] ** 2, [[1, 2]], { maxIter: 3, seed: 2, polish: false }],
  ],
  minimizeConstrained: [
    [(x: number[]) => x[0] ** 2, [1]],
    [(x: number[]) => x[0] ** 2 + x[1] ** 2, [[1], [2]]],
  ],
  gradientDescent: [[(x: number[]) => (x[0] - 1) ** 2, [0]]],
  levenbergMarquardt: [[(x: number[]) => [x[0] - 1], [0]]],
  kmeans: [
    [
      [
        [0, 0],
        [1, 1],
        [0.1, 0],
        [0.9, 1],
      ],
      2,
    ],
  ],
  spectralClustering: [
    [
      [
        [0, 1, 0, 0],
        [1, 0, 0, 0],
        [0, 0, 0, 1],
        [0, 0, 1, 0],
      ],
      2,
    ],
  ],
  dbscan: [
    [
      [
        [0, 0],
        [1, 10],
      ],
      0.5,
      2,
    ],
  ],
  knnClassify: [
    [
      [
        [0, 0],
        [1, 1],
      ],
      [0, 1],
      [[0.1, 0.1]],
      1,
    ],
  ],
  knnRegress: [[[[0], [1]], [0, 1], [[0.5]], 1]],
  gaussianKDE: [[xs]],
  mutualInformation: [
    [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ],
  ],
  chi2Contingency: [
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ],
  multipleTest: [[[0.01, 0.04, 0.2]]],
  glm: [[[[1], [2], [3], [4], [5]], [1, 2, 3, 5, 8], { family: 'poisson' }]],
  mvnPdf: [[[0, 0], [0, 0], I2]],
  mvnSample: [[[0, 0], I2, 2, { seed: 1 }]],
  gaussianProcessRegression: [
    [
      [[0], [1], [2]],
      [0, 1, 0],
    ],
  ],
  gpRegression: [
    [
      [[0], [1], [2]],
      [0, 1, 0],
    ],
  ],
  dirichletSample: [[[1, 1], 2, { seed: 1 }]],
  dirichletPdf: [
    [
      [0.5, 0.5],
      [1, 1],
    ],
  ],
  wishartSample: [[4, I2, 1, { seed: 1 }]],
  impulseResponse: [[[1], [1, -0.5], 4]],
  stepResponse: [[[1], [1, -0.5], 4]],
  tf2ss: [[[1], [1, -0.5]]],
  tf2zpk: [[[1], [1, -0.5]]],
  ss2tf: [[[[-1]], [[1]], [[1]], [[0]]]],
  sos2tf: [[[[1, 2, 1, 1, 0, 0]]]],
  cont2discrete: [[{ A: [[-1]], B: [[1]], C: [[1]], D: [[0]] }, 0.5, 'euler']],
  firwin: [[5, 0.2]],
  butter: [[2, 0.2]],
  lfilter: [[[1], [1], xs]],
  lfilterZi: [[[1], [1]]],
  filtfilt: [[[1], [1], xs]],
  cheby1: [[2, 1, 0.2]],
  cheby2: [[2, 20, 0.2]],
  ellip: [[2, 1, 20, 0.2]],
  sosfilt: [[[[1, 0, 0, 1, 0, 0]], xs]],
  zpk2sos: [[[], [], 1]],
  bilinear: [[[1], [1, 1], 1]],
  buttord: [[0.1, 0.3, 1, 20]],
  firwinBandpass: [[5, 0.1, 0.4]],
  firls: [[5, [0, 0.2, 0.3, 1], [1, 1, 0, 0]]],
  remez: [[25, [0, 0.2, 0.3, 0.5], [1, 0]]],
  savgol: [[xs, 3, 2]],
  wiener: [[xs]],
  deconvolve: [
    [
      [1, 2, 1],
      [1, 1],
    ],
  ],
  idwt: [[[1], [0], 'haar']],
  wavedec: [[xs, 'haar']],
  waverec: [[[[1], [0]], 'haar']],
  cwt: [[xs, [1]]],
  findPeaks: [[xs]],
  peakWidths: [[xs, [1]]],
  csd: [[xs, xs]],
  coherence: [[xs, xs]],
  stft: [[f64]],
  istft: [[{ re: [[4, 0, 0, 0]], im: [[0, 0, 0, 0]] }, { window: 'rectangular' }]],
  decimate: [[Array.from({ length: 128 }, (_, i) => Math.sin(i / 8)), 2]],
  slerp: [[[1, 0, 0, 0], [0, 1, 0, 0], 0.5]],
  quaternionMultiply: [
    [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
  quaternionConjugate: [[[1, 2, 3, 4]]],
  quaternionNormalize: [[[1, 0, 0, 0]]],
  quaternionFromAxisAngle: [[[0, 0, 1], Math.PI / 2]],
  quaternionRotate: [
    [
      [1, 0, 0, 0],
      [1, 0, 0],
    ],
  ],
  quaternionToRotationMatrix: [[[1, 0, 0, 0]]],
  quaternionInverse: [[[1, 0, 0, 0]]],
  quaternionSlerp: [[[1, 0, 0, 0], [0, 1, 0, 0], 0.5]],
  quaternionToEuler: [[[1, 0, 0, 0]]],
  quaternionLog: [[[1, 0, 0, 0]]],
  quaternionExp: [[[0, 0, 0, 0]]],
  quaternionPow: [[[1, 0, 0, 0], 2]],
  quaternionToAxisAngle: [[[1, 0, 0, 0]]],
  quaternionFromRotationMatrix: [
    [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    ],
  ],
  quaternionFromEuler: [[[0, 0, 0]]],
  boundingBox: [
    [
      [
        [0, 0],
        [1, 1],
      ],
    ],
  ],
  procrustes: [
    [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [0, 0],
        [0, 1],
      ],
    ],
  ],
  kdTreeKNN: [
    [
      [
        [0, 0],
        [1, 1],
      ],
      [0, 0],
      1,
    ],
  ],
  kdTreeRadius: [
    [
      [
        [0, 0],
        [1, 1],
      ],
      [0, 0],
      2,
    ],
  ],
  setIsSuperset: [[[1, 2], [1]]],
  setEqual: [[[1], [1]]],
  setDisjoint: [[[1], [2]]],
  rayTriangleIntersect: [
    [
      [0, 0, 0],
      [0, 0, 1],
      [-1, -1, 2],
      [1, -1, 2],
      [0, 1, 2],
    ],
  ],
  rayPlaneIntersect: [[[0, 0, 0], [0, 0, 1], [0, 0, 1], 1]],
  segmentSegmentClosest: [
    [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
  ],
  orient2D: [
    [
      [0, 0],
      [2, 0],
      [0, 2],
    ],
  ],
  orient3D: [
    [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  ],
  inCircle: [
    [
      [0, 0],
      [2, 0],
      [0, 2],
      [0.5, 0.5],
    ],
  ],
  barycentricCoordinates: [
    [
      [0.5, 0.5],
      [0, 0],
      [2, 0],
      [0, 2],
    ],
  ],
  pointInTriangle: [
    [
      [0.5, 0.5],
      [0, 0],
      [2, 0],
      [0, 2],
    ],
  ],
  polygonIsConvex: [
    [
      [
        [0, 0],
        [2, 0],
        [1, 0.5],
        [2, 2],
        [0, 2],
      ],
    ],
  ],
  convexHull: [
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    ],
  ],
  delaunay: [
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    ],
  ],
  voronoi: [
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
    ],
  ],
  alphaShape: [
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      2,
    ],
  ],
  sphericalVoronoi: [
    [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [-1, 0, 0],
      ],
    ],
  ],
  halfspaceIntersection: [
    [
      [
        [1, 0, -1],
        [-1, 0, -1],
        [0, 1, -1],
        [0, -1, -1],
      ],
      [0, 0],
    ],
  ],
  noncentralChi2CDF: [[1, 2, 0.5]],
  noncentralFCDF: [[1, 5, 5, 0.5]],
  noncentralTCDF: [[1, 10, 0.5]],
  circmean: [[[0, 0.1, -0.1]]],
  circstd: [[[0, 0.1, -0.1]]],
  circvar: [[[0, 0.1, -0.1]]],
  vonMisesPDF: [[0, 1]],
  mcnemar: [
    [
      [
        [10, 2],
        [3, 8],
      ],
    ],
  ],
  cochranQ: [
    [
      [
        [1, 0, 1],
        [0, 1, 1],
        [1, 1, 0],
      ],
    ],
  ],
  rootsLegendre: [[4]],
  bsplineFit: [
    [
      [0, 1, 2, 3, 4],
      [0, 1, 0, -1, 0],
    ],
  ],
  bsplineEval: [[{ t: [0, 0, 1, 1], c: [0, 1], k: 1 }, [0.5]]],
  monteCarloIntegrate: [[() => 1, [[0, 1]], { n: 16, seed: 1 }]],
  minimize: [[([x, y]: number[]) => (x - 1) ** 2 + (y + 2) ** 2, [3, 4]]],
  maximize: [[([x, y]: number[]) => -((x - 1) ** 2 + (y + 2) ** 2), [3, 4]]],
  globalMinimize: [
    [
      ([x, y]: number[]) => (x - 1) ** 2 + (y + 2) ** 2,
      [
        [1, 1],
        [-2, -2],
      ],
      { nHops: 2 },
    ],
  ],
  interval: [[1, 2]],
  Interval: [],
  to: [[1, 'm']],
  toBest: [[1]],
  derivativeAt: [[(x: unknown) => x, 2]],
  valueAndDerivativeAt: [[(x: unknown) => x, 2]],
  gradientAt: [[([x, y]: Dual[]) => x.mul(x).add(y), [3, 2]]],
  and: [[true, true]],
  or: [[true, false]],
  xor: [[true, true]],
  not: [[false]],
  arg: [[1]],
  conj: [[1]],
  re: [[1]],
  im: [[1]],
  // Time grids for waveform generation and phase reconstruction.
  chirp: [[[0, 0.25, 0.5], 1, 1, 4]],
  squareWave: [[[0, 1, 4], 0.5]],
  sawtooth: [[[0, 1, 4], 0.5]],
  gaussPulse: [[[0, 0.25, 0.5], 2]],
  sweepPoly: [
    [
      [0, 0.25, 0.5],
      [2, 1],
    ],
  ],
  unwrapPhase: [[[0, 5, 8]]],
  groupDelay: [[[0, 0, 1], [1], [0, 0.5, 1]]],
  fourier: [[(t: number) => t * t, [0, 0.25, 0.5, 1], 1]],
  invFourier: [[(w: number) => ({ re: w * w, im: Math.sin(w) }), [0, 0.25, 0.5, 1], 0.5]],
  lowpassFilter: [[[1, 2, 1, 0], 0.2, 3]],
  highpassFilter: [[[1, 2, 1, 0], 0.2, 3]],
  bandpassFilter: [[[1, 2, 1, 0], 0.1, 0.3, 3]],
  resample: [[[1, 2, 1, 0], 6]],
  spectrogram: [[[1, 2, 1, 0, -1, 2, 0, 1], { windowSize: 4 }]],
  periodogram: [[[1, 2, 1, 0, -1, 2, 0, 1], { nfft: 8 }]],
  welchPSD: [[[1, 2, 1, 0, -1, 2, 0, 1], { frameLength: 4 }]],
  bartlettPSD: [[[1, 2, 1, 0, -1, 2, 0, 1], { frameLength: 4 }]],
  multiTaperPSD: [[[1, 2, 1, 0, -1, 2, 0, 1], { nfft: 8, K: 2 }]],
  goertzel: [[[1, 2, 1, 0, -1, 2, 0, 1], 1, 8]],
  chirpZTransform: [[[1, 2, 1, 0, -1, 2, 0, 1], 4]],
  setUnion: [[[1], [2]]],
  setIntersect: [
    [
      [1, 2],
      [2, 3],
    ],
  ],
  setDifference: [[[1, 2], [2]]],
  setSymDifference: [
    [
      [1, 2],
      [2, 3],
    ],
  ],
  setIsSubset: [[[1], [1, 2]]],
  setSize: [[[1, 2]]],
  setDistinct: [[[1, 1, 2]]],
};

for (const [name, operands] of Object.entries(coreCollectionCalls)) {
  (CALLS[name] ??= []).push(operands);
}
