/**
 * Probability distribution families, part 3 of 5 (#1679): the extended univariate families, copulas,
 * laws made from data or from a process, random matrices and random graphs.
 */
export {
  alphaDist,
  betaPrimeDist,
  chiDist,
  dagumDist,
  exponentiatedWeibullDist,
  foldedCauchyDist,
  foldedNormalDist,
  frechetDist,
  generalizedGammaDist,
  gibratDist,
  halfCauchyDist,
  halfGeneralizedNormalDist,
  halfLogisticDist,
  smithBainDist,
} from '../families/extended-families/positive-laws.js';
export {
  anglitDist,
  arcsineDist,
  argusDist,
  bradfordDist,
  cosineDist,
  generalizedHalfLogisticDist,
} from '../families/extended-families/bounded-laws.js';
export {
  crystalBallDist,
  doubleGammaDist,
  doubleParetoLogNormalDist,
  doubleWeibullDist,
  exGaussianDist,
  expGammaDist,
  exponentialPowerDist,
  fisherZDist,
  generalizedLogisticDist,
  generalizedNormalDist,
} from '../families/extended-families/real-line-laws.js';
export {
  beniniDist,
  benktanderGibratDist,
  benktanderWeibullDist,
  generalizedExponentialDist,
  hjorthDist,
  hotellingTSquareDist,
  hyperexponentialDist,
} from '../families/extended-families/actuarial-laws.js';
export {
  davisDist,
  generalizedHyperbolicDist,
  generalizedInverseGaussianDist,
  hyperbolicDist,
} from '../families/extended-families/bessel-laws.js';
export { beckmannDist, hoytDist } from '../families/extended-families/radial-laws.js';
export {
  benfordDist,
  betaNegativeBinomialDist,
  boltzmannDist,
  borelTannerDist,
  discreteLaplaceDist,
  fisherHypergeometricDist,
} from '../families/extended-families/integer-laws.js';
export { batesDist } from '../families/extended-families/uniform-means.js';
export { gaussHypergeometricDist } from '../families/extended-families/gauss-hypergeometric.js';
export { coxianDist, firstPassageTimeDist } from '../families/extended-families/passage-laws.js';
export {
  categoricalDist,
  dataDist,
  histogramDist,
  jointCategoricalDist,
  type CategoricalDistribution,
  type DataDistOptions,
  type DataDistribution,
  type HistogramDistOptions,
  type HistogramDistribution,
  type JointCategoricalDistribution,
  type NestedWeights,
} from '../families/extended-families/sample-laws.js';
export { compoundPoissonDist } from '../families/compound-laws/compound-poisson.js';
export {
  binormalDist,
  type BinormalDistribution,
} from '../families/multivariate-families/binormal.js';
export {
  dirichletMultinomialDist,
  type DirichletMultinomialDistribution,
} from '../families/multivariate-families/dirichlet-multinomial.js';
export {
  copulacdf,
  copulaparam,
  copulapdf,
  copularnd,
  copulastat,
  type CopulaFamily,
  type CopulaRankOptions,
  type CopularndOptions,
} from '../copulas/copula-functions.js';
export {
  copulaDist,
  type CopulaDistribution,
  type CopulaKernelSpec,
} from '../copulas/copula-distribution.js';
export {
  circularOrthogonalMatrixDist,
  circularQuaternionMatrixDist,
  circularRealMatrixDist,
  circularSymplecticMatrixDist,
  circularUnitaryMatrixDist,
  gaussianOrthogonalMatrixDist,
  gaussianSymplecticMatrixDist,
  gaussianUnitaryMatrixDist,
  type CircularMatrixDistribution,
  type GaussianMatrixDistribution,
  type MatrixDistribution,
} from '../random-objects/matrix-ensembles.js';
export {
  barabasiAlbertGraphDist,
  bernoulliGraphDist,
  degreeGraphDist,
  type GraphDistribution,
  type VertexPair,
} from '../random-objects/graph-models.js';
