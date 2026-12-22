/**
 * Elementwise NumPy, MATLAB, Mathcad, and Mathematica ufuncs, constants, and
 * coordinate/angle helpers (#1605).
 *
 * @packageDocumentation
 */

export { copysign, signbit, ldexp, frexp, modf, nextafter, spacing } from './float-bits.js';

export {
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
} from './division-rounding.js';

export {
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
} from './exp-power-real.js';

export {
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
} from './bits-and-predicates.js';

export {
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
} from './constants-and-symbols.js';

export {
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
} from './coordinates-angles.js';
