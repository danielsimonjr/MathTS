/**
 * Typed dispatch selects a synchronous overload for Float64Array inputs.
 * Only parallel* exports use workers for batched operations.
 *
 * @packageDocumentation
 */
// =============================================================================
// Core Typed Functions
// =============================================================================

// Arithmetic functions (includes parallel Float64Array support)
export {
  add,
  subtract,
  multiply,
  divide,
  unaryMinus,
  unaryPlus,
  abs,
  sign,
  pow,
  sqrt,
  square,
  cube,
  cbrt,
  nthRoot,
  exp,
  log,
  log10,
  log2,
  log1p,
  expm1,
  round,
  floor,
  ceil,
  fix,
  mod,
  gcd,
  lcm,
  xgcd,
  norm,
  sinh,
  cosh,
  tanh,
  equal,
  smaller,
  larger,
  smallerEq,
  largerEq,
  compare,
  min,
  max,
  sum,
  mean,
  variance,
  std,
  dot,
  floorDivide,
  typedArithmetic,
  copysign,
  signbit,
  ldexp,
  frexp,
  modf,
  nextafter,
  spacing,
  fmod,
  rem,
  divmod,
  idivide,
  type IDivideRoundingMode,
  quotient,
  rint,
  around,
  trunc,
  roundTo,
  floorTo,
  ceilTo,
  truncTo,
  integerPart,
  fractionalPart,
  mixedFractionParts,
  exp2,
  logaddexp,
  logaddexp2,
  reciprocal,
  reallog,
  realsqrt,
  realpow,
  ln0,
  fabs,
  realAbs,
  realSign,
  floatPower,
  hypotElementwise,
  i0,
  absArg,
  angle,
  realIfClose,
  bitget,
  bitset,
  bitwiseCount,
  packbits,
  unpackbits,
  type BitOrder,
  type PackbitsOptions,
  type UnpackbitsOptions,
  heaviside,
  boole,
  unitize,
  rescale,
  ratios,
  cantorStaircase,
  numericalOrder,
  functionInjective,
  functionSign,
  type FunctionAnalysisOptions,
  eulerGamma,
  glaisher,
  khinchin,
  goldenAngle,
  degreeRad,
  champernowneNumber,
  directedInfinity,
  complexInfinity,
  indeterminate,
  undefinedValue,
  type DirectedInfinityValue,
  type IndeterminateValue,
  type UndefinedValue,
  fromPolarCoordinates,
  toPolarCoordinates,
  fromSphericalCoordinates,
  toSphericalCoordinates,
  vectorAngle,
  planarAngle,
  type PlanarAngleOrientation,
  polygonAngle,
  type PolygonAngleOptions,
  dihedralAngle,
  solidAngle,
  polyhedronAngle,
  type PolyhedronEdgeAngle,
  eulerMatrix,
  rollPitchYawMatrix,
  angleVector,
  anglePath,
  type AnglePathOptions,
  anglePath3D,
  type AnglePath3DOptions,
  angleBisector,
  type GeometricRay,
  circlePoints,
  type CirclePointsOptions,
  triangleConstruct,
  type GeometricCircle,
  type TriangleConstructType,
} from '@danielsimonjr/mathts-arithmetic';
export { num, den } from './exact/fraction-parts.js';
export {
  fsum,
  nanmean,
  nanvariance,
  nanstd,
  matmul,
  transpose,
  matvec,
  outer,
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
  type GcdFunction,
  type VarNormalization,
} from '@danielsimonjr/mathts-arithmetic/internal';

// Typed trigonometry is owned by its domain package.

