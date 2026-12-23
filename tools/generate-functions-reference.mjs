#!/usr/bin/env node
/**
 * Generate (and CI-check) the complete export index for the MathTS API docs so the
 * reference docs cannot silently drift behind each package's export surface.
 *
 *   node tools/generate-functions-reference.mjs          # rewrite the indexes
 *   node tools/generate-functions-reference.mjs --check  # fail if any is stale (CI)
 *
 * Covered docs (each gets a generated "Complete export index" block; only the block
 * between the BEGIN/END markers is generated — the curated prose/tables above it are
 * left untouched):
 *   - functions: docs/reference/functions.md (+ functions.html mirror) AND docs/api/functions.md
 *   - compat / core / matrix / parallel / expression / workbook / plot: docs/api/<pkg>.md
 *
 * To cover a new package, add a row to TARGETS.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { packageDotEntry } from './package-dot-entry.mjs';
// The label of the catch-all group is defined once, in the module that reads the index back.
import { UNCATEGORIZED as OTHER } from './reference-index.mjs';

// Bun may still compile `core/src` (root tsconfig `paths`) even with
// `--tsconfig-override`. `__PKG_VERSION__` is a tsdown define; the bun-test
// preload sets the same name on globalThis. Seed it here before any package
// import so `docs:functions` does not throw ReferenceError.
if (typeof globalThis.__PKG_VERSION__ !== 'string') {
  globalThis.__PKG_VERSION__ = '0.0.0-source';
}

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const BEGIN = '<!-- BEGIN GENERATED EXPORT INDEX (tools/generate-functions-reference.mjs) -->';
const END = '<!-- END GENERATED EXPORT INDEX -->';
// functions.html is a self-rendering page: it embeds the raw markdown in a
// <script id="md" type="text/markdown"> block and renders it client-side. Keep that
// embedded copy in sync (each non-blank line indented 6 spaces to match the
// surrounding HTML, as the page dedents before rendering).
const MD_OPEN = '<script id="md" type="text/markdown">';
const MD_CLOSE = '</script>';

/** Packages whose export index is generated into an API doc. `refDoc`/`html` are the
 *  functions-only canonical reference + its self-rendering html mirror. Paths are
 *  relative to the repo root; `pkg` names the workspace whose dist/index.js is read. */
const TARGETS = [
  {
    pkg: 'functions',
    apiDoc: 'docs/api/functions.md',
    refDoc: 'docs/reference/functions.md',
    html: 'docs/reference/functions.html',
  },
  { pkg: 'compat', apiDoc: 'docs/api/compat.md' },
  { pkg: 'core', apiDoc: 'docs/api/core.md' },
  { pkg: 'matrix', apiDoc: 'docs/api/matrix.md' },
  { pkg: 'parallel', apiDoc: 'docs/api/parallel.md' },
  { pkg: 'expression', apiDoc: 'docs/api/expression.md' },
  { pkg: 'workbook', apiDoc: 'docs/api/workbook.md' },
  { pkg: 'plot', apiDoc: 'docs/api/plot.md' },
];

const norm = (s) => s.replace(/\r\n/g, '\n');
const fmt = (arr) => arr.slice().sort((a, b) => a.localeCompare(b));
/** One backtick-name per line so parallel PRs that add different exports land
 *  in separate hunks. A comma-joined line made `docs/api/compat.md` conflict.
 *  `docs:functions:check` still requires a byte-equal regeneration. */
const code = (arr) =>
  fmt(arr)
    .map((n) => `\`${n}\``)
    .join('\n');
/** Follow local star exports. Explicit root selections take precedence over stars. */
function functionLayers() {
  const layers = new Map();
  function collect(file, layer) {
    const source = stripComments(readFileSync(file, 'utf8'));
    for (const match of source.matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)\.js['"]/g)) {
      collect(resolve(dirname(file), match[1] + '.ts'), layer ?? match[1].split('/')[1]);
    }
    if (layer) {
      for (const name of runtimeExportNames(source)) layers.set(name, layer);
    } else {
      for (const [statement, owner] of source.matchAll(
        /export\s*\{[^}]+\}\s*from\s*['"]\.\/([^/]+)\//g
      )) {
        for (const name of runtimeExportNames(statement)) layers.set(name, owner);
      }
    }
  }
  collect(join(packageDirForTarget('functions'), 'src/index.ts'));
  return layers;
}

const PASCAL = /^[A-Z][A-Za-z0-9]*$/;

/**
 * Domain map for functions NOT captured by a `##` section of the reference doc — the
 * gap-closure functions and newer factory extras — and the explicit home of every export
 * that the curated text names in more than one `##` section. The prose scan in
 * `deriveDomains` gives such a name to the first section that mentions it, which depends
 * on section order and on prose that quotes the name in passing, so each of them is
 * listed here under the section whose table documents it. Keys must match the doc's `##`
 * headings exactly so they merge into the same domain groups. A new export missing
 * from both the doc and this map surfaces under "Other exports" and fails
 * `docs:functions:check`, so it can't silently land uncategorized.
 */
