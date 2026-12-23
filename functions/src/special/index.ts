export { hyp0f1, hyp1f1, hyp2f1, pFq } from './integrals-and-elliptic/hypergeometric.js';
export { polygamma, trigamma, jacobiP, gegenbauerC } from './gamma-zeta/polygamma-orthopoly.js';
export {
  jacobiSN,
  jacobiCN,
  jacobiDN,
  jacobiAM,
  JacobiAmplitude,
  jacobiCD,
  jacobiCS,
  jacobiDC,
  jacobiDS,
  jacobiNC,
  jacobiND,
  jacobiNS,
  jacobiSC,
  jacobiSD,
  jacobiZeta,
} from './integrals-and-elliptic/jacobi-elliptic.js';
export {
  polylog,
  struveH,
  struveL,
  kelvinBer,
  kelvinBei,
  kelvinKer,
  kelvinKei,
  kelvinBerp,
  kelvinBeip,
  kelvinKerp,
  kelvinKeip,
  kelvin,
  barnesG,
} from './wave-and-other/polylog-struve-kelvin-barnes.js';
export { kroneckerDelta } from './wave-and-other/kronecker-delta.js';
export {
  siegelZ,
  riemannSiegelZ,
  lerchPhi,
  parabolicCylinderD,
  parabolicCylinderDPrime,
  pbdv,
  coulombF,
  coulombG,
  coulombFG,
} from './wave-and-other/wave-functions.js';
export type { CoulombFG } from './wave-and-other/wave-functions.js';
export {
  mathieuA,
  mathieuB,
  mathieuCe,
  mathieuCePrime,
  mathieuCem,
  mathieuSe,
  mathieuSePrime,
  mathieuSem,
} from './wave-and-other/mathieu.js';
export {
  spheroidalLambda,
  spheroidalCharacteristic,
  spheroidalAngular,
  spheroidalRadial,
  spheroidalRadialPrime,
  proRad1,
  ferrersP,
} from './wave-and-other/spheroidal.js';
export { erfinv, erfcinv, erfcx, dawson } from './integrals-and-elliptic/erfinv-erfcx-dawson.js';
export {
  expIntegralE1,
  expn,
  sinhIntegral,
  coshIntegral,
} from './integrals-and-elliptic/exp-integrals.js';
export {
  sphericalBesselJ,
  sphericalBesselY,
  sphericalBesselI,
  sphericalBesselK,
  hankelH1,
  hankelH2,
  besselJZeros,
} from './bessel/spherical-bessel.js';
export { BesselYZero } from './bessel/bessel-y-zero.js';
export {
  wigner3j,
  clebschGordan,
  wigner6j,
  sphericalHarmonic,
} from './wave-and-other/angular-momentum.js';
export { hurwitzZeta, dirichletEta } from './gamma-zeta/hurwitz-eta-bernoulli-euler.js';
export { bernoulliPolynomial, eulerPolynomial } from './gamma-zeta/bernoulli-euler-polynomials.js';
export { wrightOmega } from './faddeeva.js';
export {
  eulergamma,
  catalanConstant,
  CATALAN,
  InverseBetaRegularized,
  InverseGammaRegularized,
  leviCivita,
} from './gamma-zeta/everyday-scalars.js';
export { PrimeZetaP, StieltjesGamma, ZetaZero } from './gamma-zeta/zeta-constants-zeros.js';
export {
  ArithmeticGeometricMean,
  agm,
  EllipticTheta,
  WeierstrassP,
  InverseWeierstrassP,
} from './integrals-and-elliptic/elliptic-extended.js';
export {
  HypergeometricU,
  kummerU,
  whittakerM,
  whittakerW,
} from './integrals-and-elliptic/confluent-whittaker.js';
export { meijerG, MeijerG, FoxH } from './integrals-and-elliptic/meijer-fox.js';
export type {
  NumericFoxHParam,
  MeijerGParamPair,
  FoxHParamPair,
} from './integrals-and-elliptic/meijer-fox.js';
export { Root, DifferenceRoot, DifferentialRoot } from './wave-and-other/holonomic-roots.js';
export type {
  AlgebraicRoot,
  HolonomicCoeff,
  DifferenceRootSpec,
  DifferenceRootObject,
  DifferentialRootSpec,
  DifferentialRootObject,
} from './wave-and-other/holonomic-roots.js';
export {
  jve,
  ive,
  kve,
  i0e,
  i1e,
  k0e,
  k1e,
  hankel1e,
  hankel2e,
  jvp,
  ivp,
  kvp,
  h2vp,
} from './bessel/bessel-scaled-derivatives.js';
export { jnpZeros, jnynZeros, jnjnpZeros } from './bessel/bessel-zeros-extra.js';
export type { JnynZeros, JnjnpZeros } from './bessel/bessel-zeros-extra.js';
export {
  itj0y0,
  iti0k0,
  it2j0y0,
  it2i0k0,
  itairy,
  itstruve0,
  it2struve0,
  itmodstruve0,
} from './bessel/bessel-struve-integrals.js';
export {
  ker,
  kei,
  kerp,
  keip,
  kerZeros,
  keiZeros,
  kerpZeros,
  keipZeros,
  kelvinZeros,
} from './wave-and-other/kelvin-zeros.js';
export type { KelvinZeros } from './wave-and-other/kelvin-zeros.js';
export { invBoxcox, invBoxcox1p, huber } from './gamma-zeta/box-cox-huber.js';
export { kolmogorov, kolmogi } from './gamma-zeta/kolmogorov-limit.js';
export {
  InverseJacobiSN,
  InverseJacobiCN,
  InverseJacobiDN,
  InverseJacobiNS,
  InverseJacobiNC,
  InverseJacobiND,
  InverseJacobiSC,
  InverseJacobiSD,
  InverseJacobiCS,
  InverseJacobiCD,
  InverseJacobiDS,
  InverseJacobiDC,
} from './integrals-and-elliptic/jacobi-inverse.js';
export {
  JacobiEpsilon,
  JacobiZN,
  JacobiZeta,
  KleinInvariantJ,
} from './integrals-and-elliptic/jacobi-epsilon-zeta.js';
export {
  HeunB,
  HeunBPrime,
  HeunC,
  HeunCPrime,
  HeunD,
  HeunDPrime,
  HeunG,
  HeunGPrime,
  HeunT,
  HeunTPrime,
} from './heun-lame/heun.js';
export {
  LameC,
  LameCPrime,
  LameEigenvalueA,
  LameEigenvalueB,
  LameS,
  LameSPrime,
} from './heun-lame/lame.js';
export { HypergeometricPFQRegularized } from './heun-lame/pfq-regularized.js';
export { HarmonicPolyLog } from './heun-lame/harmonic-polylog.js';
export { Hyperfactorial } from './gamma-zeta/hyperfactorial.js';
export {
  hermite,
  hermitenorm,
  jacobi,
  laguerre,
} from './gamma-zeta/orthopoly-classical-objects.js';
// The SciPy and Wolfram names of functions above.
export { HypergeometricU as hyperu } from './integrals-and-elliptic/confluent-whittaker.js';
export { lerchPhi as HurwitzLerchPhi } from './wave-and-other/wave-functions.js';
// Special functions, long tail part 4/4 (#1632).
export { sindg, softplus, tandg, voigtProfile, zetac } from './gamma-zeta/scipy-scalar-tail.js';
export {
  ZernikeR,
  shChebyt,
  shChebyu,
  shJacobi,
  shLegendre,
} from './gamma-zeta/shifted-orthopoly.js';
export {
  SphericalHankelH1,
  SphericalHankelH2,
  wrightBessel,
  y0Zeros,
  y1Zeros,
  y1pZeros,
  ynZeros,
  ynpZeros,
  yvp,
} from './bessel/bessel-y-derivatives-zeros.js';
export type { BesselYZerosOptions, BesselZeroTable } from './bessel/bessel-y-derivatives-zeros.js';
export { ScorerGi, ScorerGiPrime, ScorerHi, ScorerHiPrime, WeberE } from './bessel/scorer-weber.js';
export { SiegelTheta } from './integrals-and-elliptic/siegel-theta.js';
export type {
  ThetaCharacteristics,
  ThetaMatrix,
  ThetaVector,
} from './integrals-and-elliptic/siegel-theta.js';
export {
  WeierstrassE1,
  WeierstrassE2,
  WeierstrassE3,
  WeierstrassEta1,
  WeierstrassEta2,
  WeierstrassEta3,
  WeierstrassHalfPeriodW1,
  WeierstrassHalfPeriodW2,
  WeierstrassHalfPeriodW3,
  WeierstrassHalfPeriods,
  WeierstrassInvariantG2,
  WeierstrassInvariantG3,
  WeierstrassInvariants,
  WeierstrassPPrime,
  WeierstrassSigma,
  WeierstrassZeta,
} from './integrals-and-elliptic/weierstrass-lattice.js';
export type {
  WeierstrassFunction,
  WeierstrassLatticeProperty,
  WeierstrassPair,
  WeierstrassScalar,
} from './integrals-and-elliptic/weierstrass-lattice.js';
export { smirnov, smirnovi, stdtridf, tklmbda } from './wave-and-other/smirnov-tukey-student.js';
export {
  WignerD,
  sphHarmYAll,
  sphLegendreP,
  sphLegendrePAll,
} from './wave-and-other/spherical-legendre.js';
export type {
  SphericalDerivativeOrder,
  SphericalHarmonicTables,
} from './wave-and-other/spherical-legendre.js';
export {
  SpheroidalJoiningFactor,
  SpheroidalPS,
  SpheroidalPSPrime,
  SpheroidalQS,
  SpheroidalQSPrime,
  SpheroidalRadialFactor,
  SpheroidalS1,
  SpheroidalS1Prime,
  SpheroidalS2,
  SpheroidalS2Prime,
} from './wave-and-other/spheroidal-wolfram.js';