export {
  sin,
  cos,
  tan,
  csc,
  sec,
  cot,
  sind,
  cosd,
  tand,
  cotd,
  secd,
  cscd,
  sinpi,
  cospi,
  asin,
  acos,
  atan,
  atan2,
  atan2xy,
  acsc,
  asec,
  acot,
  asind,
  acosd,
  atand,
  acotd,
  asecd,
  acscd,
  atan2d,
  asinh,
  acosh,
  atanh,
  toRadians,
  toDegrees,
  hypot,
  cart2pol,
  pol2cart,
  cart2sph,
  sph2cart,
  gudermannian,
  inverseGudermannian,
  haversineFn,
  inverseHaversine,
  dmsList,
  fromDMS,
  sincUnnormalized,
  typedTrigonometry,
  type Atan2dCallable,
  type Cartesian2DCoordinates,
  type Cartesian3DCoordinates,
  type CylindricalCoordinates,
  type DMSInput,
  type DMSTriple,
  type InverseRealTrigCallable,
  type NumericCollection,
  type Polar2DCoordinates,
  type RealTrigCallable,
  type RealVariantCallable,
  type SphericalCoordinates,
  type TrigMatrix,
} from '@danielsimonjr/mathts-trigonometry';

// Statistics functions (parallel-first)
export * from './statistics.js';
export { typedStatistics } from './statistics.js';

// Signal processing functions (parallel-first)
export * from './signal.js';
export { typedSignal } from './signal.js';

// Bitwise functions (Int32Array elementwise via ComputePool)
export * from './bitwise.js';
export { typedBitwise } from './bitwise.js';

// Logical functions (and / or / xor / not / nullish across all numeric types)
export * from './logical.js';
export { typedLogical } from './logical.js';

// Complex helper functions (arg / conj / im / re across numeric + Complex types)
export * from './complex.js';
export { typedComplex } from './complex.js';

// Set functions (setUnion / setIntersect / setDifference / setSymDifference /
//                setIsSubset / setMultiplicity / setPowerset / setDistinct /
//                setSize / setCartesian)
export {
  setCartesian,
  setDifference,
  setDisjoint,
  setDistinct,
  setEqual,
  setIntersect,
  setIsSubset,
  setIsSuperset,
  setMultiplicity,
  setPowerset,
  setSize,
  setSymDifference,
  setUnion,
  typedSet,
} from './set.js';

// Special functions (erf, beta, bessel, etc.)
export * from './special.js';
export * from './fast-paths/fused.js';
export { typedSpecial } from './special.js';

// Probability distribution functions
export * from './distributions.js';
export { typedDistributions } from './distributions.js';
export { workerKernel } from './fast-paths/worker-kernels.js';

// Geometry functions (pure math)
export * from './geometry.js';