const DOMAIN_SUPPLEMENT = {
  Arithmetic: [
    'abs',
    'ceil',
    'clamp',
    'exp',
    'expm1',
    'floor',
    'log',
    'log10',
    'log1p',
    'log2',
    'matvec',
    'multiply',
    'norm',
    'pow',
    'quotient',
    'sigmoid',
    'sqrt',
  ],
  'Special Functions': [
    'airy',
    'airyAiPrime',
    'airyBiPrime',
    'airye',
    'assocLegendreP',
    'bernstein',
    'bernsteinMatrix',
    'besselIe',
    'besselJe',
    'besselKe',
    'besselYe',
    'beta',
    'betainc',
    'betaincc',
    'carlsonRC',
    'carlsonRD',
    'carlsonRF',
    'carlsonRJ',
    'chebyshevU',
    'ellipticEIncomplete',
    'ellipticF',
    'ellipticPi',
    'entr',
    'erfc',
    'erfcScalar',
    'erfcx',
    'gamma',
    'gammaUpper',
    'gammainc',
    'gammaincp',
    'igamma',
    'kelvin',
    'kelvinBeip',
    'kelvinBerp',
    'kelvinKei',
    'kelvinKeip',
    'kelvinKer',
    'kelvinKerp',
    'klDiv',
    'legendre',
    'loggamma',
    'mathieuCePrime',
    'mathieuCem',
    'mathieuSePrime',
    'mathieuSem',
    'parabolicCylinderDPrime',
    'pbdv',
    'proRad1',
    'sincUnnormalized',
    'spheroidalRadialPrime',
    'wofz',
  ],
  Statistics: [
    'AbsoluteCorrelation',
    'AlternativeHypothesis',
    'AnomalyDetection',
    'Association',
    'AugmentedSymmetricPolynomial',
    'BarlowProschanImportance',
    'BesagL',
    'BinnedVariogramList',
    'BiweightLocation',
    'BiweightMidvariance',
    'BlomqvistBeta',
    'CentralFeature',
    'ClusterDissimilarityFunction',
    'ClusteringMeasurements',
    'ComponentMeasurements',
    'ConfidenceLevel',
    'ConfidenceTransform',
    'ContraharmonicMean',
    'Counts',
    'CriterionFunction',
    'CriticalityFailureImportance',
    'CriticalitySuccessImportance',
    'Cumulant',
    'Dendrogram',
    'DesignMatrix',
    'DispersionEstimatorFunction',
    'DistanceFunction',
    'EditDistance',
    'EmptySpaceF',
    'EventSeries',
    'FactorialMoment',
    'FindFormula',
    'FitDegree',
    'FussellVeselyImportance',
    'GoodmanKruskalGamma',
    'HamiltonianSampler',
    'HistogramPointDensity',
    'HoeffdingD',
    'ImprovementImportance',
    'InterquartileRange',
    'LinearOffsetFunction',
    'LinkFunction',
    'Listable',
    'MeanPointDensity',
    'MeanShift',
    'MinMax',
    'MomentEvaluate',
    'NearestNeighborG',
    'NominalVariables',
    'PairCorrelationG',
    'PerformanceGoal',
    'PillaiTrace',
    'PowerSymmetricPolynomial',
    'QnDispersion',
    'QuartileDeviation',
    'QuartileSkewness',
    'Quartiles',
    'RiskAchievementImportance',
    'RiskReductionImportance',
    'RootMeanSquare',
    'SequenceCount',
    'SignificanceLevel',
    'SmoothPointDensity',
    'SnDispersion',
    'SpatialEstimate',
    'SpatialEstimatorFunction',
    'SpatialJ',
    'SpatialMedian',
    'SpatialNoiseLevel',
    'SpatialTrendFunction',
    'StrataVariables',
    'StructuralImportance',
    'TimeSeries',
    'TimeSeriesForecast',
    'accumarray',
    'acf',
    'allbetween',
    'ansaribradley',
    'anymissing',
    'barttest',
    'bayes_mvs',
    'binned_statistic',
    'binned_statistic_2d',
    'binned_statistic_dd',
    'bootstrapCI',
    'bootstrp',
    'bounds',
    'boxcox',
    'boxcox_llf',
    'boxcox_normmax',
    'boxcox_normplot',
    'boxplot',
    'boxplotgraph',
    'canoncorr',
    'canonvars',
    'chi2gof',
    'cholcov',
    'cluster',
    'contingencyAssociation',
    'contingencyMargins',
    'contingtbl',
    'corrcoef',
    'corrcov',
    'cov',
    'crosstab',
    'cumfreq',
    'cummax',
    'cummin',
    'cumprod',
    'cumtrapz',
    'datasample',
    'describe',
    'detrend',
    'differential_entropy',
    'directional_stats',
    'discretize',
    'dummyvar',
    'dwtest',
    'estimated_cdf',
    'ewma',
    'expectedFreq',
    'expectile',
    'fillmissing',
    'fillmissing2',
    'filloutliers',
    'findgroups',
    'fit',
    'gmdistribution',
    'gmean',
    'groupcounts',
    'groupfilter',
    'groupmeans',
    'groupsummary',
    'grouptransform',
    'grpstats',
    'haltonset',
    'hamming',
    'hist',
    'histcounts',
    'histcounts2',
    'histogram',
    'hmcSampler',
    'hmean',
    'inconsistent',
    'iqr',
    'isbetween',
    'ischange',
    'islocalmax',
    'islocalmax2',
    'islocalmin',
    'islocalmin2',
    'ismissing',
    'isoutlier',
    'jbtest',
    'kde',
    'kendallTau',
    'kendalltau',
    'kendltau',
    'kendltau2',
    'kendtau',
    'kendtau2',
    'kmeans',
    'ksmooth',
    'kstat',
    'kstatvar',
    'kurtosis',
    'linearRegression',
    'linregress',
    'lmoment',
    'logsumexp',
    'mahalanobis',
    'mape',
    'margmean',
    'max',
    'maxWithIndex',
    'maxk',
    'mean',
    'meanCI',
    'median',
    'median_abs_deviation',
    'min',
    'minWithIndex',
    'mink',
    'mode',
    'moment',
    'movfun',
    'movingAverage',
    'movmad',
    'movmax',
    'movmean',
    'movmedian',
    'movmin',
    'movprod',
    'movstd',
    'movsum',
    'movvar',
    'nearcorr',
    'normalize',
    'obrientransform',
    'oddsRatio',
    'parallelStatPercentile',
    'pareto',
    'partialcorr',
    'partialcorri',
    'pearsonr',
    'percentileofscore',
    'ppcc_max',
    'ppcc_plot',
    'prctile',
    'predict',
    'probplot',
    'proportionCI',
    'ptp',
    'qqplot',
    'quantile',
    'rankdata',
    'relativeRisk',
    'relfreq',
    'rescale',
    'rmmissing',
    'rmoutliers',
    'rms',
    'rmse',
    'robustcov',
    'rvAbs',
    'scoreatpercentile',
    'sem',
    'sigmaclip',
    'skewness',
    'smoothdata',
    'smoothdata2',
    'sobol_indices',
    'softmax',
    'spearmanr',
    'spectralClustering',
    'splitapply',
    'standardizeMissing',
    'statsAbs',
    'std',
    'sum',
    'summary',
    'supsmooth',
    'symmetricJacobiEigen',
    'tabulate',
    'trenddecomp',
    'trimmean',
    'trimmedMean',
    'ttest',
    'ttest2',
    'variance',
    'varianceComponent',
    'variation',
    'wolframQuantile',
    'xcov',
    'zscore',
  ],
  'Probability Distributions': [
    'bdtr',
    'bernoulliDist',
    'betaBinomialDist',
    'betaCDF',
    'betaPDF',
    'betaQuantile',
    'betaincinv',
    'betarnd',
    'binornd',
    'birnbaumSaundersDist',
    'burrDist',
    'cauchyCDF',
    'cauchyDist',
    'cauchyPDF',
    'cauchyQuantile',
    'chdtri',
    'chi2inv',
    'chi2rnd',
    'chiSquaredCDF',
    'chiSquaredQuantile',
    'dirichletDist',
    'discreteUniformDist',
    'distributionByName',
    'distributionNames',
    'empiricalDist',
    'erlangDist',
    'evrnd',
    'exprnd',
    'extremeValueDist',
    'fCDF',
    'fQuantile',
    'failureDist',
    'fitMultivariateNormal',
    'fitdist',
    'frnd',
    'gammaCDF',
    'gammaPDF',
    'gammaQuantile',
    'gammainccinv',
    'gammaincinv',
    'gamrnd',
    'gdtr',
    'gdtrix',
    'generalizedParetoDist',
    'geocdf',
    'geoinv',
    'geometricDist',
    'geornd',
    'geostat',
    'gevDist',
    'gevQuantile',
    'gevinv',
    'gevrnd',
    'gevstat',
    'gompertzMakehamDist',
    'gpcdf',
    'gpinv',
    'gppdf',
    'gprnd',
    'gpstat',
    'graphPropertyDist',
    'gumbelDist',
    'halfNormalDist',
    'hygernd',
    'hypergeometricDist',
    'hypoexponentialDist',
    'icdf',
    'invGaussDist',
    'inverseGammaDist',
    'iwishrnd',
    'johnsrnd',
    'kernelDist',
    'kernelMixtureDist',
    'laplaceCDF',
    'laplacePDF',
    'laplaceQuantile',
    'logisticCDF',
    'logisticPDF',
    'logisticQuantile',
    'make_distribution',
    'multivariateNormal',
    'mvsdist',
    'nbdtr',
    'negativeBinomialDist',
    'noncentralChi2PDF',
    'normalQuantile',
    'normrnd',
    'order_statistic',
    'paretoDist',
    'pdtr',
    'randomFromDist',
    'rayleighDist',
    'rng',
    'rvExp',
    'rvLog',
    'scale',
    'seedProbabilityRng',
    'statsExp',
    'statsLog',
    'studentTCDF',
    'studentTPDF',
    'studentTQuantile',
    'studentizedRangeCDF',
    'studentizedRangeQuantile',
    'triangularDist',
    'unifrnd',
  ],
  'Hypothesis Tests': [
    'RepeatedMeasuresModel',
    'alexandergovern',
    'andersonDarlingTest',
    'andersonKsamp',
    'anova2',
    'anovan',
    'ansari',
    'baringhausHenzeTest',
    'barnardExact',
    'bartlettTest',
    'binomialTest',
    'blomqvistBetaTest',
    'boschlooExact',
    'brownForsytheTest',
    'brunnermunzel',
    'bwsTest',
    'chatterjeexi',
    'coeftest',
    'combinePvalues',
    'conoverTest',
    'cramerVonMises',
    'cramerVonMises2Samp',
    'dagostinoTest',
    'dunnett',
    'eppsSingleton2Samp',
    'fTest',
    'fisherExact',
    'fitrm',
    'fligner',
    'friedmanTest',
    'goodmanKruskalGammaTest',
    'goodnessOfFit',
    'hoeffdingDTest',
    'hotellingT2',
    'jarqueBera',
    'kolmogorovSmirnov2Test',
    'kruskalWallis',
    'kuiperTest',
    'kurtosistest',
    'leveneTest',
    'logRankTest',
    'logrank',
    'manova',
    'manova1',
    'mardiaCombinedTest',
    'mardiaKurtosisTest',
    'mardiaSkewnessTest',
    'mauchly',
    'monteCarloTest',
    'moodScaleTest',
    'multipleComparison',
    'multiscaleGraphcorr',
    'pageTrendTest',
    'pairedZTest',
    'pearsonCorrelationTest',
    'permutationTest',
    'pillaiTraceTest',
    'pointbiserialr',
    'poissonMeansTest',
    'proportionZTest',
    'quantileTest',
    'ranksums',
    'ranova',
    'siegelTukeyTest',
    'signedRankTest',
    'skewtest',
    'somersd',
    'spearmanRankTest',
    'spearmanrho',
    'sphericityEpsilon',
    'statisticalPower',
    'studentTTestPaired',
    'ttestIndFromStats',
    'tukeyHSD',
    'varianceEquivalenceTest',
    'verifyTestAssumptions',
    'watsonUSquareTest',
    'weightedtau',
    'wilcoxon',
    'wilksWTest',
  ],
  'Signal Processing': [
    'BiquadraticFilterModel',
    'Cepstrogram',
    'CornerFilter',
    'DifferentiatorFilter',
    'DiscreteChirpZTransform',
    'DiscreteHadamardTransform',
    'DiscreteWaveletPacketTransform',
    'EntropyFilter',
    'EquirippleFilterKernel',
    'FourierDCTMatrix',
    'FourierDSTMatrix',
    'FrequencySamplingFilterKernel',
    'HilbertFilter',
    'InverseWaveletPacketTransform',
    'KaiserBesselWindow',
    'KuwaharaFilter',
    'MaxFilter',
    'MinFilter',
    'RidgeFilter',
    'WaveletFilterCoefficients',
    'bandStopObj',
    'bartlettPSD',
    'bilinearZpk',
    'butter',
    'cascade',
    'cheby',
    'checkCOLA',
    'checkNOLA',
    'chirpZTransform',
    'correlate2d',
    'correlationLags',
    'ctf',
    'ctf2zp',
    'ctffilt',
    'filtfilt',
    'findfreqs',
    'firwin',
    'firwin2d',
    'freqsZpk',
    'freqzZpk',
    'gammatone',
    'goertzel',
    'hilbert2',
    'iircomb',
    'iirhigh',
    'iirlow',
    'iirpass',
    'iirstop',
    'invres',
    'invresz',
    'kaiserAtten',
    'kaiserBeta',
    'lfilter',
    'lfilterZi',
    'lfiltic',
    'lp2bpZpk',
    'lp2bsZpk',
    'lp2hpZpk',
    'lp2lpZpk',
    'maxLenSeq',
    'minimumPhase',
    'multiTaperPSD',
    'normalizeTransferFunction',
    'orderFilter',
    'parallelFFT',
    'parallelIFFT',
    'sepfir2d',
    'sos2ctf',
    'sos2zpk',
    'sosfiltZi',
    'sosfreqz',
    'uniqueRoots',
    'welchPSD',
    'whittakerHenderson',
    'zerophase',
    'zp2ctf',
    'zp2ss',
  ],
  'Linear Algebra': [
    'adjoint',
    'chol',
    'circulant',
    'colspace',
    'companion',
    'cosm',
    'det',
    'eig',
    'generalizedEig',
    'jordan',
    'laplacianMatrix',
    'ldivide',
    'logdet',
    'logm',
    'lowRankApprox',
    'lu',
    'matrixExpm',
    'matrixLogm',
    'matrixPower',
    'matrixSqrtm',
    'mldivide',
    'mpower',
    'mrdivide',
    'mtimes',
    'norm2',
    'normFro',
    'qz',
    'rationalNullspace',
    'singularValues',
    'sinm',
    'toeplitz',
    'tril',
    'triu',
    'vander',
  ],
  Geometry: [
    'CoordinateBoundingBox',
    'CoordinateBounds',
    'convexHull3D',
    'haversine',
    'quaternionConjugate',
    'quaternionFromAxisAngle',
    'quaternionFromEuler',
    'quaternionFromRotationMatrix',
    'quaternionMultiply',
    'quaternionNormalize',
    'quaternionRotate',
    'quaternionToAxisAngle',
    'quaternionToRotationMatrix',
    'slerp',
  ],
  'Graph Theory': [
    'FindKClique',
    'addGraphVertex',
    'betweennessCentrality',
    'edgeChromaticNumber',
    'edgeContract',
    'edgeCycleMatrix',
    'edgeDelete',
    'edgeIndex',
    'edgeLabels',
    'edgeList',
    'edgeRules',
    'edgeShapeFunction',
    'edgeStyle',
    'edgeTaggedGraph',
    'edgeTags',
    'edgeWeight',
    'eigenvectorCentrality',
    'expressionGraph',
    'findEdgeCover',
    'findEdgeCut',
    'findEdgeIndependentPaths',
    'findFundamentalCycles',
    'findGraphPartition',
    'findHamiltonianPath',
    'findIndependentEdgeSet',
    'findIsomorphicSubgraph',
    'findKClan',
    'findKClub',
    'findKPlex',
    'findMaximumCut',
    'findMinimumCostFlow',
    'findPath',
    'findPostmanTour',
    'findSubgraphIsomorphism',
    'findVertexCut',
    'findVertexIndependentPaths',
    'flowPolynomial',
    'graphAutomorphismGroup',
    'graphCenter',
    'graphComplement',
    'graphDensity',
    'graphDifference',
    'graphDisjointUnion',
    'graphHighlight',
    'graphHighlightStyle',
    'graphHub',
    'graphIntersection',
    'graphJoin',
    'graphLayout',
    'graphLinkEfficiency',
    'graphPeriphery',
    'graphPower',
    'graphProduct',
    'graphRadius',
    'graphReciprocity',
    'graphSum',
    'gridGraph',
    'hararyGraph',
    'hasEdge',
    'hasVertex',
    'hitsCentrality',
    'hypercubeGraph',
    'incidenceGraph',
    'incidenceList',
    'indexEdgeTaggedGraph',
    'indexGraph',
    'isEdgeCover',
    'isEdgeTaggedGraph',
    'isEdgeTransitiveGraph',
    'isEdgeWeightedGraph',
    'isEmptyGraph',
    'isEulerianGraph',
    'isGraph',
    'isIndependentEdgeSet',
    'isIndependentVertexSet',
    'isIsomorphicSubgraph',
    'isKEdgeConnectedGraph',
    'isKVertexConnectedGraph',
    'isLoopFreeGraph',
    'isMixedGraph',
    'isPathGraph',
    'isSimpleGraph',
    'isTreeGraph',
    'isUndirectedGraph',
    'isVertexCover',
    'isVertexTransitiveGraph',
    'isVertexWeightedGraph',
    'isWeaklyConnectedGraph',
    'isWeightedGraph',
    'kCoreComponents',
    'kEdgeConnectedComponents',
    'kVertexConnectedComponents',
    'kirchhoffGraph',
    'knightTourGraph',
    'lambdaComponents',
    'lineGraph',
    'linkRankCentrality',
    'localClusteringCoefficient',
    'luccioSamiComponents',
    'maximumBipartiteMatching',
    'meanClusteringCoefficient',
    'meanDegreeConnectivity',
    'meanGraphDistance',
    'meanNeighborDegree',
    'meshConnectivityGraph',
    'minWeightFullBipartiteMatching',
    'moleculeGraph',
    'morphologicalGraph',
    'nearest',
    'nearestNeighborGraph',
    'neighborhoodGraph',
    'nestGraph',
    'pageRank',
    'pathGraph',
    'petersenGraph',
    'planarFaceList',
    'planarGraph',
    'radialityCentrality',
    'relationGraph',
    'reverseCuthillMckee',
    'reverseGraph',
    'setEdgeLabels',
    'setEdgeShapeFunction',
    'setEdgeStyle',
    'setEdgeWeight',
    'setGraphHighlight',
    'setGraphHighlightStyle',
    'setVertexCapacity',
    'setVertexCoordinates',
    'setVertexLabels',
    'setVertexShape',
    'setVertexShapeFunction',
    'setVertexSize',
    'setVertexStyle',
    'setVertexWeight',
    'shortestPathFunction',
    'simpleGraph',
    'starGraph',
    'statusCentrality',
    'structuralRank',
    'taggedNestGraph',
    'torusGraph',
    'transitiveClosureGraph',
    'transitiveReductionGraph',
    'treeGraph',
    'turanGraph',
    'tuttePolynomial',
    'undirectedEdge',
    'undirectedGraph',
    'vertexAdd',
    'vertexCapacity',
    'vertexChromaticNumber',
    'vertexComponent',
    'vertexConnectivity',
    'vertexContract',
    'vertexCoordinates',
    'vertexCorrelationSimilarity',
    'vertexCosineSimilarity',
    'vertexCount',
    'vertexDelete',
    'vertexDiceSimilarity',
    'vertexEccentricity',
    'vertexInComponent',
    'vertexInComponentGraph',
    'vertexInDegree',
    'vertexIndex',
    'vertexJaccardSimilarity',
    'vertexLabels',
    'vertexList',
    'vertexNormals',
    'vertexOutComponent',
    'vertexOutComponentGraph',
    'vertexOutDegree',
    'vertexReplace',
    'vertexShape',
    'vertexShapeFunction',
    'vertexSize',
    'vertexStyle',
    'vertexWeight',
    'weaklyConnectedGraphComponents',
    'weightedAdjacencyGraph',
    'weightedAdjacencyMatrix',
    'wheelGraph',
    'yen',
  ],
  'Computer Algebra System (CAS)': [
    'Algebraics',
    'AssumptionBounds',
    'AsymptoticDSolveValue',
    'AsymptoticRSolveValue',
    'BigO',
    'BilateralZTransform',
    'BuchbergerOptions',
    'Casoratian',
    'Coefficient',
    'CoefficientArrays',
    'CoefficientList',
    'CoefficientTensor',
    'Collect',
    'ComposeSeries',
    'ContinuedFractionK',
    'Convergents',
    'CylindricalDecomposition',
    'D',
    'DSolve',
    'Decompose',
    'DirichletConvolve',
    'DirichletTransform',
    'DiscreteConvolve',
    'DiscreteDelta',
    'DiscreteLimit',
    'DiscreteMaxLimit',
    'DiscreteMinLimit',
    'DiscreteRatio',
    'DiscreteShift',
    'Discriminant',
    'DomainName',
    'DomainValue',
    'Eliminate',
    'Exists',
    'Exponent',
    'ExtractedSymbolicPoly',
    'Factor',
    'FactorList',
    'FactorListEntry',
    'FactorOptions',
    'FactorSquareFree',
    'FindInstance',
    'FindRepeat',
    'FindSequenceFunction',
    'FindTransientRepeat',
    'ForAll',
    'FunctionMonotonicity',
    'FunctionPeriod',
    'GaussianIntegers',
    'GroebnerBasis',
    'InstanceDomain',
    'Integers',
    'InverseBilateralZTransform',
    'InverseFourierSequenceTransform',
    'InverseSeries',
    'IsAlwaysOptions',
    'Limit',
    'ListZTransform',
    'LogicalExpand',
    'MonomialOrder',
    'NRoots',
    'NSolve',
    'NSolveValues',
    'NestedCoefficientList',
    'NorlundB',
    'PolynomialGCD',
    'PolynomialGCDOptions',
    'QuantifierDomain',
    'RFixedPoints',
    'RStabilityConditions',
    'RecurrenceTable',
    'Reduce',
    'Resultant',
    'RootReduce',
    'Roots',
    'Series',
    'SeriesCoefficient',
    'SeriesData',
    'SeriesNormal',
    'Solve',
    'SolveValue',
    'SolveValues',
    'SymEntryInput',
    'SymExpr',
    'SymFlag',
    'SymFunction',
    'SymInput',
    'SymMatrixInput',
    'SymbolicDomain',
    'SymbolicEigResult',
    'SymbolicJordanResult',
    'SymbolicLuResult',
    'SymbolicMatrix',
    'SymbolicSolveOptions',
    'ToRadicals',
    'UnilateralDiscreteConvolve',
    'UnitStep',
    'argnames',
    'casDerivative',
    'casExpand',
    'casFactor',
    'casSimplify',
    'coeffs',
    'discontPoints',
    'equationsToMatrix',
    'extractSymbolicPolynomial',
    'findDecoupledBlocks',
    'findSymType',
    'finverse',
    'floatDigits',
    'fold',
    'formula',
    'functionAnalysis',
    'getAssumptionBounds',
    'globalExtrema',
    'globalMaxima',
    'globalMinima',
    'has',
    'hasAssumption',
    'hasSymType',
    'inDomain',
    'isAlways',
    'isContinuous',
    'isSymType',
    'isolate',
    'jacobian',
    'localExtrema',
    'localMaxima',
    'localMinima',
    'mapSymType',
    'pdeCoefficients',
    'pdeCoefficientsToDouble',
    'poles',
    'solveRecurrence',
    'sym',
    'symCat',
    'symChol',
    'symColspace',
    'symCond',
    'symCtranspose',
    'symDet',
    'symDiag',
    'symEig',
    'symExpm',
    'symFunm',
    'symIn',
    'symInv',
    'symJordan',
    'symLinsolve',
    'symLogm',
    'symLu',
    'symMatrix',
    'symMax',
    'symMin',
    'symRank',
    'symbolicIntegral',
    'symbolicProd',
    'symbolicSum',
    'syms',
    'vpa',
  ],
  'Numerical Methods': [
    'GL4ConvergenceError',
    'NDSolve',
    'ParametricNDSolve',
    'VectorAround',
    'addGeometryVertex',
    'derivativeAt',
    'gaussLegendre4',
    'getSolveBlockTolerances',
    'gradient',
    'gradientAt',
    'gradientDescent',
    'hessian',
    'isVectorAround',
    'levenbergMarquardt',
    'linsolve',
    'nelderMead',
    'propagateUncertainty',
    'setSolveBlockTolerances',
    'solveBlock',
    'valueAndDerivativeAt',
  ],
  'Interpolation & Curve Fitting': ['Interpolation', 'chebyshevFit', 'legendreFit', 'newtonInterp'],
  'Numerical Integration': ['simpsonF64', 'trapzF64'],
  'Relational & Comparison': [
    'all',
    'any',
    'compareUnits',
    'eq',
    'ge',
    'gt',
    'isequaln',
    'isfinite',
    'isinf',
    'isnan',
    'le',
    'logical',
    'lt',
    'ne',
  ],
  'Matrix Construction & Manipulation': [
    'HadamardMatrix',
    'apply',
    'arrayCat',
    'arrayHorzcat',
    'cat',
    'colon',
    'density',
    'diag',
    'full',
    'horzcat',
    'index',
    'listFold',
    'order',
  ],
  'Type Conversion': ['bigint', 'number', 'parseNumberWithConfig', 'string'],
  'Type Checking & Utilities': [
    'CountDistinct',
    'CountDistinctBy',
    'GrowCutComponents',
    'LongestCommonSubsequence',
    'MaximalBy',
    'MinimalBy',
    'OrderingBy',
    'RegularExpression',
    'SemanticImport',
    'SequenceCases',
    'SequencePosition',
    'ServiceExecute',
    'SmithWatermanSimilarity',
    'SortBy',
    'TakeLargest',
    'accuracy',
    'arrayLength',
    'config',
    'fuseUnaryChain',
    'help',
    'matlabLength',
    'numeric',
    'validateClosureSource',
  ],
  'Expression Evaluation': [
    'DEFAULT_MUTATION_WEIGHTS',
    'DimensionInference',
    'DistanceScalarLossName',
    'ElementwiseScalarLossFn',
    'FrontJson',
    'FrontJsonNumber',
    'FrontJsonRow',
    'FrontLatexTableOptions',
    'MUTATE_CONSTANT_NEGATE_PROBABILITY',
    'MarginScalarLossName',
    'MutationWeightKey',
    'NamedScalarLoss',
    'NamedScalarLossName',
    'NumericEquivalenceError',
    'ParameterDimensionResult',
    'ParameterizedScalarLoss',
    'ParetoFrontError',
    'RationalDimension',
    'ScalarLossDescriptor',
    'ScalarLossFunction',
    'ScalarLossFunctionExpression',
    'ScalarLossOption',
    'ScalarLossReduction',
    'ScalarMutationContext',
    'ScalarMutationOperator',
    'ScalarObjectiveDataset',
    'ScalarObjectiveExpression',
    'ScalarPopulationParallelOptions',
    'ScalarSearchOptions',
    'ScalarSearchProblem',
    'ScalarSearchResult',
    'ScalarSearchStopReason',
    'SearchProgress',
    'addNode',
    'compileScalar',
    'compileScalarGradient',
    'crossoverSubtrees',
    'deleteNode',
    'dwdMarginLoss',
    'epsilonInsLoss',
    'expLoss',
    'fitScalarParameters',
    'frontToJson',
    'frontToLatexTable',
    'hingeLoss',
    'huberLoss',
    'identityMutation',
    'inferScalarDimension',
    'insertNode',
    'l1DistLoss',
    'l1EpsilonInsLoss',
    'l1HingeLoss',
    'l2DistLoss',
    'l2EpsilonInsLoss',
    'l2HingeLoss',
    'l2MarginLoss',
    'logCoshLoss',
    'logitDistLoss',
    'logitMarginLoss',
    'lpDistLoss',
    'modifiedHuberLoss',
    'mutateConstant',
    'mutateFeature',
    'mutateOperator',
    'nodeToScalar',
    'numericallyEquivalent',
    'paretoFront',
    'parse',
    'perceptronLoss',
    'periodicLoss',
    'physicsScope',
    'quantileLoss',
    'randomizeTree',
    'rotateTree',
    'scalarToNode',
    'scalarToTex',
    'scoreFront',
    'searchScalars',
    'selectFrontModel',
    'sigmoidLoss',
    'simplifyConstants',
    'simplifyScalar',
    'smoothedL1HingeLoss',
    'solveParameterDimensions',
    'swapOperands',
    'weightedMutation',
    'zeroOneLoss',
  ],
  'Parallel Execution Model': [
    'enableGpu',
    'getComputePool',
    'initializePool',
    'initializeSignal',
    'initializeStatistics',
    'loadWasm',
    'shouldParallelize',
    'terminatePool',
    'terminateSignal',
    'terminateStatistics',
  ],
  Trigonometry: [
    'atan',
    'atan2',
    'atanh',
    'cos',
    'cosh',
    'cot',
    'csc',
    'sec',
    'sin',
    'sinh',
    'tan',
    'tanh',
  ],
  'Combinatorics & Number Theory': [
    'AlternatingFactorial',
    'AlternatingHarmonicNumber',
    'Fibonorial',
    'FrobeniusSolve',
    'HyperHarmonicNumber',
    'KnapsackSolve',
    'MultipleHarmonicNumber',
    'bernoulliNumbers',
    'gcd',
  ],
  Algebra: [
    'Chebyshev',
    'Hermite',
    'HermiteE',
    'Laguerre',
    'Legendre',
    'Polynomial',
    'PolynomialSeries',
    'cheb2poly',
    'chebadd',
    'chebcompanion',
    'chebder',
    'chebdiv',
    'chebfit',
    'chebfromroots',
    'chebgrid2d',
    'chebgrid3d',
    'chebint',
    'chebinterpolate',
    'chebline',
    'chebmul',
    'chebmulx',
    'chebpow',
    'chebpts1',
    'chebpts2',
    'chebroots',
    'chebsub',
    'chebtrim',
    'chebval',
    'chebval2d',
    'chebval3d',
    'chebvalnd',
    'chebvander',
    'chebvander2d',
    'chebvander3d',
    'chebweight',
    'expand',
    'factor',
    'getdomain',
    'herm2poly',
    'hermadd',
    'hermcompanion',
    'hermder',
    'hermdiv',
    'herme2poly',
    'hermeadd',
    'hermecompanion',
    'hermeder',
    'hermediv',
    'hermefit',
    'hermefromroots',
    'hermegauss',
    'hermegrid2d',
    'hermegrid3d',
    'hermeint',
    'hermeline',
    'hermemul',
    'hermemulx',
    'hermepow',
    'hermeroots',
    'hermesub',
    'hermetrim',
    'hermeval',
    'hermeval2d',
    'hermeval3d',
    'hermevalnd',
    'hermevander',
    'hermevander2d',
    'hermevander3d',
    'hermeweight',
    'hermfit',
    'hermfromroots',
    'hermgrid2d',
    'hermgrid3d',
    'hermint',
    'hermline',
    'hermmul',
    'hermmulx',
    'hermpow',
    'hermroots',
    'hermsub',
    'hermtrim',
    'hermval',
    'hermval2d',
    'hermval3d',
    'hermvalnd',
    'hermvander',
    'hermvander2d',
    'hermvander3d',
    'hermweight',
    'lag2poly',
    'lagadd',
    'lagcompanion',
    'lagder',
    'lagdiv',
    'lagfit',
    'lagfromroots',
    'laggrid2d',
    'laggrid3d',
    'lagint',
    'lagline',
    'lagmul',
    'lagmulx',
    'lagpow',
    'lagroots',
    'lagsub',
    'lagtrim',
    'lagval',
    'lagval2d',
    'lagval3d',
    'lagvalnd',
    'lagvander',
    'lagvander2d',
    'lagvander3d',
    'lagweight',
    'leg2poly',
    'legadd',
    'legcompanion',
    'legder',
    'legdiv',
    'legfit',
    'legfromroots',
    'leggrid2d',
    'leggrid3d',
    'legint',
    'legline',
    'legmul',
    'legmulx',
    'legpow',
    'legroots',
    'legsub',
    'legtrim',
    'legval',
    'legval2d',
    'legval3d',
    'legvalnd',
    'legvander',
    'legvander2d',
    'legvander3d',
    'legweight',
    'mapdomain',
    'mapparms',
    'poly1d',
    'poly2cheb',
    'poly2herm',
    'poly2herme',
    'poly2lag',
    'poly2leg',
    'reduce',
    'simplify',
    'variables',
  ],
  'Complex Number Utilities': ['angle', 'conj', 're'],
  'Finance & Actuarial': ['rate'],
  'Control Systems': ['controlFreqs', 'freqs', 'parallel', 'step'],
  'Image Processing': [
    'SHAPE_FEATURE_COLUMNS',
    'applylut',
    'arrayComponents',
    'barcodeRecognize',
    'binaryClosing',
    'binaryDilation',
    'binaryErosion',
    'binaryFillHoles',
    'binaryHitOrMiss',
    'binaryOpening',
    'binaryPropagation',
    'blackTophat',
    'blend',
    'blur',
    'borderDimensions',
    'bottomHatTransform',
    'brightnessEqualize',
    'bwhitmiss',
    'bwlookup',
    'bwmorph',
    'bwmorph3',
    'bwpack',
    'bwperim',
    'bwpropfilt3',
    'bwskel',
    'bwulterode',
    'bwunpack',
    'bwvolumefilt',
    'canny',
    'centsmooth',
    'chanVeseBinarize',
    'closing',
    'cnvxhull',
    'colgrad',
    'colorRules',
    'commonestFilter',
    'compgrad',
    'concomp',
    'conndef',
    'convolve1d',
    'correlate1d',
    'curvatureFlowFilter',
    'darker',
    'dct2',
    'dctmtx',
    'dilation',
    'distanceTransformBf',
    'distanceTransformCdt',
    'distanceTransformEdt',
    'distform',
    'equalize',
    'erosion',
    'extractColorPlane',
    'fan2para',
    'fanbeam',
    'fillingTransform',
    'findObjects',
    'findThreshold',
    'fourierDCTFilter',
    'fourierEllipsoid',
    'fourierGaussian',
    'fourierShift',
    'fourierUniform',
    'freichen',
    'funcdeconv',
    'funconv',
    'funmap',
    'gaborFilter',
    'gaussianGradientMagnitude',
    'gaussianLaplace',
    'generateBinaryStructure',
    'genericFilter',
    'genericFilter1d',
    'genericGradientMagnitude',
    'genericLaplace',
    'geometricTransform',
    'getnoise',
    'gradientOrientationFilter',
    'grayClose',
    'grayDilate',
    'grayErode',
    'grayOpen',
    'grayToRgb',
    'greyClosing',
    'greyDilation',
    'greyErosion',
    'greyOpening',
    'harmonicMeanFilter',
    'hist2d',
    'histogramTransform',
    'hitMissTransform',
    'hlsToRgb',
    'horzflip',
    'hough',
    'houghlines',
    'houghpeaks',
    'hsvToRgb',
    'idct2',
    'ifanbeam',
    'image',
    'imageAdd',
    'imageAlign',
    'imageApply',
    'imageApplyIndexed',
    'imageAssemble',
    'imageBinarize',
    'imageClip',
    'imageClose',
    'imageCompose',
    'imageCorners',
    'imageCorrespondingPoints',
    'imageCrop',
    'imageDeconvolve',
    'imageDilate',
    'imageDisplacements',
    'imageDistance',
    'imageEffect',
    'imageErode',
    'imageFeatureTrack',
    'imageFilter',
    'imageForestingComponents',
    'imageForwardTransformation',
    'imageKeypoints',
    'imageLines',
    'imageMeasurements',
    'imageMesh',
    'imageMultiply',
    'imageOpen',
    'imagePad',
    'imagePartition',
    'imagePerspectiveTransformation',
    'imageReflect',
    'imageResize',
    'imageScale',
    'imageScan',
    'imageSegmentationComponents',
    'imageSegmentationFilter',
    'imageSkeleton',
    'imageStitch',
    'imageSubtract',
    'imageTake',
    'imageThin',
    'imageThreshold',
    'imageTransformation',
    'imageTranslate',
    'imageTrim',
    'imageType',
    'imageValue',
    'imageValuePositions',
    'imbothat',
    'imclearborder',
    'imclose',
    'imcrop',
    'imcrop3',
    'imdilate',
    'imerode',
    'imextendedmax',
    'imextendedmin',
    'imfill',
    'imhist',
    'imhist2',
    'imhmax',
    'imhmin',
    'imimposemin',
    'imkeepborder',
    'imopen',
    'impyramid',
    'imreconstruct',
    'imregionalmax',
    'imregionalmin',
    'imresize',
    'imresize3',
    'imrotate',
    'imrotate3',
    'imtophat',
    'imtranslate',
    'inpaint',
    'inverseDistanceTransform',
    'invertimage',
    'iradon',
    'iterateStructure',
    'iwave2d',
    'kirsch',
    'labeledComprehension',
    'labeledExtrema',
    'labeledHistogram',
    'labeledMaximum',
    'labeledMaximumPosition',
    'labeledMean',
    'labeledMedian',
    'labeledMinimum',
    'labeledMinimumPosition',
    'labeledStandardDeviation',
    'labeledSum',
    'labeledVariance',
    'laplacianGaussianFilter',
    'levelmap',
    'lighter',
    'localAdaptiveBinarize',
    'makelut',
    'mapCoordinates',
    'mask',
    'matconv',
    'matdeconv',
    'maximumFilter1d',
    'minimumFilter1d',
    'momentInvariant',
    'morphologicalBinarize',
    'morphologicalBranchPoints',
    'morphologicalComponents',
    'morphologicalEulerNumber',
    'morphologicalGradient',
    'morphologicalLaplace',
    'morphologicalPerimeter',
    'morphologicalTransform',
    'ndAffineTransform',
    'ndLabel',
    'ndLaplace',
    'ndRotate',
    'ndShift',
    'ndZoom',
    'nonlocalMeansFilter',
    'offsetstrel',
    'opening',
    'para2fan',
    'percentileFilter',
    'peronaMalikFilter',
    'pixelValue',
    'pixelValuePositions',
    'prewitt',
    'pruning',
    'putregion',
    'quantfilt',
    'radon',
    'randomImage',
    'rangeFilter',
    'rankFilter',
    'regGrow',
    'regionBinarize',
    'removeAlphaChannel',
    'removeBackground',
    'replaceGray',
    'replaceImageValue',
    'replacePixelValue',
    'rgbToGray',
    'rgbToHls',
    'rgbToHsv',
    'rgbToYcbcr',
    'rgbToYiq',
    'roberts',
    'robinson3',
    'robinson5',
    'rowgrad',
    'selectComponents',
    'setAlphaChannel',
    'shapeFeatures',
    'sharpen',
    'skeletonTransform',
    'splineFilter',
    'splineFilter1d',
    'standardDeviationFilter',
    'strel',
    'subcolor',
    'sumLabels',
    'thinning',
    'thumbnail',
    'topHatTransform',
    'uniformFilter1d',
    'valueIndices',
    'vectorizedFilter',
    'vertflip',
    'watershedIft',
    'wave2d',
    'wavescale',
    'whiteTophat',
    'wiener2d',
    'ycbcrToRgb',
    'yiqToRgb',
  ],
};