// Special functions, long tail part 3 (#1631).
export {
  logExpit,
  multigammaln,
  powm1,
  pseudoHuber,
  radian,
  relEntr,
  rgamma,
  ndtriExp,
} from './gamma-zeta/stable-scalars.js';
export { legendrePolynomial, legendrePAll, lqn, lqmn } from './gamma-zeta/legendre-sequences.js';
export type {
  LegendrePolynomialOptions,
  LegendrePAllOptions,
} from './gamma-zeta/legendre-sequences.js';
export { logBarnesG, riemannSiegelTheta, riemannXi } from './gamma-zeta/barnes-siegel-xi.js';
export { MultiplePolyLog, MultipleZeta } from './gamma-zeta/multiple-zeta-polylog.js';
export {
  QPochhammer,
  QFactorial,
  QBinomial,
  QGamma,
  QPolyGamma,
  QHypergeometricPFQ,
} from './gamma-zeta/q-analogues.js';
export type { QArgument } from './gamma-zeta/q-analogues.js';
export { MarcumQ } from './gamma-zeta/marcum-q.js';
export {
  NevilleThetaC,
  NevilleThetaD,
  NevilleThetaN,
  NevilleThetaS,
  ModularLambda,
} from './integrals-and-elliptic/neville-modular.js';
export { MittagLefflerE } from './integrals-and-elliptic/mittag-leffler.js';
export { lmbda, riccatiJn, riccatiYn, logWrightBessel } from './bessel/lambda-riccati-wright.js';
export type { ValueDerivativeSequence } from './bessel/lambda-riccati-wright.js';
export {
  LommelS1,
  LommelS2,
  LommelT1,
  LommelT2,
  modfresnelp,
  modfresnelm,
} from './ode-functions/lommel.js';
export {
  oblCv,
  oblCvSeq,
  proCvSeq,
  oblAng1,
  oblAng1Cv,
  proAng1Cv,
  oblRad1,
  oblRad1Cv,
  oblRad2,
  oblRad2Cv,
  proRad1Cv,
  proRad2,
  proRad2Cv,
} from './ode-functions/spheroidal-wave.js';
export type { ValueAndSlope } from './ode-functions/taylor-ode-stepper.js';
export {
  pbvv,
  pbvvSeq,
  pbdvSeq,
  pbwa,
  pbdnSeq,
} from './ode-functions/parabolic-cylinder-sequences.js';
export {
  mathieuEvenCoef,
  mathieuOddCoef,
  mathieuModcem1,
  mathieuModcem2,
  mathieuModsem1,
  mathieuModsem2,
  mathieuCharacteristicExponent,
  mathieuCPrime,
  mathieuSPrime,
} from './ode-functions/mathieu-modified-and-general.js';
export { PauliMatrix } from './wave-and-other/pauli-matrix.js';