// Algebra functions (polynomial, expression manipulation)
export * from './algebra.js';
export { typedAlgebra } from './algebra.js';
// Real-root isolation over coefficient vectors (Sturm, Descartes); it builds on
// `polyval` from `algebra/polynomial-cas.ts` and sits below the CAS layer (#2682).
export {
  sturmSequence,
  sturmRootCount,
  descartesSignChanges,
  isolateRealRoots,
  realRoots,
} from './polynomial/real-roots.js';
export {
  polysub,
  polydiv,
  polypow,
  polymulx,
  polytrim,
  polyline,
  polyint,
  polycompanion,
  conv,
  deconv,
  type PolyDivResult,
  type PolyDivOptions,
  type PolyIntOptions,
  type ConvShape,
  type DeconvMethod,
  type DeconvOptions,
  type DeconvResult,
} from './polynomial/power-series.js';
export {
  polyroots,
  roots,
  polyfromroots,
  poly,
  polyeig,
  type PolyEigResult,
} from './polynomial/roots.js';
export {
  polyvalm,
  polyvalnd,
  polyval2d,
  polyval3d,
  polygrid2d,
  polygrid3d,
  polyvalfromroots,
  polyvander,
  polyvander2d,
  polyvander3d,
  type PolyValmOptions,
  type NestedNumberArray,
  type CoordInput,
} from './polynomial/evaluation.js';
export {
  polyfit,
  type PolyFitOptions,
  type PolyFitStructure,
  type PolyFitResult,
} from './polynomial/polyfit.js';
export type { UnitPolyFitOptions, UnitPolyFitResult } from './polynomial/polyfit-units.js';
export { Poly1d, poly1d, type Poly1dOperand, type Poly1dDivResult } from './polynomial/poly1d.js';
export type { PolynomialOrder, PolynomialScalar } from './polynomial/helpers.js';
// Orthogonal-polynomial series and series classes of numpy.polynomial (#1615, #1616, #1617).
export {
  chebadd,
  chebsub,
  chebmulx,
  chebmul,
  chebdiv,
  chebpow,
  chebval,
  chebval2d,
  chebval3d,
  chebvalnd,
  chebgrid2d,
  chebgrid3d,
  chebder,
  chebint,
  chebline,
  chebtrim,
  cheb2poly,
  poly2cheb,
  chebfromroots,
  chebcompanion,
  chebroots,
  chebvander,
  chebvander2d,
  chebvander3d,
  chebfit,
  chebweight,
  chebpts1,
  chebpts2,
  chebinterpolate,
} from './polynomial/orthogonal-series/chebyshev-series.js';
export {
  legadd,
  legsub,
  legmulx,
  legmul,
  legdiv,
  legpow,
  legval,
  legval2d,
  legval3d,
  legvalnd,
  leggrid2d,
  leggrid3d,
  legder,
  legint,
  legline,
  legtrim,
  leg2poly,
  poly2leg,
  legfromroots,
  legcompanion,
  legroots,
  legvander,
  legvander2d,
  legvander3d,
  legfit,
  legweight,
} from './polynomial/orthogonal-series/legendre-series.js';
export {
  lagadd,
  lagsub,
  lagmulx,
  lagmul,
  lagdiv,
  lagpow,
  lagval,
  lagval2d,
  lagval3d,
  lagvalnd,
  laggrid2d,
  laggrid3d,
  lagder,
  lagint,
  lagline,
  lagtrim,
  lag2poly,
  poly2lag,
  lagfromroots,
  lagcompanion,
  lagroots,
  lagvander,
  lagvander2d,
  lagvander3d,
  lagfit,
  lagweight,
} from './polynomial/orthogonal-series/laguerre-series.js';
export {
  hermadd,
  hermsub,
  hermmulx,
  hermmul,
  hermdiv,
  hermpow,
  hermval,
  hermval2d,
  hermval3d,
  hermvalnd,
  hermgrid2d,
  hermgrid3d,
  hermder,
  hermint,
  hermline,
  hermtrim,
  herm2poly,
  poly2herm,
  hermfromroots,
  hermcompanion,
  hermroots,
  hermvander,
  hermvander2d,
  hermvander3d,
  hermfit,
  hermweight,
} from './polynomial/orthogonal-series/hermite-series.js';
export {
  hermeadd,
  hermesub,
  hermemulx,
  hermemul,
  hermediv,
  hermepow,
  hermeval,
  hermeval2d,
  hermeval3d,
  hermevalnd,
  hermegrid2d,
  hermegrid3d,
  hermeder,
  hermeint,
  hermeline,
  hermetrim,
  herme2poly,
  poly2herme,
  hermefromroots,
  hermecompanion,
  hermeroots,
  hermevander,
  hermevander2d,
  hermevander3d,
  hermefit,
  hermeweight,
  hermegauss,
} from './polynomial/orthogonal-series/hermite-e-series.js';
export {
  mapparms,
  mapdomain,
  getdomain,
  type SeriesDomain,
} from './polynomial/orthogonal-series/series-domain.js';
export {
  PolynomialSeries,
  Polynomial,
  Chebyshev,
  Legendre,
  Laguerre,
  Hermite,
  HermiteE,
  type PolynomialSeriesClass,
  type PolynomialSeriesOperand,
  type PolynomialSeriesFitOptions,
  type PolynomialSeriesFitResult,
} from './polynomial/orthogonal-series/polynomial-series.js';
export type {
  RealSeriesOperand,
  SeriesDerivativeOptions,
  SeriesDivisionResult,
  SeriesEvalOptions,
  SeriesFitOptions,
  SeriesFitResult,
  SeriesIntegralOptions,
  SeriesMapOptions,
  SeriesVector,
} from './polynomial/orthogonal-series/series-bindings.js';
export type { SeriesOperand, SeriesValue } from './polynomial/orthogonal-series/split-array.js';