/**
 * Derive a domain taxonomy from a doc's curated `## <Domain>` sections: assign each
 * export to the first section whose table/intro (before its `### Details`/`### Background`/
 * `### Examples` prose) lists it. Returns the section order (pedagogical) + name→domain
 * map. Merges DOMAIN_SUPPLEMENT on top so the map covers every export.
 *
 * Also returns `ambiguous`: exported names that the curated text names in two or more
 * sections and that DOMAIN_SUPPLEMENT does not place. Their category would come from
 * section order alone, so the generator reports them and fails (see `runMain`).
 */
export function deriveDomains(docText, exportSet, supplement = DOMAIN_SUPPLEMENT) {
  const curated = docText.split('## Complete export index')[0];
  const order = [];
  const map = new Map();
  /** @type {Map<string, string[]>} name -> sections that name it, in document order */
  const claims = new Map();
  let section = null;
  let collecting = false;
  let inCode = false;
  for (const l of curated.split('\n')) {
    if (l.trimStart().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const h2 = l.match(/^## (.+)/);
    if (h2) {
      section = h2[1].trim();
      collecting = true;
      if (!order.includes(section)) order.push(section);
      continue;
    }
    // Stop collecting once we hit a section's prose subsections (names there are
    // cross-references, not the section's own listing). Other `###` (sub-tables) keep going.
    if (/^### (Details|Background|Examples)/.test(l)) collecting = false;
    if (!section || !collecting || l.startsWith('### ')) continue;
    for (const m of l.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)/g)) {
      const nm = m[1];
      if (!exportSet.has(nm)) continue;
      const secs = claims.get(nm);
      if (!secs) claims.set(nm, [section]);
      else if (!secs.includes(section)) secs.push(section);
      if (!map.has(nm)) map.set(nm, section);
    }
  }
  const placed = new Set();
  for (const [cat, names] of Object.entries(supplement)) {
    if (!order.includes(cat)) order.push(cat);
    for (const nm of names) {
      placed.add(nm);
      if (exportSet.has(nm)) map.set(nm, cat); // supplement overrides prose
    }
  }
  const ambiguous = [...claims]
    .filter(([nm, secs]) => secs.length > 1 && !placed.has(nm))
    .map(([nm, secs]) => ({ name: nm, sections: secs, assigned: map.get(nm) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { order, map, ambiguous };
}

/** Build the generated BEGIN..END export-index block for one package's module object.
 *  `domains` (optional) = {order, map} to group callable functions by domain. */
function buildIndexBlock(mod, pkg, domains) {
  const layers = pkg === 'functions' ? functionLayers() : null;
  const functions = (names) => {
    if (!layers) return code(names);
    return fmt(names)
      .map((name) => {
        const layer = layers.get(name);
        if (!layer) throw new Error('No functions barrel for ' + name);
        return `\`${name}\` (${layer})`;
      })
      .join('\n');
  };
  // Category membership from any exported `typed<Category>` namespace objects
  // (functions groups its dispatchers this way; other packages have none).
  const memberCategory = new Map();
  const CATEGORY_NS = Object.keys(mod)
    .filter((k) => /^typed[A-Z]/.test(k) && mod[k] && typeof mod[k] === 'object')
    .sort();
  for (const ns of CATEGORY_NS) {
    const label = ns.replace(/^typed/, '');
    for (const member of Object.keys(mod[ns])) {
      if (!memberCategory.has(member)) memberCategory.set(member, label);
    }
  }

  const classes = [];
  const constants = [];
  const byCategory = new Map(); // label -> string[]
  const uncategorizedFns = [];
  // When a domain taxonomy is supplied (the functions package), group callable
  // functions by mathematical/scientific DOMAIN (Linear Algebra, Statistics, Signal
  // Processing, …) instead of the coarse typed-dispatch namespace — the user-facing
  // organization. Otherwise fall back to the typed<Category> grouping.
  const useDomains = domains && domains.order.length > 0;

  for (const name of Object.keys(mod)) {
    if (/^typed[A-Z]/.test(name) && typeof mod[name] === 'object') continue; // namespace objects
    const val = mod[name];
    if (typeof val === 'function') {
      // Compatibility BigNumber and matrix constructors can inherit their prototype methods.
      const isClass =
        PASCAL.test(name) &&
        val.prototype &&
        (name === 'BigNumber' ||
          val.prototype.isMatrix === true ||
          Object.getOwnPropertyNames(val.prototype).length > 1);
      if (isClass) {
        classes.push(name);
        continue;
      }
      const cat = useDomains ? (domains.map.get(name) ?? OTHER) : memberCategory.get(name);
      if (cat) {
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat).push(name);
      } else uncategorizedFns.push(name);
    } else {
      constants.push(name); // numbers, Units (physical constants), objects
    }
  }

  const total = Object.keys(mod).length;
  let out = `${BEGIN}\n\n`;
  out += `> **Generated** — do not edit by hand. Run \`bun run docs:functions\` after\n`;
  out += `> adding or removing a public export. Complete index of every public name in\n`;
  out += `> \`@danielsimonjr/mathts-${pkg}\` (${total} exports).\n\n`;

  if (byCategory.size) {
    out += `### Functions by category\n\n`;
    // Domain order follows the reference doc's sections (pedagogical); the typed
    // fallback is alphabetical. `OTHER` (should be empty) always sorts last.
    const cats = useDomains
      ? [...domains.order, OTHER].filter((c) => byCategory.has(c))
      : [...byCategory.keys()].sort();
    for (const cat of cats) {
      out += `**${cat}** (${byCategory.get(cat).length}):\n${functions(byCategory.get(cat))}\n\n`;
    }
    if (uncategorizedFns.length) {
      out += `**Factory / uncategorized** (${uncategorizedFns.length}):\n${code(uncategorizedFns)}\n\n`;
    }
  } else if (uncategorizedFns.length) {
    out += `### Functions (${uncategorizedFns.length})\n\n${code(uncategorizedFns)}\n\n`;
  }
  if (constants.length)
    out += `### Constants & values (${constants.length})\n\n${code(constants)}\n\n`;
  if (classes.length) out += `### Classes & types (${classes.length})\n\n${code(classes)}\n\n`;
  if (CATEGORY_NS.length) {
    out += `### Namespace aggregates (${CATEGORY_NS.length})\n\n`;
    out += `Per-category objects bundling the functions above.\n\n${code(CATEGORY_NS)}\n\n`;
  }
  out += `${END}`;
  return { block: out, total };
}

/** Splice the block between BEGIN/END markers, or append it under a heading on first run. */
function spliceIndex(docText, block) {
  const bi = docText.indexOf(BEGIN);
  const ei = docText.indexOf(END);
  return bi === -1 || ei === -1
    ? `${docText.replace(/\s*$/, '')}\n\n## Complete export index\n\n${block}\n`
    : docText.slice(0, bi) + block + docText.slice(ei + END.length);
}

/** Replace the body of `<script id="md" …>…</script>` with `md` (6-space indented). */
function embedMarkdown(htmlRaw, md) {
  const h = norm(htmlRaw);
  const open = h.indexOf(MD_OPEN);
  if (open === -1) throw new Error(`functions.html: cannot find ${MD_OPEN}`);
  const bodyStart = open + MD_OPEN.length;
  const close = h.indexOf(MD_CLOSE, bodyStart);
  if (close === -1) throw new Error(`functions.html: cannot find ${MD_CLOSE} after the md block`);
  const indented = norm(md)
    .replace(/\s+$/, '')
    .split('\n')
    .map((l) => (l === '' ? '' : '      ' + l))
    .join('\n');
  return `${h.slice(0, bodyStart)}\n${indented}\n    ${h.slice(close)}`;
}

/** Resolve the `.` entry file for a package directory (`import`-first). */
function distEntryPath(pkgDir) {
  return packageDotEntry(pkgDir);
}

/** Walk up from a resolved module file to the package root. */
function packageDirFromResolved(moduleUrl) {
  let dir = dirname(fileURLToPath(moduleUrl));
  for (;;) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`No package.json above ${fileURLToPath(moduleUrl)}`);
    dir = parent;
  }
}

function packageDirForTarget(pkg) {
  return packageDirFromResolved(import.meta.resolve(`@danielsimonjr/mathts-${pkg}`));
}

const SRC_EXT = /\.(ts|tsx|mts|js|mjs)$/;

/**
 * Non-declaration source files under `src/` newer than the dist entry (`mtimeMs >`).
 *
 * Safe in CI after `bun run build`: `actions/checkout` stamps src at checkout time,
 * and turbo 2.10 restores cached outputs with mtime = restore time (measured: tar
 * headers are epoch 0; the restored file's mtime is the restore instant, not the
 * archived `mtime_nanos`). Checkout runs first, so src cannot be newer than a
 * just-restored dist. Test/Coverage do not run `docs:functions:check`; the Compile
 * job runs it after Build. Equal mtimes do not fail (`>`).
 */
function srcFilesNewerThanDist(pkgDir, distPath) {
  const srcRoot = join(pkgDir, 'src');
  if (!existsSync(srcRoot)) return [];
  const distMtime = statSync(distPath).mtimeMs;
  const newer = [];
  const walk = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (SRC_EXT.test(ent.name) && !ent.name.endsWith('.d.ts')) {
        if (statSync(p).mtimeMs > distMtime) newer.push(p);
      }
    }
  };
  walk(srcRoot);
  return newer;
}