// Special functions of the SciPy and Wolfram long tail, part 1 (#1629).
export { aiZeros, biZeros, AiryAiZero, AiryBiZero } from './bessel/airy-zeros.js';
export type { AiZeros, BiZeros } from './bessel/airy-zeros.js';
export { AngerJ, besselpoly, h1vp } from './bessel/bessel-integrals-anger.js';
export { DirichletBeta, DirichletLambda } from './gamma-zeta/dirichlet-beta-lambda.js';
export {
  boxcox1p,
  boxcoxTransform,
  cosdg,
  cosm1,
  cotdg,
  ellipkm1,
  exp10,
  exprel,
  factorialk,
  gammasgn,
} from './gamma-zeta/elementary-helpers.js';
export type { FactorialkOptions } from './gamma-zeta/elementary-helpers.js';
export { GeneralizedPolyLog } from './gamma-zeta/generalized-polylog.js';
export {
  chebyc,
  chebys,
  chebyt,
  chebyu,
  gegenbauer,
  genlaguerre,
} from './gamma-zeta/orthopoly-objects.js';
export {
  assocLaguerre,
  assocLegendrePAll,
  evalChebyc,
  evalChebys,
  evalGenlaguerre,
  evalHermitenorm,
  evalShChebyt,
  evalShChebyu,
  evalShJacobi,
  evalShLegendre,
} from './gamma-zeta/orthopoly-values.js';
export type { AssocLegendrePAllOptions } from './gamma-zeta/orthopoly-values.js';
export { AppellF1, AppellF2, AppellF3, AppellF4 } from './integrals-and-elliptic/appell-series.js';
export { BilateralHypergeometricPFQ } from './integrals-and-elliptic/bilateral-hypergeometric.js';
export {
  carlsonRE,
  carlsonRG,
  carlsonRK,
  carlsonRM,
  elliprg,
} from './integrals-and-elliptic/carlson-complex.js';
export {
  EllipticExp,
  EllipticExpPrime,
  EllipticLog,
} from './integrals-and-elliptic/elliptic-curve-log.js';
export {
  ellipHarm,
  ellipHarm2,
  ellipNormal,
} from './integrals-and-elliptic/ellipsoidal-harmonics.js';
export {
  erfZeros,
  FresnelF,
  FresnelG,
  fresnelcZeros,
  fresnelsZeros,
  fresnelZeros,
} from './integrals-and-elliptic/erf-fresnel-extra.js';
export type { FresnelZeros } from './integrals-and-elliptic/erf-fresnel-extra.js';
export {
  DedekindEta,
  EllipticNomeQ,
  EllipticThetaPrime,
} from './integrals-and-elliptic/modular-theta-nome.js';
export { CoulombH2 } from './wave-and-other/coulomb-h2.js';
export {
  beip,
  beipZeros,
  beiZeros,
  berp,
  berpZeros,
  berZeros,
} from './wave-and-other/kelvin-ber-bei-zeros.js';
// Generalised functions (#1622)
export {
  dirac,
  diracDelta,
  diracComb,
  discreteIndicator,
  heavisideTheta,
  heavisideLambda,
  heavisidePi,
  unitStep,
  unitBox,
  unitTriangle,
  ramp,
  rectangularPulse,
  triangularPulse,
} from './generalized-functions/steps-and-impulses.js';
// Dilogarithm and offset logarithmic integral (#1625)
export { dilog, Li } from './integrals-and-elliptic/dilog-and-offset-li.js';