// Numerical integration functions (plain exports - callback arguments)
export * from './integration.js';

// Interpolation functions (plain exports - return functions)
export * from './interpolation.js';

// Numerical methods (root finding, optimization, ODE, curve fitting, etc.)
export * from './numeric.js';

// Extended combinatorics functions (mathTyped dispatch)
export * from './combinatorics.js';

// Graph theory functions (pure exports)
export * from './graph.js';

// Distribution objects (factory functions returning Distribution objects)
export * from './dist-objects.js';

// Statistical hypothesis tests
export * from './hypothesis.js';

// CAS (Computer Algebra System) functions are re-exported from the package
// entry point (`functions/src/index.ts`), not here: `cas.ts` imports the
// expression evaluator from `support/evaluate.ts`, which imports this barrel.
// Routing the cas re-export through the entry point keeps the module graph
// acyclic.

// Matrix operations (characteristic polynomial, RREF, Cholesky, etc.)
// The public `cond` is the SVD-based typed-dispatch version from matrix-ops.ts
// (delegates to the matrix-package primitive). A second, shadowed power-iteration
// `cond` formerly lived in numeric.ts and was removed in the dedup campaign — it
// was unreachable (this barrel's `export *` collision + explicit override made
// matrix-ops' `cond` win) and had no internal caller.
export * from './matrix-ops.js';
// The public `expm` is the native `matrixExpm` (B2).
export { matrixExpm as expm } from './matrix-ops.js';

// WebGPU-accelerated matrix operations (gpuMatmul, gpuAdd, gpuTranspose, gpuScale)
export * from './fast-paths/gpu.js';

// WebGPU opt-in surface. The GPU tier computes in f32 and is OFF by default;
// `enableGpu()` is how a caller opts in (see `fuseUnaryChainAsync`).
export { enableGpu, disableGpu, isGpuEnabled, GPU_MIN_ELEMENTS } from '@danielsimonjr/mathts-gpu';
export {
  elementwiseChainGpuDispatch,
  elementwiseChainReduceGpuDispatch,
  GPU_REDUCE_OPS,
  type GpuReduceOp,
  isGpuChainSupported,
  resetGpuElementwise,
  GPU_ELEMENTWISE_OPS,
  type GpuElementwiseOp,
  type GpuChainOptions,
} from '../gpu-kernels/elementwise-gpu.js';

// WebGPU FFT (Stockham autosort, f32). Opt-in like every GPU path; declines below
// GPU_MIN_ELEMENTS, where it is MEASURABLY slower than the CPU core (0.25x at n=2^14).
export {
  fftGpuDispatch,
  resetGpuFft,
  type GpuFftOptions,
  type GpuFftResult,
} from '../gpu-kernels/fft-gpu.js';

// Relational functions (deepEqual, unequal, compareNatural, compareText,
//                       compareUnits, equalScalar, equalText)
export * from './relational.js';
export { typedRelational } from './relational.js';

// String formatting functions (bin, hex, oct, format, print)
export * from './string.js';
export { typedString } from './string.js';

// Probability & combinatorics functions (bernoulli, combinations, combinationsWithRep,
// multinomial, permutations, random, randomInt, pickRandom)
export * from './probability.js';
export { typedProbability } from './probability.js';

// The public factorial, stirlingS2, bellNumbers, catalan, composition, invmod and isPrime: the
// mathjs-derived factories with exact bigint and Fraction rows (#1860).
export {
  factorial,
  stirlingS2,
  bellNumbers,
  catalan,
  composition,
  invmod,
  isPrime,
} from './exact/counting.js';

// Unit dimensional-analysis functions (to, toBest)
export * from './unit.js';
export { typedUnit } from './unit.js';

// =============================================================================
// Combined Exports
// =============================================================================