/** Strip line and block comments without touching string literals. */
export function stripComments(source) {
  let out = '';
  let i = 0;
  const len = source.length;
  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len - 1 && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '\u0060') {
      const q = ch;
      out += ch;
      i++;
      while (i < len) {
        if (source[i] === '\\') {
          out += source[i] + (source[i + 1] ?? '');
          i += 2;
          continue;
        }
        out += source[i];
        if (source[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/**
 * Value export names declared in `src/index.ts` (not `export * from`, types, or default).
 * Does not follow star re-exports — mtime covers those.
 */
export function runtimeExportNames(source) {
  const text = stripComments(source);
  const names = new Set();
  for (const m of text.matchAll(/export\s+\*\s+as\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of text.matchAll(
    /export\s+(?:async\s+)?(?:const|let|var|function\*?|class|enum)\s+([A-Za-z_$][\w$]*)/g
  )) {
    names.add(m[1]);
  }
  for (const m of text.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const spec = part.trim();
      if (!spec) continue;
      if (/^type\s+/i.test(spec)) continue;
      // `export { foo as type Bar }` is type-only (TS 4.5+). Skip it.
      if (/\sas\s+type\s+/i.test(spec)) continue;
      const asMatch = spec.match(/\sas\s+([A-Za-z_$][\w$]*)\s*$/);
      const exported = asMatch ? asMatch[1] : spec;
      // `export { x as default }` is a default export; Object.keys omits `default`.
      if (exported === 'default') continue;
      if (/^[A-Za-z_$][\w$]*$/.test(exported)) names.add(exported);
    }
  }
  return [...names];
}

/**
 * Says what is wrong with the functions-surface file, or null when nothing is wrong.
 * `bun run docs:deps` writes `package-export-surfaces.json` and no commit holds it. A `--check`
 * run is a gate: without the file it could not reconcile the shipped exports with their source,
 * so it must fail and not skip. A rewrite run skips the reconciliation (the Site workflow runs
 * the generator after a build and without docs:deps).
 * @param {string} surfacesPath Absolute path of package-export-surfaces.json.
 * @param {boolean} check True for `--check`, false for a rewrite.
 * @returns {string | null} The failure text, or null.
 */
export function missingSurfaceFileMessage(surfacesPath, check) {
  if (!check || existsSync(surfacesPath)) return null;
  return (
    `functions surface reconciliation: ${surfacesPath} not found. Run \`bun run docs:deps\` first ` +
    '(after `bun run build`). That command writes the file, and no commit holds it.'
  );
}

/**
 * Refuse missing dist, stale `src/` mtimes, or barrel value exports absent from dist.
 * @param {string} pkgDir absolute package directory
 * @param {{ load?: boolean, mod?: Record<string, unknown> }} [options]
 *   `load` dynamic-imports the dist entry (fixtures). `mod` uses an already-loaded namespace.
 */
export async function preflightPackage(pkgDir, options = {}) {
  const { load = false, mod = null } = options;
  const errors = [];
  let pkgName;
  let distPath;
  try {
    ({ pkgName, distPath } = distEntryPath(pkgDir));
  } catch (e) {
    errors.push({ message: String(e.message ?? e) });
    return { ok: false, errors, pkgName: pkgDir };
  }

  if (!existsSync(distPath)) {
    errors.push({
      kind: 'missing-dist',
      pkgName,
      path: distPath,
      message:
        `${pkgName}: dist entry missing (${distPath}). Run \`bun run build\` or ` +
        `\`bunx turbo build --filter=${pkgName}\`.`,
    });
    return { ok: false, errors, pkgName };
  }

  for (const srcPath of srcFilesNewerThanDist(pkgDir, distPath)) {
    errors.push({
      kind: 'stale-mtime',
      pkgName,
      path: srcPath,
      message:
        `${pkgName}: ${srcPath} is newer than dist entry (${distPath}). ` +
        `Run \`bunx turbo build --force --filter=${pkgName}\`.`,
    });
  }

  const indexPath = join(pkgDir, 'src/index.ts');
  if (existsSync(indexPath) && (mod || load)) {
    const barrelNames = runtimeExportNames(readFileSync(indexPath, 'utf8'));
    let keys;
    if (mod) keys = Object.keys(mod);
    else {
      const imported = await import(pathToFileURL(distPath).href);
      keys = Object.keys(imported);
    }
    for (const name of barrelNames) {
      if (!keys.includes(name)) {
        errors.push({
          kind: 'missing-export',
          pkgName,
          path: indexPath,
          exportName: name,
          message:
            `${pkgName}: value export \`${name}\` in ${indexPath} is missing from dist. ` +
            `Run \`bunx turbo build --filter=${pkgName}\`.`,
        });
      }
    }
  }

  return { ok: errors.length === 0, errors, pkgName };
}

function printPreflightErrors(results) {
  for (const r of results) {
    for (const e of r.errors) console.error(e.message);
  }
}

async function runMain() {
  const preflightOnlyIdx = process.argv.indexOf('--preflight-only');
  if (preflightOnlyIdx !== -1) {
    const arg = process.argv[preflightOnlyIdx + 1];
    if (!arg) {
      console.error('Usage: generate-functions-reference.mjs --preflight-only <packageDir>');
      process.exit(1);
    }
    const result = await preflightPackage(resolve(arg), { load: true });
    if (!result.ok) {
      printPreflightErrors([result]);
      process.exit(1);
    }
    process.exit(0);
  }

  const structural = [];
  for (const t of TARGETS) {
    const pkgDir = packageDirForTarget(t.pkg);
    structural.push(await preflightPackage(pkgDir));
  }
  const structuralFail = structural.filter((r) => !r.ok);
  if (structuralFail.length) {
    printPreflightErrors(structuralFail);
    process.exit(1);
  }

  // --- Build the desired content for every tracked doc file ------------------------
  const jobs = []; // { file, prev, next, label, isMd }
  let functionsSurface = null; // runtime dist Object.keys of the functions package
  /** @type {Map<string, Record<string, unknown>>} */
  const modsByPkg = new Map();
  for (const t of TARGETS) {
    // Import through the PACKAGE NAME, not an absolute path into dist/.
    // Node does not dedupe a bare specifier (resolved via the node_modules
    // workspace symlink) against the same file reached by absolute path -- they
    // become two module instances. Importing `functions` by path and then
    // `compat` (which imports `@danielsimonjr/mathts-functions` by name) therefore
    // instantiated functions TWICE, re-running its module-level side effects. The
    // second run re-registered typed-function's string->Node conversion and threw
    // `There is already a conversion from "string" to "Node"`, breaking the
    // pre-commit hook for every source change.
    const mod = await import(`@danielsimonjr/mathts-${t.pkg}`);
    modsByPkg.set(t.pkg, mod);
    if (t.pkg === 'functions') functionsSurface = Object.keys(mod);
    // Packages with a curated reference doc (functions) group their index by
    // mathematical domain, derived from that doc's `##` sections + DOMAIN_SUPPLEMENT.
    const domains = t.refDoc
      ? deriveDomains(readFileSync(resolve(REPO, t.refDoc), 'utf8'), new Set(Object.keys(mod)))
      : null;
    if (domains && domains.ambiguous.length) {
      console.error(
        `${t.refDoc}: ${domains.ambiguous.length} export(s) are named in more than one ` +
          '## section and have no explicit home in DOMAIN_SUPPLEMENT:'
      );
      for (const a of domains.ambiguous) {
        console.error(
          `  ${a.name}: named in ${a.sections.map((x) => `"${x}"`).join(', ')}; ` +
            `the index puts it under "${a.assigned}"`
        );
      }
      console.error('Add each name to DOMAIN_SUPPLEMENT in tools/generate-functions-reference.mjs');
      process.exit(1);
    }
    const { block, total } = buildIndexBlock(mod, t.pkg, domains);
    const docPaths = [t.refDoc, t.apiDoc].filter(Boolean);
    let mdForHtml = null;
    for (const rel of docPaths) {
      const file = resolve(REPO, rel);
      const prev = readFileSync(file, 'utf8');
      // The curated "Coverage" paragraph of the reference doc quotes the export
      // count in prose; rewrite it from `total` so it cannot drift from the index.
      const next = spliceIndex(prev, block).replace(
        /(\[export index\]\(#complete-export-index\) below lists \*\*)\d+(\*\* exports)/,
        `$1${total}$2`
      );
      jobs.push({ file, prev, next, label: `${rel} export index (${total} exports)`, isMd: true });
      if (rel === t.refDoc) mdForHtml = next;
    }
    if (t.html && mdForHtml) {
      const file = resolve(REPO, t.html);
      const prev = readFileSync(file, 'utf8');
      jobs.push({
        file,
        prev,
        next: embedMarkdown(prev, mdForHtml),
        label: `${t.html} embedded markdown`,
        isMd: false,
      });
    }
  }

  const nameChecks = [];
  for (const t of TARGETS) {
    const pkgDir = packageDirForTarget(t.pkg);
    nameChecks.push(await preflightPackage(pkgDir, { mod: modsByPkg.get(t.pkg) }));
  }
  const nameFail = nameChecks.filter((r) => !r.ok);
  if (nameFail.length) {
    printPreflightErrors(nameFail);
    process.exit(1);
  }

  // --- Cross-validate the shipped functions surface against the dep-graph's
  // independent static-source inventory. A name in the runtime `dist` with no source
  // origin is real drift (stale dist, an aliased re-export the dep-graph missed, or an
  // accidental export). `bun run docs:deps` writes the surfaces file and no commit holds it.
  // With `--check` a missing file fails (a gate that skips checks nothing); a rewrite skips the
  // reconciliation, because the Site workflow runs the generator without docs:deps.
  const SURFACES = resolve(REPO, 'docs', 'Architecture', 'package-export-surfaces.json');
  const check = process.argv.includes('--check');
  const surfaceProblem = missingSurfaceFileMessage(SURFACES, check);
  if (surfaceProblem) {
    console.error(surfaceProblem);
    process.exit(1);
  }
  let reconcile = { skipped: true, orphans: [] };
  if (functionsSurface && existsSync(SURFACES)) {
    const { surfaces } = JSON.parse(readFileSync(SURFACES, 'utf8'));
    const source = new Set(surfaces?.functions ?? []);
    reconcile = {
      skipped: false,
      orphans: functionsSurface.filter((n) => !source.has(n)).sort((a, b) => a.localeCompare(b)),
    };
  }
  const reconcileMsg = reconcile.skipped
    ? 'functions surface reconciliation: SKIPPED (run `bun run docs:deps` to emit package-export-surfaces.json).'
    : reconcile.orphans.length
      ? `functions surface reconciliation: ${reconcile.orphans.length} shipped export(s) have no ` +
        `source origin in the dep-graph inventory — real drift, or run \`bun run docs:deps\` to ` +
        `refresh: ${reconcile.orphans.join(', ')}`
      : `functions surface reconciles: all ${functionsSurface?.length ?? 0} shipped exports have a source origin.`;

  const stale = jobs.filter((j) => norm(j.next) !== norm(j.prev));

  if (check) {
    if (!stale.length && !reconcile.orphans.length) {
      console.log(`All ${jobs.length} generated doc blocks are up to date.`);
      console.log(reconcileMsg);
      process.exit(0);
    }
    for (const j of stale) {
      console.error(`${j.label} is STALE. Run \`bun run docs:functions\`.`);
      if (j.isMd) {
        const documented = new Set(
          [...j.prev.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)].map((m) => m[1])
        );
        // undocumented names appear in the regenerated content but not the on-disk file
        const wanted = new Set(
          [...j.next.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)].map((m) => m[1])
        );
        const missing = [...wanted].filter((n) => !documented.has(n));
        if (missing.length)
          console.error(`  Undocumented names (${missing.length}): ${missing.join(', ')}`);
      }
    }
    if (reconcile.orphans.length) console.error(reconcileMsg);
    process.exit(1);
  }

  for (const j of jobs) {
    if (norm(j.next) === norm(j.prev)) {
      console.log(`${j.label} is up to date.`);
      continue;
    }
    const eol = j.prev.includes('\r\n') ? '\r\n' : '\n';
    writeFileSync(j.file, eol === '\r\n' ? norm(j.next).replace(/\n/g, '\r\n') : norm(j.next));
    console.log(`Wrote ${j.label}.`);
  }
  console.log(reconcileMsg);
}

const isMain =
  process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);
if (isMain) {
  runMain().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
