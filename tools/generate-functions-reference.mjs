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
import { mkdirSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { registeredArguments } from './function-pages/typed-usage.mjs';
import { listFunctionPages } from './site-function-pages.mjs';
import {
  referenceNavigation,
  embedReferencePages,
} from './function-pages/reference-navigation.mjs';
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
const INVENTORY_PATH = join(REPO, 'docs', 'Architecture', 'function-inventory.json');
const SURFACE_LABELS = {
  functionsExport: 'functions',
  expressionScope: 'expression',
  compatAll: 'compat',
};
/** One backtick-name per line so parallel PRs that add different exports land
 *  in separate hunks. A comma-joined line made `docs/api/compat.md` conflict.
 *  `docs:functions:check` still requires a byte-equal regeneration. */
const code = (arr) =>
  fmt(arr)
    .map((n) => `\`${n}\``)
    .join('\n');

/**
 * Escape one value for a Markdown table cell. Escapes HTML and pipes, flattens
 * newlines and keeps backticks out so index readers see only export-name code
 * spans.
 *
 * @param {unknown} value raw cell text
 * @returns {string} the escaped cell text
 */
export function escapeMarkdownTableCell(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`/g, '&#96;')
    .replace(/\*/g, '\\*')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

/**
 * Render a GitHub-flavored Markdown table with columns padded to the widest
 * cell, the same layout Prettier writes. The generated reference must be
 * prettier-clean, so the generator owns this formatting.
 *
 * @param {string[]} headers column labels
 * @param {string[][]} rows cell text per row
 * @returns {string} the table
 */
export function renderMarkdownTable(headers, rows) {
  const widths = headers.map((header, column) =>
    Math.max(header.length, ...rows.map((row) => (row[column] ?? '').length))
  );
  const line = (cells) =>
    `| ${cells.map((cell, column) => (cell ?? '').padEnd(widths[column])).join(' | ')} |`;
  const separator = `| ${widths.map((width) => '-'.repeat(Math.max(3, width))).join(' | ')} |`;
  return [line(headers), separator, ...rows.map(line)].join('\n');
}

/**
 * Format an inventory record's classification: a real function, an alias of its
 * canonical declaration, or a helper (class/constant/unresolved).
 *
 * @param {{classification?: string, aliasOf?: string|null, canonicalName?: string}|null} record
 * @returns {string} the classification cell text
 */
export function formatInventoryClassification(record) {
  if (record?.classification === 'alias') {
    const canonical = record.aliasOf ?? record.canonicalName;
    return canonical ? `alias of ${escapeMarkdownTableCell(canonical)}` : 'alias';
  }
  return record?.classification === 'function' ? 'function' : 'helper';
}

/**
 * Format the surfaces of an inventory record (or a gap row's surface-name
 * array) as the short user-facing labels.
 *
 * @param {Record<string, boolean>|string[]|null|undefined} surfaces
 * @returns {string} comma-separated surface labels
 */
export function formatInventorySurfaces(surfaces) {
  const names = Array.isArray(surfaces)
    ? surfaces
    : Object.keys(SURFACE_LABELS).filter((key) => surfaces?.[key]);
  return names.map((name) => SURFACE_LABELS[name] ?? name).join(', ') || 'none';
}

/**
 * Format an inventory record's first signature for a Markdown table cell.
 * Constants and unresolved names have no signature.
 *
 * @param {{signatures?: string[]}|null} record
 * @param {object} mod - Built exports for functions with typed dispatch.
 * @returns {string} the escaped first signature, or an empty string
 */
export function formatInventorySignature(record, mod) {
  const patterns = registeredArguments(record, mod);
  if (patterns) return escapeMarkdownTableCell(patterns[0]);
  const first = Array.isArray(record?.signatures) ? record.signatures[0] : '';
  return escapeMarkdownTableCell(first ?? '');
}

/**
 * Format the inventory counts that sit in the generated banner.
 *
 * @param {{records?: number, byClassification?: Record<string, number>}|null} summary
 * @returns {string} the one-line summary sentence
 */
export function formatInventorySummary(summary) {
  const by = summary?.byClassification ?? {};
  return `${summary?.records ?? 0} records: ${by.function ?? 0} function, ${
    by.alias ?? 0
  } alias, ${by.helper ?? 0} helper.`;
}

/**
 * Build the generated section for expression-scope/compat names that are not
 * functions exports. One table row per name; empty when there is no gap.
 *
 * @param {{notFunctionsExports?: Array<{name: string, surfaces: string[]}>}|null} gaps
 * @returns {string} the Markdown section, or an empty string
 */
export function buildInventoryGapSection(gaps) {
  const rows = gaps?.notFunctionsExports ?? [];
  if (!rows.length) return '';
  const out = `### Expression/compat names that are not functions exports (${rows.length})\n\n`;
  const table = renderMarkdownTable(
    ['Name', 'Surfaces'],
    rows.map((row) => [`\`${row.name}\``, formatInventorySurfaces(row.surfaces)])
  );
  return `${out}${table}\n\n`;
}

/**
 * Names on the runtime functions surface that the inventory does not carry.
 * A non-empty result means the committed inventory is stale.
 *
 * @param {{records?: Array<{name: string, surfaces?: Record<string, boolean>}>}|null} inventory
 * @param {string[]} surfaceNames runtime `Object.keys` of the functions package
 * @returns {string[]} the missing names, sorted
 */
export function missingInventoryExports(inventory, surfaceNames) {
  const known = new Set(
    (inventory?.records ?? []).filter((r) => r.surfaces?.functionsExport).map((r) => r.name)
  );
  return surfaceNames.filter((name) => !known.has(name)).sort((a, b) => a.localeCompare(b));
}
// These external stars contribute names to the functions barrel without local declarations.
const workspaceDomains = new Map([
  ['@danielsimonjr/mathts-image', { layer: 'image', entry: 'src/index.ts' }],
  ['@danielsimonjr/mathts-signal/internal/domain', { layer: 'signal', entry: 'src/domain.ts' }],
]);

/** Follow domain barrels in source order. Explicit root selections take precedence over stars. */
export function functionLayers() {
  const layers = new Map();
  function collect(file, layer) {
    const source = stripComments(readFileSync(file, 'utf8'));
    for (const [, specifier] of source.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
      const domain = workspaceDomains.get(specifier);
      if (domain) {
        collect(join(packageDirForTarget(domain.layer), domain.entry), domain.layer);
      } else if (specifier.startsWith('.') && specifier.endsWith('.js')) {
        collect(
          resolve(dirname(file), specifier.slice(0, -3) + '.ts'),
          layer ?? specifier.split('/')[1]
        );
      }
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

/**
 * The graph records names per workspace. A star re-export contributes no local
 * declarations, so check each external domain against its own source inventory.
 */
export function missingSourceExports(names, surfaces, layers = functionLayers()) {
  const local = new Set(surfaces?.functions ?? []);
  const external = new Map();
  for (const { layer } of workspaceDomains.values()) {
    external.set(layer, new Set(surfaces?.[layer] ?? []));
  }
  return names
    .filter((name) => !(external.get(layers.get(name)) ?? local).has(name))
    .sort((a, b) => a.localeCompare(b));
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
    'AiryAiZero',
    'AiryBiZero',
    'AngerJ',
    'AppellF1',
    'AppellF2',
    'AppellF3',
    'AppellF4',
    'BilateralHypergeometricPFQ',
    'CoulombH2',
    'DedekindEta',
    'DirichletBeta',
    'DirichletLambda',
    'EllipticExp',
    'EllipticExpPrime',
    'EllipticLog',
    'EllipticNomeQ',
    'EllipticThetaPrime',
    'FresnelF',
    'FresnelG',
    'GeneralizedPolyLog',
    'HarmonicPolyLog',
    'HeunB',
    'HeunBPrime',
    'HeunC',
    'HeunCPrime',
    'HeunD',
    'HeunDPrime',
    'HeunG',
    'HeunGPrime',
    'HeunT',
    'HeunTPrime',
    'HurwitzLerchPhi',
    'Hyperfactorial',
    'HypergeometricPFQRegularized',
    'InverseJacobiCD',
    'InverseJacobiCN',
    'InverseJacobiCS',
    'InverseJacobiDC',
    'InverseJacobiDN',
    'InverseJacobiDS',
    'InverseJacobiNC',
    'InverseJacobiND',
    'InverseJacobiNS',
    'InverseJacobiSC',
    'InverseJacobiSD',
    'InverseJacobiSN',
    'JacobiEpsilon',
    'JacobiZN',
    'JacobiZeta',
    'KleinInvariantJ',
    'LameC',
    'LameCPrime',
    'LameEigenvalueA',
    'LameEigenvalueB',
    'LameS',
    'LameSPrime',
    'Li',
    'LommelS1',
    'LommelS2',
    'LommelT1',
    'LommelT2',
    'MittagLefflerE',
    'ModularLambda',
    'MultiplePolyLog',
    'MultipleZeta',
    'NevilleThetaC',
    'NevilleThetaD',
    'NevilleThetaN',
    'NevilleThetaS',
    'QBinomial',
    'QFactorial',
    'QGamma',
    'QHypergeometricPFQ',
    'QPochhammer',
    'QPolyGamma',
    'ScorerGi',
    'ScorerGiPrime',
    'ScorerHi',
    'ScorerHiPrime',
    'SiegelTheta',
    'SphericalHankelH1',
    'SphericalHankelH2',
    'SpheroidalJoiningFactor',
    'SpheroidalPS',
    'SpheroidalPSPrime',
    'SpheroidalQS',
    'SpheroidalQSPrime',
    'SpheroidalRadialFactor',
    'SpheroidalS1',
    'SpheroidalS1Prime',
    'SpheroidalS2',
    'SpheroidalS2Prime',
    'WeberE',
    'WeierstrassE1',
    'WeierstrassE2',
    'WeierstrassE3',
    'WeierstrassEta1',
    'WeierstrassEta2',
    'WeierstrassEta3',
    'WeierstrassHalfPeriodW1',
    'WeierstrassHalfPeriodW2',
    'WeierstrassHalfPeriodW3',
    'WeierstrassHalfPeriods',
    'WeierstrassInvariantG2',
    'WeierstrassInvariantG3',
    'WeierstrassInvariants',
    'WeierstrassPPrime',
    'WeierstrassSigma',
    'WeierstrassZeta',
    'WignerD',
    'ZernikeR',
    'aiZeros',
    'airy',
    'airyAiPrime',
    'airyBiPrime',
    'airye',
    'assocLaguerre',
    'assocLegendreP',
    'assocLegendrePAll',
    'beiZeros',
    'beip',
    'beipZeros',
    'berZeros',
    'bernstein',
    'bernsteinMatrix',
    'berp',
    'berpZeros',
    'besselIe',
    'besselJe',
    'besselKe',
    'besselYe',
    'besselpoly',
    'beta',
    'betainc',
    'betaincc',
    'biZeros',
    'boxcox1p',
    'boxcoxTransform',
    'carlsonRC',
    'carlsonRD',
    'carlsonRE',
    'carlsonRF',
    'carlsonRG',
    'carlsonRJ',
    'carlsonRK',
    'carlsonRM',
    'chebyc',
    'chebys',
    'chebyshevU',
    'chebyt',
    'chebyu',
    'cosdg',
    'cosm1',
    'cotdg',
    'dilog',
    'dirac',
    'diracComb',
    'diracDelta',
    'discreteIndicator',
    'ellipHarm',
    'ellipHarm2',
    'ellipNormal',
    'ellipkm1',
    'elliprg',
    'ellipticEIncomplete',
    'ellipticF',
    'ellipticPi',
    'entr',
    'erfZeros',
    'erfc',
    'erfcScalar',
    'erfcx',
    'evalChebyc',
    'evalChebys',
    'evalGenlaguerre',
    'evalHermitenorm',
    'evalShChebyt',
    'evalShChebyu',
    'evalShJacobi',
    'evalShLegendre',
    'exp10',
    'exprel',
    'factorialk',
    'fresnelZeros',
    'fresnelcZeros',
    'fresnelsZeros',
    'gamma',
    'gammaUpper',
    'gammainc',
    'gammaincc',
    'gammaincp',
    'gammasgn',
    'gegenbauer',
    'genlaguerre',
    'h1vp',
    'h2vp',
    'hankel1e',
    'hankel2e',
    'heavisideLambda',
    'heavisidePi',
    'heavisideTheta',
    'hermite',
    'hermitenorm',
    'huber',
    'hyperu',
    'i0e',
    'i1e',
    'igamma',
    'invBoxcox',
    'invBoxcox1p',
    'it2i0k0',
    'it2j0y0',
    'it2struve0',
    'itairy',
    'iti0k0',
    'itj0y0',
    'itmodstruve0',
    'itstruve0',
    'ive',
    'ivp',
    'jacobi',
    'jnjnpZeros',
    'jnpZeros',
    'jnynZeros',
    'jve',
    'jvp',
    'k0e',
    'k1e',
    'kei',
    'keiZeros',
    'keip',
    'keipZeros',
    'kelvin',
    'kelvinBeip',
    'kelvinBerp',
    'kelvinKei',
    'kelvinKeip',
    'kelvinKer',
    'kelvinKerp',
    'kelvinZeros',
    'ker',
    'kerZeros',
    'kerp',
    'kerpZeros',
    'klDiv',
    'kolmogi',
    'kolmogorov',
    'kve',
    'kvp',
    'laguerre',
    'legendre',
    'legendrePAll',
    'legendrePolynomial',
    'lmbda',
    'logBarnesG',
    'logExpit',
    'logWrightBessel',
    'loggamma',
    'lqmn',
    'lqn',
    'mathieuCPrime',
    'mathieuCePrime',
    'mathieuCem',
    'mathieuCharacteristicExponent',
    'mathieuEvenCoef',
    'mathieuModcem1',
    'mathieuModcem2',
    'mathieuModsem1',
    'mathieuModsem2',
    'mathieuOddCoef',
    'mathieuSPrime',
    'mathieuSePrime',
    'mathieuSem',
    'modfresnelm',
    'modfresnelp',
    'multigammaln',
    'oblAng1',
    'oblAng1Cv',
    'oblCv',
    'oblCvSeq',
    'oblRad1',
    'oblRad1Cv',
    'oblRad2',
    'oblRad2Cv',
    'parabolicCylinderDPrime',
    'pbdnSeq',
    'pbdv',
    'pbdvSeq',
    'pbvv',
    'pbvvSeq',
    'pbwa',
    'powm1',
    'proAng1Cv',
    'proCvSeq',
    'proRad1',
    'proRad1Cv',
    'proRad2',
    'proRad2Cv',
    'pseudoHuber',
    'radian',
    'ramp',
    'rectangularPulse',
    'relEntr',
    'rgamma',
    'riccatiJn',
    'riccatiYn',
    'riemannSiegelTheta',
    'riemannXi',
    'shChebyt',
    'shChebyu',
    'shJacobi',
    'shLegendre',
    'sincUnnormalized',
    'sindg',
    'smirnov',
    'smirnovi',
    'softplus',
    'sphHarmYAll',
    'sphLegendreP',
    'sphLegendrePAll',
    'spheroidalRadialPrime',
    'stdtridf',
    'tandg',
    'tklmbda',
    'triangularPulse',
    'unitBox',
    'unitStep',
    'unitTriangle',
    'voigtProfile',
    'wofz',
    'wrightBessel',
    'y0Zeros',
    'y1Zeros',
    'y1pZeros',
    'ynZeros',
    'ynpZeros',
    'yvp',
    'zetac',
  ],
  Statistics: [
    'AbsoluteCorrelation',
    'AlternativeHypothesis',
    'AnomalyDetection',
    'Association',
    'AugmentedSymmetricPolynomial',
    'BarlowProschanImportance',
    'BesagL',
    'BinLists',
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
    'NeedlemanWunschSimilarity',
    'NominalVariables',
    'PairCorrelationG',
    'PerformanceGoal',
    'PillaiTrace',
    'PointDensityFunction',
    'PointStatisticFunction',
    'PowerSymmetricPolynomial',
    'QnDispersion',
    'QuartileDeviation',
    'QuartileSkewness',
    'Quartiles',
    'RankedMax',
    'RankedMin',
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
    'TimeSeriesMap',
    'TimeSeriesMapThread',
    'TimeSeriesQ',
    'TimeSeriesRescale',
    'TimeSeriesShift',
    'TimeSeriesThread',
    'TimeSeriesWindow',
    'ToInvertibleTimeSeries',
    'TransformAnomalies',
    'TransformMissing',
    'VarianceGammaPointProcess',
    'WeakStationarity',
    'WhiteNoiseProcess',
    'accumarray',
    'acf',
    'allbetween',
    'amax',
    'amin',
    'ansaribradley',
    'anymissing',
    'argmax',
    'argmin',
    'barttest',
    'bayes_mvs',
    'betafit',
    'betalike',
    'bincount',
    'binned_statistic',
    'binned_statistic_2d',
    'binned_statistic_dd',
    'binofit',
    'bootci',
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
    'copulafit',
    'corrcoef',
    'corrcov',
    'countNonzero',
    'cov',
    'crosstab',
    'cumfreq',
    'cummax',
    'cummin',
    'cumprod',
    'cumtrapz',
    'cumulativeProd',
    'cumulativeSum',
    'datasample',
    'describe',
    'detrend',
    'differential_entropy',
    'digitize',
    'directional_stats',
    'discretize',
    'dummyvar',
    'dwtest',
    'estimated_cdf',
    'evfit',
    'evlike',
    'ewma',
    'expectedFreq',
    'expectile',
    'explike',
    'exponentialFit',
    'fillmissing',
    'fillmissing2',
    'filloutliers',
    'findgroups',
    'fit',
    'gamfit',
    'gamlike',
    'gevfit',
    'gevlike',
    'gmdistribution',
    'gmean',
    'gpfit',
    'gplike',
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
    'histogram2d',
    'histogramBinEdges',
    'histogramdd',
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
    'knntest',
    'ksdensity',
    'ksmooth',
    'kstat',
    'kstatvar',
    'kstest',
    'kurtosis',
    'laplaceDist',
    'lillietest',
    'linearRegression',
    'linregress',
    'lmoment',
    'logLogisticDist',
    'logUniformDist',
    'logisticDist',
    'lognfit',
    'lognlike',
    'lognrnd',
    'logsumexp',
    'mahalanobis',
    'makedist',
    'mape',
    'margmean',
    'max',
    'maxWithIndex',
    'maxk',
    'mean',
    'meanCI',
    'meanEffectSize',
    'median',
    'median_abs_deviation',
    'mhsample',
    'min',
    'minWithIndex',
    'mink',
    'mle',
    'mlecov',
    'mmdtest',
    'mnpdf',
    'mnrnd',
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
    'multcompare',
    'multinomialDist',
    'multivariateTDist',
    'mvksdensity',
    'mvncdf',
    'mvtcdf',
    'mvtpdf',
    'mvtrnd',
    'nakagamiDist',
    'nanargmax',
    'nanargmin',
    'nancumprod',
    'nancumsum',
    'nanmax',
    'nanmin',
    'nanpercentile',
    'nanprod',
    'nanquantile',
    'nansum',
    'nbinfit',
    'nbinrnd',
    'ncfinv',
    'ncfpdf',
    'ncfrnd',
    'ncfstat',
    'nctinv',
    'nctpdf',
    'nctrnd',
    'nctstat',
    'ncx2inv',
    'ncx2rnd',
    'ncx2stat',
    'nearcorr',
    'negloglik',
    'noncentralChiSquaredDist',
    'noncentralFDist',
    'noncentralTDist',
    'normalize',
    'normfit',
    'normlike',
    'obrientransform',
    'oddsRatio',
    'parallelStatPercentile',
    'paramci',
    'pareto',
    'paretotails',
    'partialcorr',
    'partialcorri',
    'pearscdf',
    'pearsonDist',
    'pearsonr',
    'pearspdf',
    'pearsrnd',
    'percentile',
    'percentileofscore',
    'piecewiseLinearDist',
    'poissfit',
    'poissrnd',
    'posterior',
    'ppcc_max',
    'ppcc_plot',
    'prctile',
    'predict',
    'probplot',
    'proflik',
    'proportionCI',
    'ptp',
    'qqplot',
    'qrandstream',
    'quantile',
    'randsample',
    'rankdata',
    'ranksum',
    'raylfit',
    'raylrnd',
    'relativeRisk',
    'relfreq',
    'reliabilityDist',
    'rescale',
    'riceDist',
    'rjtest',
    'rmmissing',
    'rmoutliers',
    'rms',
    'rmse',
    'robustcov',
    'rogersTanimotoDissimilarity',
    'russellRaoDissimilarity',
    'rvAbs',
    'sampsizepwr',
    'scoreatpercentile',
    'sem',
    'sigmaclip',
    'skewNormalDist',
    'skewness',
    'sliceDist',
    'slicesample',
    'smoothdata',
    'smoothdata2',
    'sobol_indices',
    'sobolset',
    'softmax',
    'spearmanr',
    'spectralClustering',
    'splitapply',
    'stableDist',
    'standardizeMissing',
    'stationaryDist',
    'statsAbs',
    'std',
    'sum',
    'summary',
    'supsmooth',
    'symmetricJacobiEigen',
    'tLocationScaleDist',
    'tabulate',
    'trenddecomp',
    'trimmean',
    'trimmedMean',
    'trnd',
    'truncatedNormalDist',
    'ttest',
    'ttest2',
    'unidrnd',
    'unifit',
    'variance',
    'varianceComponent',
    'variation',
    'vartest',
    'vonMisesDist',
    'wblfit',
    'wbllike',
    'wblrnd',
    'wolframQuantile',
    'xcov',
    'zscore',
    'ztest',
  ],
  'Probability Distributions': [
    'MarcumQ',
    'alphaDist',
    'anglitDist',
    'arcsineDist',
    'argusDist',
    'asymmetricLaplaceDist',
    'barabasiAlbertGraphDist',
    'batesDist',
    'bdtr',
    'bdtrc',
    'bdtri',
    'bdtrik',
    'bdtrin',
    'beckmannDist',
    'benfordDist',
    'beniniDist',
    'benktanderGibratDist',
    'benktanderWeibullDist',
    'bernoulliDist',
    'bernoulliGraphDist',
    'betaBinomialDist',
    'betaCDF',
    'betaNegativeBinomialDist',
    'betaPDF',
    'betaPrimeDist',
    'betaQuantile',
    'betainccinv',
    'betaincinv',
    'betarnd',
    'binormalDist',
    'binornd',
    'birnbaumSaundersDist',
    'boltzmannDist',
    'borelTannerDist',
    'bradfordDist',
    'btdtria',
    'btdtrib',
    'burrDist',
    'categoricalDist',
    'cauchyCDF',
    'cauchyDist',
    'cauchyPDF',
    'cauchyQuantile',
    'chdtri',
    'chdtriv',
    'chi2inv',
    'chi2rnd',
    'chiDist',
    'chiSquaredCDF',
    'chiSquaredQuantile',
    'chndtridf',
    'chndtrinc',
    'chndtrix',
    'circularOrthogonalMatrixDist',
    'circularQuaternionMatrixDist',
    'circularRealMatrixDist',
    'circularSymplecticMatrixDist',
    'circularUnitaryMatrixDist',
    'compoundPoissonDist',
    'copulaDist',
    'copulacdf',
    'copulaparam',
    'copulapdf',
    'copularnd',
    'copulastat',
    'cosineDist',
    'coxianDist',
    'crystalBallDist',
    'cumulantGeneratingFunction',
    'dagumDist',
    'dataDist',
    'davisDist',
    'degreeGraphDist',
    'dhypergeom',
    'dirichletDist',
    'dirichletMultinomialDist',
    'discreteLaplaceDist',
    'discreteUniformDist',
    'distributionByName',
    'distributionNames',
    'doubleGammaDist',
    'doubleParetoLogNormalDist',
    'doubleWeibullDist',
    'empiricalDist',
    'erlangDist',
    'evrnd',
    'exGaussianDist',
    'expGammaDist',
    'exponentialPowerDist',
    'exponentiatedWeibullDist',
    'exprnd',
    'extremeValueDist',
    'fCDF',
    'fQuantile',
    'failureDist',
    'fdtridfd',
    'firstPassageTimeDist',
    'fisherHypergeometricDist',
    'fisherZDist',
    'fitMultivariateNormal',
    'fitdist',
    'foldedCauchyDist',
    'foldedNormalDist',
    'frechetDist',
    'frnd',
    'gammaCDF',
    'gammaPDF',
    'gammaQuantile',
    'gammainccinv',
    'gammaincinv',
    'gamrnd',
    'gaussHypergeometricDist',
    'gaussianOrthogonalMatrixDist',
    'gaussianSymplecticMatrixDist',
    'gaussianUnitaryMatrixDist',
    'gdtr',
    'gdtrc',
    'gdtria',
    'gdtrib',
    'gdtrix',
    'generalizedExponentialDist',
    'generalizedGammaDist',
    'generalizedHalfLogisticDist',
    'generalizedHyperbolicDist',
    'generalizedInverseGaussianDist',
    'generalizedLogisticDist',
    'generalizedNormalDist',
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
    'gibratDist',
    'gompertzMakehamDist',
    'gpcdf',
    'gpinv',
    'gppdf',
    'gprnd',
    'gpstat',
    'graphPropertyDist',
    'gumbelDist',
    'halfCauchyDist',
    'halfGeneralizedNormalDist',
    'halfLogisticDist',
    'halfNormalDist',
    'histogramDist',
    'hjorthDist',
    'hotellingTSquareDist',
    'hoytDist',
    'hygernd',
    'hyperbolicDist',
    'hyperbolicSecantDist',
    'hyperexponentialDist',
    'hypergeometricDist',
    'hypoexponentialDist',
    'icdf',
    'invGaussDist',
    'inverseChiSquaredDist',
    'inverseGammaDist',
    'inverseWishartDist',
    'iwishrnd',
    'johnsonDist',
    'johnsrnd',
    'jointCategoricalDist',
    'jonesFaddySkewTDist',
    'kDist',
    'kappa3Dist',
    'kappa4Dist',
    'kernelDist',
    'kernelMixtureDist',
    'kolmogorovDist',
    'ksOneSidedDist',
    'ksTwoSidedDist',
    'kumaraswamyDist',
    'landauDist',
    'laplaceCDF',
    'laplacePDF',
    'laplaceQuantile',
    'learnDistribution',
    'leftSkewedLevyDist',
    'levyDist',
    'lindleyDist',
    'logGammaDist',
    'logLaplaceDist',
    'logMultinormalDist',
    'logOfGammaDist',
    'logSeriesDist',
    'logisticCDF',
    'logisticPDF',
    'logisticQuantile',
    'lomaxDist',
    'make_distribution',
    'marchenkoPasturDist',
    'marginalDist',
    'matrixNormalDist',
    'matrixPropertyDist',
    'matrixTDist',
    'maxwellDist',
    'meixnerDist',
    'mielkeDist',
    'minStableDist',
    'moyalDist',
    'multivariateHypergeometricDist',
    'multivariateNormal',
    'multivariatePoissonDist',
    'mvsdist',
    'nbdtr',
    'nbdtrc',
    'nbdtri',
    'nbdtrik',
    'nbdtrin',
    'ncfdtri',
    'ncfdtridfd',
    'ncfdtridfn',
    'ncfdtrinc',
    'nctdtridf',
    'nctdtrinc',
    'nctdtrit',
    'ndtriExp',
    'negativeBinomialDist',
    'negativeHypergeometricDist',
    'negativeMultinomialDist',
    'noncentralBetaDist',
    'noncentralChi2PDF',
    'normalInverseGammaDist',
    'normalInverseGaussianDist',
    'normalQuantile',
    'normrnd',
    'nrdtrimn',
    'nrdtrisd',
    'orderDist',
    'order_statistic',
    'orthogonalGroupDist',
    'parameterMixtureDist',
    'paretoDist',
    'pascalDist',
    'pdtr',
    'pdtrc',
    'pdtri',
    'pdtrik',
    'pearsinv',
    'pearson3Dist',
    'pearsonCoefficientDist',
    'pertDist',
    'pgeom',
    'phypergeom',
    'planckDist',
    'pointCountDist',
    'poissonBinomialDist',
    'poissonConsulDist',
    'polyaAeppliDist',
    'powerFunctionDist',
    'powerLogNormalDist',
    'powerNormalDist',
    'priceGraphDist',
    'probabilityDist',
    'productDist',
    'qgeom',
    'qhypergeom',
    'quantityDist',
    'randomCorrelationDist',
    'randomFromDist',
    'randomTableDist',
    'rayleighDist',
    'rcauchy',
    'reciprocalInverseGaussianDist',
    'reflectedWeibullDist',
    'relativisticBreitWignerDist',
    'rgeom',
    'rhypergeom',
    'rlogis',
    'rng',
    'rvExp',
    'rvLog',
    'scale',
    'seedProbabilityRng',
    'shiftedExponentialDist',
    'shiftedGammaDist',
    'shiftedGompertzDist',
    'shiftedWeibullDist',
    'skellamDist',
    'skewCauchyDist',
    'smithBainDist',
    'spatialGraphDist',
    'specialOrthogonalGroupDist',
    'splicedDist',
    'standbyDist',
    'statsExp',
    'statsLog',
    'studentTCDF',
    'studentTPDF',
    'studentTQuantile',
    'studentizedRangeCDF',
    'studentizedRangeDist',
    'studentizedRangeQuantile',
    'survivalDist',
    'suzukiDist',
    'symmetricBetaDist',
    'tracyWidomDist',
    'trapezoidalDist',
    'triangularDist',
    'truncatedExponentialDist',
    'truncatedParetoDist',
    'truncatedWeibullDist',
    'tsallisQExponentialDist',
    'tsallisQGaussianDist',
    'tukeyLambdaDist',
    'uniformDirectionDist',
    'uniformGraphDist',
    'uniformSumDist',
    'unifrnd',
    'unitaryGroupDist',
    'varianceGammaDist',
    'voigtDist',
    'vonMisesFisherDist',
    'wakebyDist',
    'walleniusHypergeometricDist',
    'waringYuleDist',
    'wattsStrogatzGraphDist',
    'wignerSemicircleDist',
    'wishartDist',
    'wrappedCauchyDist',
    'yuleSimonDist',
    'zipfDist',
    'zipfianDist',
  ],
  'Hypothesis Tests': [
    'Grubbs',
    'GrubbsClassic',
    'RepeatedMeasuresModel',
    'ThreeSigma',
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
    'BattleLemarieWavelet',
    'BiorthogonalSplineWavelet',
    'BiquadraticFilterModel',
    'CDFWavelet',
    'Cepstrogram',
    'ChirpZTransform',
    'CoifletWavelet',
    'CornerFilter',
    'DGaussianWavelet',
    'DifferentiatorFilter',
    'DiscreteChirpZTransform',
    'DiscreteHadamardTransform',
    'DiscreteWaveletPacketTransform',
    'DiscreteWaveletTransform',
    'EntropyFilter',
    'EquirippleFilterKernel',
    'FourierDCTMatrix',
    'FourierDSTMatrix',
    'FrequencySamplingFilterKernel',
    'GaborWavelet',
    'HilbertFilter',
    'InverseSpectrogram',
    'InverseWaveletTransform',
    'KaiserBesselWindow',
    'KuwaharaFilter',
    'LiftingWaveletTransform',
    'MaxFilter',
    'MexicanHatWavelet',
    'MeyerWavelet',
    'MinFilter',
    'MorletWavelet',
    'PaulWavelet',
    'PeriodogramArray',
    'ReverseBiorthogonalSplineWavelet',
    'RidgeFilter',
    'ShannonWavelet',
    'ShortTimeFFT',
    'StationaryWaveletPacketTransform',
    'StationaryWaveletTransform',
    'SymletWavelet',
    'WaveletBestBasis',
    'WaveletFilterCoefficients',
    'WaveletMapIndexed',
    'WaveletPhi',
    'WaveletPsi',
    'WaveletThreshold',
    'ZoomFFT',
    'ac2poly',
    'ac2rc',
    'alignsignals',
    'allpass2wdf',
    'allpassbpc2bpc',
    'allpasslp2bp',
    'allpasslp2bpc',
    'allpasslp2bs',
    'allpasslp2bsc',
    'allpasslp2hp',
    'allpasslp2lp',
    'allpasslp2mb',
    'allpasslp2mbc',
    'allpasslp2xc',
    'allpasslp2xn',
    'allpassrateup',
    'allpassshift',
    'allpassshiftc',
    'arburg',
    'arcov',
    'argrelextrema',
    'argrelmax',
    'argrelmin',
    'armcov',
    'aryule',
    'bandStopObj',
    'bandpassEnvelope',
    'bandpower',
    'bartlettPSD',
    'bilinearZpk',
    'burg',
    'butter',
    'ca2tf',
    'cascade',
    'cheby',
    'checkCOLA',
    'checkNOLA',
    'chirpZTransform',
    'cl2tf',
    'closestStftDualWindow',
    'correlate2d',
    'correlationLags',
    'cpsd',
    'cqt',
    'cspline1d',
    'cspline1dEval',
    'cspline2d',
    'ctf',
    'ctf2zp',
    'ctffilt',
    'cusum',
    'czt',
    'cztPoints',
    'db',
    'db2pow',
    'designBandpassFIR',
    'designBandpassIIR',
    'designBandstopFIR',
    'designBandstopIIR',
    'designFracDelayFIR',
    'designHalfbandFIR',
    'designHalfbandIIR',
    'designHighpassFIR',
    'designHighpassIIR',
    'designLowpassFIR',
    'designLowpassIIR',
    'designMultirateFIR',
    'designNotchPeakIIR',
    'downsample',
    'dutycycle',
    'edr',
    'enbw',
    'envelope',
    'envspectrum',
    'euclidfactors',
    'ewt',
    'falltime',
    'fillgaps',
    'filtfilt',
    'findPeaksCwt',
    'findchangepts',
    'finddelay',
    'findfreqs',
    'findsignal',
    'fircband',
    'firceqrip',
    'fireqint',
    'firgr',
    'firhalfband',
    'firlp2hp',
    'firlp2lp',
    'firlpnorm',
    'firminphase',
    'firnyquist',
    'firpr2chfb',
    'firwin',
    'firwin2d',
    'freqoctspace',
    'freqsZpk',
    'freqzZpk',
    'gammatone',
    'gaussSpline',
    'goertzel',
    'hilbert2',
    'icwt',
    'ifir',
    'iirbpc2bpc',
    'iircomb',
    'iirftransf',
    'iirgrpdelay',
    'iirhigh',
    'iirlinphase',
    'iirlow',
    'iirlp2bp',
    'iirlp2bpc',
    'iirlp2bs',
    'iirlp2bsc',
    'iirlp2hp',
    'iirlp2lp',
    'iirlp2mb',
    'iirlp2mbc',
    'iirlp2xc',
    'iirlp2xn',
    'iirlpnorm',
    'iirlpnormc',
    'iirls',
    'iirparameq',
    'iirpass',
    'iirpowcomp',
    'iirrateup',
    'iirshift',
    'iirshiftc',
    'iirstop',
    'instbw',
    'instfreq',
    'interpolateSignal',
    'invfreqs',
    'invfreqz',
    'invres',
    'invresz',
    'is2rc',
    'iscola',
    'kaiserAtten',
    'kaiserBeta',
    'kaiserwin',
    'lar2rc',
    'levinson',
    'lfilter',
    'lfilterZi',
    'lfiltic',
    'lp2bpZpk',
    'lp2bsZpk',
    'lp2hpZpk',
    'lp2lpZpk',
    'lpc',
    'lsf2poly',
    'maxLenSeq',
    'meanfreq',
    'medfreq',
    'midcross',
    'minimumPhase',
    'modalfit',
    'modalfrf',
    'modalsd',
    'modwpt',
    'modwt',
    'multiTaperPSD',
    'music',
    'normalizeTransferFunction',
    'obw',
    'orderFilter',
    'orderspectrum',
    'ordertrack',
    'orderwaveform',
    'overshoot',
    'parallelFFT',
    'parallelIFFT',
    'pburg',
    'pcov',
    'peak2rms',
    'peakProminences',
    'peig',
    'plomb',
    'pmcov',
    'pmtm',
    'pmusic',
    'poctave',
    'poly2ac',
    'poly2lsf',
    'poly2rc',
    'pow2db',
    'powerbw',
    'prony',
    'pulseperiod',
    'pulsesep',
    'pulsewidth',
    'pwelch',
    'pyulear',
    'qspline1d',
    'qspline1dEval',
    'qspline2d',
    'rainflow',
    'rc2ac',
    'rc2is',
    'rc2lar',
    'rc2poly',
    'refinepeaks',
    'risetime',
    'rlevinson',
    'rooteig',
    'rootmusic',
    'rpmfreqmap',
    'rpmordermap',
    'rpmtrack',
    'rssq',
    'schurrc',
    'sepfir2d',
    'seqperiod',
    'settlingtime',
    'sfdr',
    'sinad',
    'slewrate',
    'smoothingSplineFilter',
    'snr',
    'sos2ctf',
    'sos2zpk',
    'sosfiltZi',
    'sosfreqz',
    'spectralCrest',
    'spectralEntropy',
    'spectralFlatness',
    'spectralKurtosis',
    'spectralSkewness',
    'srs',
    'statelevels',
    'stmcb',
    'tachorpm',
    'tf2ca',
    'tf2cl',
    'tfestimate',
    'tfridge',
    'thd',
    'toi',
    'tqwt',
    'tsa',
    'undershoot',
    'uniqueRoots',
    'upfirdn',
    'vectorstrength',
    'wcoherence',
    'wdf2allpass',
    'welch',
    'welchPSD',
    'whittakerHenderson',
    'wsst',
    'yulew',
    'zerocrossrate',
    'zerophase',
    'zoomFft',
    'zp2ctf',
    'zp2ss',
    'zpkbpc2bpc',
    'zpkftransf',
    'zpklp2bp',
    'zpklp2bpc',
    'zpklp2bs',
    'zpklp2bsc',
    'zpklp2hp',
    'zpklp2lp',
    'zpklp2mb',
    'zpklp2mbc',
    'zpklp2xc',
    'zpklp2xn',
    'zpkrateup',
    'zpkshift',
    'zpkshiftc',
  ],
  'Linear Algebra': [
    'DrazinInverse',
    'EigenvalueDecomposition',
    'FrobeniusDecomposition',
    'FrobeniusReduce',
    'HermiteDecomposition',
    'HermiteReduce',
    'JordanReduce',
    'LDLDecomposition',
    'LinAlgError',
    'OrderedSchurDecomposition',
    'PfaffianDet',
    'PolynomialHermiteDecomposition',
    'PolynomialHermiteReduce',
    'PolynomialSmithDecomposition',
    'PolynomialSmithReduce',
    'PopovDecomposition',
    'RangeSpace',
    'RankDecomposition',
    'SmithDecomposition',
    'SmithReduce',
    'TensorWedge',
    'adjoint',
    'chol',
    'circulant',
    'colspace',
    'companion',
    'coshm',
    'cosm',
    'cossin',
    'det',
    'eig',
    'eigBanded',
    'eighTridiagonal',
    'eigvalsBanded',
    'eigvalshTridiagonal',
    'expmCond',
    'expmFrechet',
    'generalizedEig',
    'jordan',
    'laplacianMatrix',
    'ldivide',
    'logdet',
    'logm',
    'lowRankApprox',
    'lu',
    'matmulToeplitz',
    'matrixBalance',
    'matrixExpm',
    'matrixLogm',
    'matrixPower',
    'matrixSqrtm',
    'mldivide',
    'mpower',
    'mrdivide',
    'mtimes',
    'multiDot',
    'norm2',
    'normFro',
    'orthogonalProcrustes',
    'pagelsqminnorm',
    'pagepinv',
    'pinvh',
    'qrMultiply',
    'qz',
    'rationalNullspace',
    'singularValues',
    'sinhm',
    'sinm',
    'solveCirculant',
    'solvehBanded',
    'tanhm',
    'tanm',
    'tensorinv',
    'tensorsolve',
    'toeplitz',
    'tril',
    'triu',
    'vander',
    'vecdot',
    'vecmat',
  ],
  Geometry: [
    'CoordinateBoundingBox',
    'CoordinateBounds',
    'ReflectionTransform',
    'RescalingTransform',
    'RotationSpline',
    'ShearingTransform',
    'convexHull3D',
    'haversine',
    'maxCellMeasure',
    'mengerMesh',
    'meshCellCentroid',
    'meshCellCount',
    'meshCellHighlight',
    'meshCellIndex',
    'meshCellLabel',
    'meshCellMarker',
    'meshCellMeasure',
    'meshCellQuality',
    'meshCellShapeFunction',
    'meshCellStyle',
    'meshCells',
    'meshCoordinates',
    'meshPrimitives',
    'meshQualityGoal',
    'meshRefinementFunction',
    'meshRegionQ',
    'midpoint',
    'momentOfInertia',
    'nearestFunction',
    'nearestMeshCells',
    'negativelyOrientedPoints',
    'normalizedSquaredEuclideanDistance',
    'octahedron',
    'outerPolygon',
    'outerPolyhedron',
    'parallelepiped',
    'parallelogram',
    'parametricRegion',
    'peanoCurve',
    'perpendicularBisector',
    'polygonCoordinates',
    'polyhedronCoordinates',
    'polyhedronDecomposition',
    'polyhedronGenus',
    'positivelyOrientedPoints',
    'prism',
    'pyramid',
    'quaternionConjugate',
    'quaternionFromAxisAngle',
    'quaternionFromEuler',
    'quaternionFromRotationMatrix',
    'quaternionMultiply',
    'quaternionNormalize',
    'quaternionRotate',
    'quaternionToAxisAngle',
    'quaternionToRotationMatrix',
    'randomPolygon',
    'randomPolyhedron',
    'reconstructionMesh',
    'rectangle',
    'refineMesh',
    'regionBoundary',
    'regionBounds',
    'regionCongruent',
    'regionConvert',
    'regionDilation',
    'regionDisjoint',
    'regionDistanceFunction',
    'regionEmbeddingDimension',
    'regionEqual',
    'regionErosion',
    'regionFarthestDistance',
    'regionFit',
    'regionGaussianCurvature',
    'regionHausdorffDistance',
    'regionMaxCurvature',
    'regionMeanCurvature',
    'regionMemberFunction',
    'regionMinCurvature',
    'regionMoment',
    'regionNearestFunction',
    'regionProduct',
    'regionQ',
    'regionResize',
    'regionSimilar',
    'regionSymmetricDifference',
    'regionWithin',
    'remesh',
    'repairMesh',
    'ripleyRassonRegion',
    'rollPitchYawAngles',
    'shellRegion',
    'shortestCurveDistance',
    'sierpinskiCurve',
    'sierpinskiMesh',
    'simplePolygonQ',
    'simplePolyhedronQ',
    'simplifyMesh',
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
    'linearSumAssignment',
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
    'quadraticAssignment',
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
    'ApartSquareFree',
    'ArcCurvature',
    'Area',
    'AssumptionBounds',
    'AsymptoticDSolveValue',
    'AsymptoticEqual',
    'AsymptoticEquivalent',
    'AsymptoticExpectation',
    'AsymptoticGreater',
    'AsymptoticGreaterEqual',
    'AsymptoticIntegrate',
    'AsymptoticLess',
    'AsymptoticLessEqual',
    'AsymptoticProbability',
    'AsymptoticProduct',
    'AsymptoticRSolveValue',
    'AsymptoticSolve',
    'AsymptoticSum',
    'BigO',
    'BilateralLaplaceTransform',
    'BilateralZTransform',
    'BuchbergerOptions',
    'Casoratian',
    'Coefficient',
    'CoefficientArrays',
    'CoefficientList',
    'CoefficientRules',
    'CoefficientTensor',
    'Collect',
    'Complexes',
    'ComposeSeries',
    'ContinuedFractionK',
    'Convergents',
    'Cyclotomic',
    'CylindricalDecomposition',
    'CylindricalDecompositionFunction',
    'D',
    'DEigensystem',
    'DEigenvalues',
    'DSolve',
    'DSolveChangeVariables',
    'DSolveValue',
    'Decompose',
    'DifferenceDelta',
    'DifferenceQuotient',
    'DifferenceRootReduce',
    'DifferentialRootReduce',
    'DirichletConvolve',
    'DirichletTransform',
    'DiscreteAsymptotic',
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
    'Dt',
    'Eliminate',
    'Exists',
    'Exponent',
    'ExponentialGeneratingFunction',
    'ExtractedSymbolicPoly',
    'Factor',
    'FactorList',
    'FactorListEntry',
    'FactorOptions',
    'FactorSquareFree',
    'FactorSquareFreeList',
    'FactorTerms',
    'FactorTermsList',
    'FindGeneratingFunction',
    'FindInstance',
    'FindLinearRecurrence',
    'FindRepeat',
    'FindSequenceFunction',
    'FindTransientRepeat',
    'FiniteField',
    'FiniteFieldElement',
    'FiniteFieldElementNorm',
    'FiniteFieldElementPrimitiveQ',
    'FiniteFieldElementTrace',
    'FiniteFieldEmbedding',
    'FiniteFieldIndex',
    'ForAll',
    'FourierCosCoefficient',
    'FourierCosSeries',
    'FourierCosTransform',
    'FourierSequenceTransform',
    'FourierSinCoefficient',
    'FourierSinSeries',
    'FourierSinTransform',
    'FourierTransform',
    'FourierTrigSeries',
    'FrobeniusAutomorphism',
    'FromFiniteField',
    'FromFiniteFieldIndex',
    'FunctionDomain',
    'FunctionMonotonicity',
    'FunctionPeriod',
    'FunctionRange',
    'GaussianIntegers',
    'GeneratingFunction',
    'GenericCylindricalDecomposition',
    'GreenFunction',
    'GroebnerBasis',
    'HankelTransform',
    'InstanceDomain',
    'Integers',
    'IntegrateChangeVariables',
    'InverseBilateralLaplaceTransform',
    'InverseBilateralZTransform',
    'InverseFourierCosTransform',
    'InverseFourierSequenceTransform',
    'InverseFourierSinTransform',
    'InverseFourierTransform',
    'InverseHankelTransform',
    'InverseHilbertTransform',
    'InverseLaplaceTransform',
    'InverseMellinTransform',
    'InverseRadonTransform',
    'InverseSeries',
    'InverseZTransform',
    'IrreduciblePolynomialQ',
    'IsAlwaysOptions',
    'IsolatingInterval',
    'LaplaceTransform',
    'Limit',
    'LineIntegrate',
    'LinearRecurrence',
    'ListZTransform',
    'LogicalExpand',
    'MaxLimit',
    'MellinConvolve',
    'MellinTransform',
    'MinLimit',
    'MonomialList',
    'MonomialOrder',
    'NDEigensystem',
    'NDEigenvalues',
    'NDSolveValue',
    'NLineIntegrate',
    'NProduct',
    'NRoots',
    'NSolve',
    'NSolveValues',
    'NSum',
    'NSurfaceIntegrate',
    'NestedCoefficientList',
    'NorlundB',
    'Normalize',
    'ParametricNDSolveValue',
    'PolynomialExtendedGCD',
    'PolynomialGCD',
    'PolynomialGCDOptions',
    'PolynomialMod',
    'PolynomialQuotientRemainder',
    'PolynomialReduce',
    'PolynomialReduction',
    'PolynomialSumOfSquaresList',
    'PrimitivePolynomialQ',
    'QuadraticIrrationalQ',
    'QuantifierDomain',
    'RFixedPoints',
    'RSolveValue',
    'RStabilityConditions',
    'RadonTransform',
    'Reals',
    'RecurrenceTable',
    'Reduce',
    'ResidueSum',
    'Resolve',
    'Resultant',
    'RootApproximant',
    'RootReduce',
    'RootSum',
    'Roots',
    'SemialgebraicComponentInstances',
    'Series',
    'SeriesCoefficient',
    'SeriesData',
    'SeriesNormal',
    'Solve',
    'SolveAlways',
    'SolveValue',
    'SolveValues',
    'SubresultantPolynomialRemainders',
    'SubresultantPolynomials',
    'Subresultants',
    'SumConvergence',
    'SurfaceIntegrate',
    'SymEntryInput',
    'SymExpr',
    'SymFlag',
    'SymFunction',
    'SymInput',
    'SymMatrixExpr',
    'SymMatrixFunction',
    'SymMatrixInput',
    'SymbolicDomain',
    'SymbolicEigResult',
    'SymbolicJordanResult',
    'SymbolicLuResult',
    'SymbolicMatrix',
    'SymbolicSolveOptions',
    'SymmetricPolynomial',
    'SymmetricReduction',
    'ToFiniteField',
    'ToNumberField',
    'ToRadicals',
    'TransformedField',
    'TruncateSum',
    'UnilateralConvolve',
    'UnilateralDiscreteConvolve',
    'UnitStep',
    'Volume',
    'ZTransform',
    'argnames',
    'casDerivative',
    'casExpand',
    'casFactor',
    'casSimplify',
    'changeIntegrationVariable',
    'coeffs',
    'confrac',
    'daeFunction',
    'daeIncidenceMatrix',
    'decomp',
    'denom',
    'discontPoints',
    'dsolve',
    'equationsToMatrix',
    'explicit',
    'extractSymbolicPolynomial',
    'findDecoupledBlocks',
    'findSymType',
    'finverse',
    'floatDigits',
    'fold',
    'formula',
    'functionAnalysis',
    'functionalDerivative',
    'getAssumptionBounds',
    'globalExtrema',
    'globalMaxima',
    'globalMinima',
    'has',
    'hasAssumption',
    'hasSymType',
    'htrans',
    'ifourier',
    'ihtrans',
    'ilaplace',
    'inDomain',
    'integrateByParts',
    'isAlways',
    'isContinuous',
    'isLowIndexDAE',
    'isSymType',
    'isolate',
    'iztrans',
    'jacobian',
    'localExtrema',
    'localMaxima',
    'localMinima',
    'mapSymType',
    'massMatrixForm',
    'numer',
    'odeFunction',
    'odeToVectorField',
    'pdeCoefficients',
    'pdeCoefficientsToDouble',
    'poles',
    'poly2sym',
    'polynomialDegree',
    'polynomialReduce',
    'potential',
    'rectangular',
    'reduceDAEIndex',
    'reduceDAEToODE',
    'reduceDifferentialOrder',
    'reduceRedundancies',
    'solveRecurrence',
    'sym',
    'sym2poly',
    'symCat',
    'symChol',
    'symColspace',
    'symCond',
    'symCtranspose',
    'symCumprod',
    'symCumsum',
    'symDet',
    'symDiag',
    'symEig',
    'symExpm',
    'symFunType',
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
    'symNorm',
    'symNthroot',
    'symOrth',
    'symPinv',
    'symQr',
    'symRank',
    'symReshape',
    'symRref',
    'symSort',
    'symSqrtm',
    'symSvd',
    'symTranspose',
    'symTril',
    'symTriu',
    'symVertcat',
    'symbolicEvaluate',
    'symbolicFourier',
    'symbolicIntegral',
    'symbolicPrincipalValue',
    'symbolicProd',
    'symbolicSum',
    'symfalse',
    'symfun',
    'symfunmatrix',
    'symfunmatrix2symfun',
    'symmatrix',
    'symmatrix2sym',
    'sympref',
    'symprod',
    'syms',
    'symsum',
    'symtrue',
    'vectorPotential',
    'vpa',
    'vpaintegral',
    'vpasum',
    'ztrans',
  ],
  'Numerical Methods': [
    'Bounds',
    'ConicOptimization',
    'ConvexOptimization',
    'CustomStartPointSet',
    'EquationProblem',
    'GL4ConvergenceError',
    'GeometricOptimization',
    'GlobalOptimSolution',
    'GlobalSearch',
    'InfeasibleSubset',
    'IntegerConstraint',
    'LaplacianPDETerm',
    'LinearConstraint',
    'LinearFractionalOptimization',
    'MagneticPDEComponent',
    'MagnetostaticPDEComponent',
    'MassImpermeableBoundaryValue',
    'MassTransportPDEComponent',
    'MultiStart',
    'NArgMax',
    'NDSolve',
    'NMaxValue',
    'NeumannBoundaryUnitNormal',
    'Nipals',
    'Nipals2',
    'NonlinearConstraint',
    'OptimWarmStart',
    'OptimizationConstraint',
    'OptimizationEquality',
    'OptimizationExpression',
    'OptimizationExpressionArray',
    'OptimizationInequality',
    'OptimizationProblem',
    'OptimizationValues',
    'OptimizationVariable',
    'PCAeigenvals',
    'PCAvariance',
    'ParametricConvexOptimization',
    'ParametricNDSolve',
    'PoissonPDEComponent',
    'RandomStartPointSet',
    'ReactionPDETerm',
    'RobustConvexOptimization',
    'SchrodingerPDEComponent',
    'SecondOrderConeConstraint',
    'SecondOrderConeOptimization',
    'SemidefiniteOptimization',
    'SensitivityAnalysis',
    'SolidBoundaryLoadValue',
    'SolidMechanicsPDEComponent',
    'SourcePDETerm',
    'VectorAround',
    'WavePDEComponent',
    'addGeometryVertex',
    'basinhopping',
    'brute',
    'coneprog',
    'conicOptimization',
    'convexOptimization',
    'createOptimProblem',
    'derivativeAt',
    'derivativeNumeric',
    'direct',
    'dualAnnealing',
    'eqnproblem',
    'evaluateOptimExpr',
    'fcn2optimexpr',
    'fgoalattain',
    'findiis',
    'findindex',
    'fminimax',
    'ga',
    'gamultiobj',
    'gaussLegendre4',
    'geometricOptimization',
    'geometryRotate',
    'geometryScale',
    'geometrySubtract',
    'geometryTranslate',
    'geometryUnion',
    'geometryVolume',
    'getSolveBlockTolerances',
    'gradient',
    'gradientAt',
    'gradientDescent',
    'hessian',
    'infeasibility',
    'integerConstraint',
    'intlinprog',
    'isVectorAround',
    'issatisfied',
    'levenbergMarquardt',
    'linearFractionalOptimization',
    'linsolve',
    'listStartPoints',
    'loadings',
    'mergeCells',
    'meshQuality',
    'meshToPet',
    'milp',
    'multicuboid',
    'multicylinder',
    'multisphere',
    'nearestEdge',
    'nearestFace',
    'nelderMead',
    'optimconstr',
    'optimeq',
    'optimexpr',
    'optimineq',
    'optimproblem',
    'optimvalues',
    'optimvar',
    'optimwarmstart',
    'packfcn',
    'parametricConvexOptimization',
    'paretosearch',
    'particleswarm',
    'patternsearch',
    'pdearcl',
    'pdecirc',
    'pdeellip',
    'pdepoly',
    'pderect',
    'prob2struct',
    'propagateUncertainty',
    'refinemesh',
    'revolve',
    'robustConvexOptimization',
    'romInterface',
    'run',
    'scores',
    'secondOrderConeOptimization',
    'secondordercone',
    'semidefiniteOptimization',
    'setSolveBlockTolerances',
    'shgo',
    'simulannealbnd',
    'solveBlock',
    'solveOptimProblem',
    'solvers',
    'surrogateopt',
    'valueAndDerivativeAt',
    'varindex',
    'wgeom',
  ],
  'Interpolation & Curve Fitting': [
    'BSplineCurve',
    'BSplineFunction',
    'CurveFitObject',
    'DWS',
    'Fit',
    'FitType',
    'FloaterHormannInterpolator',
    'InterpolatedUnivariateSpline',
    'Interpolation',
    'KroghInterpolator',
    'LSQBivariateSpline',
    'LSQSphereBivariateSpline',
    'LSQUnivariateSpline',
    'LeastSquaresFit',
    'LoessModel',
    'NdBSpline',
    'NdPPoly',
    'NearestNDInterpolator',
    'NonLinearModel',
    'RectSphereBivariateSpline',
    'SmoothBivariateSpline',
    'SmoothSphereBivariateSpline',
    'Spline2',
    'SplineClosed',
    'SplineDegree',
    'SplineKnots',
    'SplineWeights',
    'SurfaceFitObject',
    'Thiele',
    'Thielecoeff',
    'cfit',
    'chebyshevFit',
    'confidence',
    'confint',
    'excludedata',
    'filterNaN',
    'fitCurve',
    'fitSurface',
    'fitnlm',
    'fittype',
    'generate_knots',
    'genfit',
    'krogh_interpolate',
    'legendreFit',
    'lgsfit',
    'linfit',
    'lnfit',
    'localmax',
    'localmin',
    'make_lsq_spline',
    'make_smoothing_spline',
    'make_splprep',
    'make_splrep',
    'markNaN',
    'matchNaN',
    'medfit',
    'multidfit',
    'newtonInterp',
    'nlinfit',
    'nlmefit',
    'nlmefitsa',
    'nlparci',
    'nlpredci',
    'polycoeff',
    'polyfitc',
    'polyfitstat',
    'predint',
    'prepareCurveData',
    'prepareSurfaceData',
    'profileLikelihood',
    'pwrfit',
    'rationalfit',
    'rationalfitnp',
    'rationalint',
    'sfit',
    'sinfit',
    'spalde',
    'splantider',
    'splder',
    'splinsert',
    'splint',
    'splprep',
    'sproot',
    'trim',
  ],
  'Numerical Integration': [
    'NContourIntegrate',
    'definiteIntegral',
    'principalValue',
    'rootsChebys',
    'rootsChebyshevC',
    'rootsGegenbauer',
    'rootsGenlaguerre',
    'rootsHermitenorm',
    'rootsShChebyt',
    'rootsShChebyu',
    'rootsShJacobi',
    'rootsShLegendre',
    'simpsonF64',
    'trapzF64',
  ],
  'Relational & Comparison': [
    'VectorGreater',
    'VectorGreaterEqual',
    'VectorLess',
    'VectorLessEqual',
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
    'xnor',
  ],
  'Matrix Construction & Manipulation': [
    'HadamardMatrix',
    'Indexed',
    'Matrices',
    'MatrixSymbol',
    'NonThreadable',
    'PadLeft',
    'PadRight',
    'PauliMatrix',
    'Span',
    'SymbolicDeltaProductArray',
    'SymbolicIdentityArray',
    'SymbolicOnesArray',
    'SymbolicZerosArray',
    'Symmetrize',
    'SymmetrizedArray',
    'TargetStructure',
    'UnitVector',
    'VectorSymbol',
    'Vectors',
    'apply',
    'applyAlongAxis',
    'applyOverAxes',
    'argwhere',
    'arrayCat',
    'arrayExtract',
    'arrayHorzcat',
    'arrayPiecewise',
    'arrayPlace',
    'cat',
    'colon',
    'compress',
    'density',
    'diag',
    'diagIndices',
    'diagIndicesFrom',
    'diagonal',
    'diagsvd',
    'fillDiagonal',
    'flatnonzero',
    'full',
    'horzcat',
    'ind2sub',
    'index',
    'isNonThreadable',
    'ix',
    'listFold',
    'maskIndices',
    'order',
    'put',
    'putAlongAxis',
    'putmask',
    'ravelMultiIndex',
    'sub2ind',
    'take',
    'takeAlongAxis',
    'trilIndices',
    'trilIndicesFrom',
    'triuIndices',
    'triuIndicesFrom',
    'unravelIndex',
    'vec',
    'vhlookup',
  ],
  'Type Conversion': ['bigint', 'number', 'parseNumberWithConfig', 'string'],
  'Type Checking & Utilities': [
    'CountDistinct',
    'CountDistinctBy',
    'GrowCutComponents',
    'IsNaN',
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
    'formatClockTime',
    'formatDMS',
    'formatFeetInches',
    'formatUnitTable',
    'fuseUnaryChain',
    'help',
    'hlookup',
    'lookup',
    'match',
    'matlabLength',
    'numeric',
    'parseClockTime',
    'parseFeetInches',
    'readCsv',
    'readPrn',
    'systemTime',
    'unitTable',
    'validateClosureSource',
    'vlookup',
    'writeCsv',
    'writePrn',
  ],
  'Expression Evaluation': [
    'AbstractExpressionSpec',
    'AbstractMutation',
    'AbstractPlugin',
    'AdaptiveMutationWeightsPlugin',
    'AdaptiveParsimonyPlugin',
    'BacksolveMutation',
    'ComposableExpression',
    'ConstantMutation',
    'DEFAULT_MUTATION_WEIGHTS',
    'DimensionInference',
    'DistanceScalarLossName',
    'ElementwiseScalarLossFn',
    'FrontJson',
    'FrontJsonNumber',
    'FrontJsonRow',
    'FrontLatexTableOptions',
    'GraphExpressionSpec',
    'MUTATE_CONSTANT_NEGATE_PROBABILITY',
    'MarginScalarLossName',
    'MutationBurstPlugin',
    'MutationWeightKey',
    'NamedScalarLoss',
    'NamedScalarLossName',
    'NumericEquivalenceError',
    'OperatorMutation',
    'OptimizeMutation',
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
    'ScalarTypeSpec',
    'SearchProgress',
    'SimplifyMutation',
    'SimulatedAnnealingPlugin',
    'StandardExpressionSpec',
    'TemplateExpression',
    'TemplateExpressionSpec',
    'addNode',
    'builtInMutation',
    'compileScalar',
    'compileScalarGradient',
    'compileScalarTyped',
    'complexScalarType',
    'crossoverSubtrees',
    'defineScalarOperator',
    'defineScalarOperatorFromFormula',
    'deleteNode',
    'denoiseTarget',
    'dwdMarginLoss',
    'epsilonInsLoss',
    'expLoss',
    'fitScalarParameters',
    'forestFeatureImportances',
    'frontToJson',
    'frontToLatexTable',
    'getScalarNaryOperator',
    'hasScalarNaryOperator',
    'hingeLoss',
    'huberLoss',
    'identityMutation',
    'inferScalarDimension',
    'insertNode',
    'isCustomScalarOperator',
    'l1DistLoss',
    'l1EpsilonInsLoss',
    'l1HingeLoss',
    'l2DistLoss',
    'l2EpsilonInsLoss',
    'l2HingeLoss',
    'l2MarginLoss',
    'listCustomScalarOperators',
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
    'removeScalarOperator',
    'rotateTree',
    'scalarDerivative',
    'scalarOperatorSet',
    'scalarToNode',
    'scalarToTex',
    'scoreFront',
    'searchScalars',
    'searchTypedScalars',
    'selectFrontModel',
    'selectKFeatures',
    'sigmoidLoss',
    'simplifyConstants',
    'simplifyScalar',
    'smoothedL1HingeLoss',
    'solveParameterDimensions',
    'swapOperands',
    'templateSpec',
    'weightedMutation',
    'worksheet',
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
    'atan2xy',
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
    'DivisorSigma',
    'Fibonorial',
    'FrobeniusSolve',
    'HyperHarmonicNumber',
    'KnapsackSolve',
    'MultipleHarmonicNumber',
    'bernoulliNumbers',
    'blank',
    'blankNullSequence',
    'blankSequence',
    'factorInteger',
    'gcd',
    'isPatternWildcard',
    'lyonsGroupLy',
    'majority',
    'mathieuGroupM11',
    'mathieuGroupM12',
    'mathieuGroupM22',
    'mathieuGroupM23',
    'mathieuGroupM24',
    'mcLaughlinGroupMcL',
    'memberQ',
    'monsterGroupM',
    'noneMatch',
    'notElement',
    'oNanGroupON',
    'permutationCyclesQ',
    'permutationGroup',
    'permutationLength',
    'permutationList',
    'permutationListQ',
    'permutationMax',
    'permutationMin',
    'permutationOrder',
    'permutationPower',
    'permutationProduct',
    'permutationReplace',
    'permutationSupport',
    'proofObject',
    'replaceList',
    'rightCosetRepresentative',
    'rudvalisGroupRu',
    'satisfiabilityCount',
    'satisfiabilityInstances',
    'subsetCases',
    'subsetCount',
    'subsetPosition',
    'subsetQ',
    'subsetReplace',
    'suzukiGroupSuz',
    'symmetricDifference',
    'symmetricGroup',
    'thompsonGroupTh',
    'titsGroupT',
    'turingMachine',
    'turingMachineRules',
    'unateQ',
    'uniqueElements',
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
    'contourIntegrate',
    'expand',
    'factor',
    'functionPoles',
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
  'Control Systems': [
    'AffineStateSpaceModel',
    'DelayStateSpaceModel',
    'DescriptorStateSpaceModel',
    'DiscreteInputOutputModel',
    'ExtendedKalmanFilter',
    'FrequencyResponseDataModel',
    'NonlinearStateSpaceModel',
    'ParticleFilter',
    'PidController',
    'UnscentedKalmanFilter',
    'absorbDelay',
    'affineStateSpaceModel',
    'appendSystems',
    'asymptoticOutputTracker',
    'augstate',
    'balreal',
    'balred',
    'bdschur',
    'c2d',
    'canon',
    'carlemanLinearize',
    'compreal',
    'controlFreqs',
    'controllabilityGramian',
    'controllableDecomposition',
    'controllableModelQ',
    'covar',
    'ctrbf',
    'd2c',
    'd2d',
    'db2mag',
    'delayss',
    'descriptorStateSpace',
    'discreteInputOutputModel',
    'discreteLQEstimatorGains',
    'discreteLQRegulatorGains',
    'dlyapchol',
    'drss',
    'dsort',
    'dss',
    'dss2ss',
    'dssdata',
    'dualSystemsModel',
    'esort',
    'estim',
    'estimatorGains',
    'estimatorRegulator',
    'evalfr',
    'extendedKalmanFilter',
    'feedbackLinearize',
    'feedbackSector',
    'filt',
    'frd',
    'frdata',
    'freqs',
    'freqsep',
    'fullInformationOutputRegulator',
    'gainMargins',
    'gainPhaseMargins',
    'gcare',
    'gdare',
    'gensig',
    'getPassiveIndex',
    'getPeakGain',
    'gram',
    'hsvd',
    'icare',
    'idare',
    'imp2exp',
    'inputOutputResponse',
    'internallyBalancedDecomposition',
    'isPassive',
    'isStableSystem',
    'isproper',
    'jordanModelDecomposition',
    'kalman',
    'kalmd',
    'kroneckerModelDecomposition',
    'lft',
    'lqEstimatorGains',
    'lqOutputRegulatorGains',
    'lqRegulatorTrain',
    'lqg',
    'lqgRegulator',
    'lqgreg',
    'lqgtrack',
    'lqi',
    'lqrd',
    'lqry',
    'lyapchol',
    'mag2db',
    'minimalStateSpaceModel',
    'minreal',
    'modalreal',
    'modalsep',
    'modred',
    'modsep',
    'nichols',
    'nicholsGridLines',
    'nonlinearStateSpaceModel',
    'nyquist',
    'nyquistGridLines',
    'observabilityGramian',
    'observableDecomposition',
    'observableModelQ',
    'obsvf',
    'outputControllabilityMatrix',
    'outputControllableModelQ',
    'pade',
    'parallel',
    'particleFilter',
    'phaseMargins',
    'pid',
    'pid2',
    'piddata',
    'pidstd',
    'pidstd2',
    'pidstddata',
    'pidtune',
    'prescale',
    'reg',
    'rss',
    'sigma',
    'sminreal',
    'smithDelayCompensator',
    'spectralfact',
    'ss2ss',
    'ssdata',
    'stabilityMargins',
    'stabsep',
    'stateOutputEstimator',
    'stateSpaceTransform',
    'stateTransformationLinearize',
    'step',
    'systemBandwidth',
    'systemsConnectionsModel',
    'systemsModelDelay',
    'systemsModelDelayApproximate',
    'systemsModelDelete',
    'systemsModelExtract',
    'systemsModelLinearity',
    'systemsModelMerge',
    'systemsModelParallelConnect',
    'systemsModelStateFeedbackConnect',
    'systemsModelVectorRelativeOrders',
    'tfdata',
    'thiran',
    'toContinuousTimeModel',
    'totaldelay',
    'tzero',
    'unscentedKalmanFilter',
    'xperm',
    'zpkdata',
  ],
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
 *  `domains` (optional) = {order, map} to group callable functions by domain.
 *  `inventory` (functions reference doc only) adds the per-export classification,
 *  surface and signature columns, the inventory summary and the gap section. */
function buildIndexBlock(mod, pkg, domains, inventory = null) {
  const layers = pkg === 'functions' ? functionLayers() : null;
  const inventoryByName = inventory
    ? new Map(
        (inventory.records ?? []).filter((r) => r.surfaces?.functionsExport).map((r) => [r.name, r])
      )
    : null;
  const recordFor = (name) => {
    const record = inventoryByName?.get(name);
    if (inventory && !record) {
      throw new Error(
        `function-inventory.json has no functions export \`${name}\`; run \`bun run docs:deps\`.`
      );
    }
    return record;
  };
  /** Render names as a Markdown table when the inventory is supplied. */
  const inventoryTable = (names, withLayer) => {
    const headers = withLayer
      ? ['Name', 'Layer', 'Classification', 'Surfaces', 'First signature']
      : ['Name', 'Classification', 'Surfaces', 'First signature'];
    const rows = fmt(names).map((name) => {
      const record = recordFor(name);
      const cells = [`\`${name}\``];
      if (withLayer) {
        const layer = layers?.get(name);
        if (layers && !layer) throw new Error('No functions barrel for ' + name);
        cells.push(escapeMarkdownTableCell(layer ?? ''));
      }
      cells.push(
        formatInventoryClassification(record),
        formatInventorySurfaces(record?.surfaces),
        formatInventorySignature(record, mod)
      );
      return cells;
    });
    return renderMarkdownTable(headers, rows);
  };
  const functions = (names) => {
    if (inventory) return inventoryTable(names, true);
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
  out += `> \`@danielsimonjr/mathts-${pkg}\` (${total} exports).\n`;
  if (inventory) {
    out += `> Inventory: ${formatInventorySummary(inventory.summary)}\n`;
  }
  out += '\n';

  if (byCategory.size) {
    out += `### Functions by category\n\n`;
    // Domain order follows the reference doc's sections (pedagogical); the typed
    // fallback is alphabetical. `OTHER` (should be empty) always sorts last.
    const cats = useDomains
      ? [...domains.order, OTHER].filter((c) => byCategory.has(c))
      : [...byCategory.keys()].sort();
    for (const cat of cats) {
      const body = functions(byCategory.get(cat));
      out += inventory
        ? `**${cat}** (${byCategory.get(cat).length}):\n\n${body}\n\n`
        : `**${cat}** (${byCategory.get(cat).length}):\n${body}\n\n`;
    }
    if (uncategorizedFns.length) {
      const body = inventory ? inventoryTable(uncategorizedFns, true) : code(uncategorizedFns);
      out += inventory
        ? `**Factory / uncategorized** (${uncategorizedFns.length}):\n\n${body}\n\n`
        : `**Factory / uncategorized** (${uncategorizedFns.length}):\n${body}\n\n`;
    }
  } else if (uncategorizedFns.length) {
    out += `### Functions (${uncategorizedFns.length})\n\n${
      inventory ? inventoryTable(uncategorizedFns, true) : code(uncategorizedFns)
    }\n\n`;
  }
  if (constants.length) {
    out += `### Constants & values (${constants.length})\n\n${
      inventory ? inventoryTable(constants, false) : code(constants)
    }\n\n`;
  }
  if (classes.length) {
    out += `### Classes & types (${classes.length})\n\n${
      inventory ? inventoryTable(classes, false) : code(classes)
    }\n\n`;
  }
  if (CATEGORY_NS.length) {
    out += `### Namespace aggregates (${CATEGORY_NS.length})\n\n`;
    out += `Per-category objects bundling the functions above.\n\n${
      inventory ? inventoryTable(CATEGORY_NS, false) : code(CATEGORY_NS)
    }\n\n`;
  }
  if (inventory) out += buildInventoryGapSection(inventory.gaps);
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
  // The per-function inventory is committed, so a missing or stale one is a real
  // error: the functions reference must not silently lose its classification,
  // surface and signature columns. Regenerate it with `bun run docs:deps`.
  let functionInventory;
  try {
    functionInventory = JSON.parse(readFileSync(INVENTORY_PATH, 'utf8'));
  } catch (err) {
    console.error(
      `Cannot read ${INVENTORY_PATH}: ${err.message}\n` +
        'Run `bun run docs:deps` to regenerate the function inventory.'
    );
    process.exit(1);
  }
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
    if (t.pkg === 'functions') {
      functionsSurface = Object.keys(mod);
      const missing = missingInventoryExports(functionInventory, functionsSurface);
      if (missing.length) {
        const shown = missing.slice(0, 30).join(', ');
        console.error(
          `docs/Architecture/function-inventory.json is STALE: ${missing.length} functions ` +
            `export(s) are missing: ${shown}${missing.length > 30 ? ', ...' : ''}\n` +
            'Run `bun run docs:deps` to regenerate the function inventory.'
        );
        process.exit(1);
      }
    }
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
    // Only the canonical functions reference carries the inventory columns. The
    // API mirror stays a compact name list.
    const refBlock = t.refDoc
      ? buildIndexBlock(mod, t.pkg, domains, t.pkg === 'functions' ? functionInventory : null).block
      : null;
    const docPaths = [t.refDoc, t.apiDoc].filter(Boolean);
    let mdForHtml = null;
    const pages = new Map();
    for (const rel of docPaths) {
      const file = resolve(REPO, rel);
      const prev = readFileSync(file, 'utf8');
      // The curated "Coverage" paragraph of the reference doc quotes the export
      // count in prose; rewrite it from `total` so it cannot drift from the index.
      let next = spliceIndex(prev, rel === t.refDoc && refBlock ? refBlock : block).replace(
        /(\[export index\]\(#complete-export-index\) below lists \*\*)\d+(\*\* exports)/,
        `$1${total}$2`
      );
      if (rel === t.refDoc) {
        const root = dirname(file);
        for (const path of listFunctionPages()) {
          const key = 'functions/' + path;
          pages.set(key, norm(readFileSync(join(root, key), 'utf8')));
        }
        const navigation = referenceNavigation(next, pages);
        next = navigation.markdown;
        for (const [key, text] of navigation.guides) {
          const guide = join(root, key);
          jobs.push({
            file: guide,
            prev: existsSync(guide) ? readFileSync(guide, 'utf8') : '',
            next: text,
            label: key,
            isMd: true,
          });
          pages.set(key, text);
        }
      }
      jobs.push({ file, prev, next, label: `${rel} export index (${total} exports)`, isMd: true });
      if (rel === t.refDoc) mdForHtml = next;
    }
    if (t.html && mdForHtml) {
      const file = resolve(REPO, t.html);
      const prev = readFileSync(file, 'utf8');
      jobs.push({
        file,
        prev,
        next: embedReferencePages(embedMarkdown(prev, mdForHtml), pages),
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
    reconcile = {
      skipped: false,
      orphans: missingSourceExports(functionsSurface, surfaces),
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
    mkdirSync(dirname(j.file), { recursive: true });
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