import { typedArithmetic } from '@danielsimonjr/mathts-arithmetic/internal';
import { typedTrigonometry } from '@danielsimonjr/mathts-trigonometry';
import { typedStatistics } from './statistics.js';
import { typedSignal } from './signal.js';
import {
  fibonacci,
  lucas,
  doubleFactorial,
  risingFactorial,
  fallingFactorial,
  subfactorial,
  prime,
  nextPrime,
  primePi,
  primeFactors,
  divisors,
  eulerPhi,
  divisorSigma,
  carmichaelLambda,
  moebiusMu,
  jacobiSymbol,
  chineseRemainder,
  lucasL,
  partitions,
  harmonicNumber,
  integerDigits,
} from './combinatorics.js';
import { typedSpecial } from './special.js';
import { typedDistributions } from './distributions.js';
import { typedAlgebra } from './algebra.js';
import { typedUnit } from './unit.js';

/**
 * All typed functions combined (parallel-first)
 *
 * This includes all arithmetic, trigonometric, statistics, signal
 * processing, special, probability distribution, combinatorics,
 * graph theory, distribution objects, hypothesis test, and algebra functions.
 */
export const typedFunctions = {
  ...typedArithmetic,
  ...typedTrigonometry,
  ...typedStatistics,
  ...typedSignal,
  fibonacci,
  lucas,
  doubleFactorial,
  risingFactorial,
  fallingFactorial,
  subfactorial,
  prime,
  nextPrime,
  primePi,
  primeFactors,
  divisors,
  eulerPhi,
  divisorSigma,
  carmichaelLambda,
  moebiusMu,
  jacobiSymbol,
  chineseRemainder,
  lucasL,
  partitions,
  harmonicNumber,
  integerDigits,
  ...typedSpecial,
  ...typedDistributions,
  ...typedAlgebra,
  ...typedUnit,
};

// Sampled-data reductions, numeric gradient and numeric Hessian / Jacobian (#2682).
export {
  logsumexp,
  softmax,
  log_softmax,
  logSoftmax,
  type SampleNestedNumberArray,
  cumprod,
  cummax,
  cummin,
  cumtrapz,
} from './expression-adapters/sample-reductions.js';
export { gradient } from './expression-adapters/sample-gradient.js';
export { hessian, numericJacobian } from './expression-adapters/numeric-derivatives.js';

// Array creation, coordinate grids, shaped fills, matrix builders, and coercion (#1604).
export * from './array-creation/index.js';

// Elementwise selection, predicates, comparisons, rounding options, and string helpers (#1608).
export * from './array-ops/index.js';

// Index, NaN-aware, percentile and cumulative reductions along an axis (#1609).
export * from './axis-reductions/index.js';

// Indexing helpers, element replacement, binning and table lookup (#1612).
export * from './indexing-binning/index.js';

// Sorting, searching, partitioning, unique, membership, and set operations (#1610).
export * from './sorting-sets/index.js';

// Wolfram Language list-processing and functional primitives (#1613).
export * from './wolfram-lists/index.js';

// Array stacking, splitting, reshaping, broadcasting, flipping, padding, and editing (#1611).
export * from './array-manipulation/index.js';

// Unified dispatchers for operations shared across array/list parity families.
export {
  unifiedPartition as partition,
  unifiedSplit as split,
  unifiedAppend as append,
  unifiedInsert as insert,
  unifiedDeleteElements as deleteElements,
  unifiedPermute as permute,
} from './unified/array-ops.js';

// Numeric precision, machine-limit constants, predicates, real exponent, rational
// decomposition, and numerical chopping (#1607, #1605), owned by @danielsimonjr/mathts-core.
export {
  machineEpsilon,
  machinePrecision,
  maxMachineNumber,
  minMachineNumber,
  maxNumber,
  minNumber,
  minPrecision,
  maxPrecision,
  maxExtraPrecision,
  precision,
  accuracy,
  setPrecision,
  setAccuracy,
  digits,
  inexactNumberQ,
  realValuedNumberQ,
  realExponent,
  numeratorDenominator,
  chop,
} from '@danielsimonjr/mathts-core';
export type {
  PrecisionScalar,
  RationalInput,
  MappableMatrix,
  PrecisionInput,
  PrecisionResult,
  ChopInput,
} from '@danielsimonjr/mathts-core';
