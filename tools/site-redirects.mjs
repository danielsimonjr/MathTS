/**
 * Keep the previous function, export and package URLs working after the move
 * to reference/exports. Older bucket links also go straight to the final page.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Former bucket -> space-separated page stems, from gh-pages at 9b75d560.
const formerBuckets = {
  'core/numeric/a-s':
    'accuracy chop digits inexactNumberQ numeratorDenominator precision realExponent realValuedNumberQ setAccuracy setPrecision',
  'core/types/a-l':
    'Around AroundReplace CurrencyConvert IndependentPhysicalQuantity IndependentUnitDimension InflationAdjust checkUnits constantPrecision constantUnit convert_temperature evaluateWithUnits findConstant findUnits getExchangeRates getUnitDef getUnitSystem isAround isCurrencyAmount isIndependentPhysicalQuantity isIndependentUnitDimension isMixedMagnitude isQuantityArray isQuantityVariable isVectorAround lambda2nu',
  'core/types/m-s':
    'MeanAround MixedMagnitude NondimensionalizationTransform Quantity QuantityArray QuantityMagnitude QuantityUnit QuantityVariable QuantityVariableCanonicalUnit QuantityVariableDimensions QuantityVariableIdentifier QuantityVariablePhysicalQuantity money newUnitSystem nu2lambda prepareUnitAxis removeUnit removeUnitSystem resetExchangeRates separateUnits setExchangeRates setUnitSystem symbolicUnits',
  'core/types/t-v':
    'TargetUnits UnitaryMatrix UnitaryMatrixQ VectorAround toSI toUnitSystem unitInfo unitSystems value',
  'expression/scalar-tree/d-r':
    'defineScalarOperator getScalarBinaryOperator getScalarNaryOperator getScalarOperator getScalarUnaryOperator hasScalarBinaryOperator hasScalarNaryOperator hasScalarUnaryOperator isCustomScalarOperator listCustomScalarOperators removeScalarOperator',
  'functions/image/i-1': 'imageDistance imageEffect',
  'functions/image/i-2': 'imageSkeleton imageStitch imageSubtract',
  'functions/image/i-3': 'imdilate imdivide imerode imextendedmax',
  'functions/image/i-4': 'imopen impyramid imreconstruct imreducehaze',
  'functions/numeric/c-1': 'cubature cumulativeSimpson',
  'functions/numeric/f-1': 'fmincon',
  'matrix/(root)/d': 'diagonal',
  'matrix/operations/c-1': 'condi',
  'matrix/operations/e-f':
    'EigenvalueDecomposition FrobeniusDecomposition FrobeniusReduce eigBanded eigBatched eigh eighTridiagonal eigsK eigsSparse eigvals eigvalsBanded eigvalsh eigvalshTridiagonal equilibrate etree expmCond expmFrechet expmMultiply expmv factorized fiedlerCompanion fiedler_companion funmMultiplyKrylov',
  'matrix/operations/g-i':
    'GaborMatrix GaussianMatrix HermiteDecomposition HermiteReduce HermitianMatrix HermitianMatrixQ IndefiniteMatrixQ Indexed gallery gcrotmk gsvd innerProduct invBatched invpascal isLinearOperator isNonThreadable isSptriangular isbanded isdiag ishermitian issymmetric istril istriu',
  'matrix/operations/j-l':
    'JordanDecomposition JordanMatrix JordanReduce LDLDecomposition LowerTriangularMatrix LowerTriangularMatrixQ jordanDecomposition-2 lgmres lobpcg lscov lsmr lsqminnorm lsqr lstsq lstsqFull luFactor lu_factor',
  'matrix/operations/m-n':
    'Matrices MatrixSymbol Minors NegativeDefiniteMatrixQ NegativeSemidefiniteMatrixQ NonThreadable NormalMatrixQ magic matmulBatched matmulToeplitz matrixBalance matrixNorm matrix_norm matvec minors-2 multiDot nnz nonzeros norm1 norme normest normi',
  'matrix/operations/o':
    'OrderedSchurDecomposition OrthogonalMatrix OrthogonalMatrixQ onenormest ordeig ordqz ordschur orthogonalProcrustes outer2d',
  'matrix/operations/s-2': 'svdappend svdsketch',
  'matrix/types/i-t': 'issparse isspmatrix tobsr tocoo tocsc tocsr todia todok tolil',
  'statistics/descriptive-measures/a-c':
    'AugmentedSymmetricPolynomial BiweightLocation BiweightMidvariance ContraharmonicMean Counts Cumulant accumarray acf allbetween anymissing bayes_mvs binned_statistic binned_statistic_2d binned_statistic_dd bounds boxcox boxcox_llf boxcox_normmax boxcox_normplot boxplot boxplotgraph clamp cumfreq',
  'statistics/parallel-summaries/m-q':
    'maxSelect medianSelect minSelect parallelKendallTau parallelStatCorr parallelStatCumsum parallelStatDistance parallelStatHistogram parallelStatMAD parallelStatMax parallelStatMean parallelStatMeanAD parallelStatMedian parallelStatMin parallelStatMinMax parallelStatMode parallelStatNorm parallelStatPercentile parallelStatProd parallelStatQuantile parallelStatStd parallelStatSum parallelStatVariance parallelTheilSen quickSelect',
  'statistics/probability-laws/b-l': 'beta digamma lgamma',
};

const reference = 'reference/exports';
const legacyReference = 'reference/functions';

// The previous site published separate pages for aliases, instances and reexports.
// Keep these addresses even if a package eventually stops exposing an alias.
export const formerSymbols = JSON.parse(
  readFileSync(new URL('./reference-redirects.json', import.meta.url), 'utf8')
);

/** The previous reference had a separate detail directory and two longer category paths. */
function legacyPage(path) {
  const parts = path.split('/');
  if (parts.length === 2) return `${parts[0]}/exports/${parts[1]}`;
  if (parts[0] === 'typed-function') return `packages/${path}`;
  return path.replace(/^statistics\/distribution\//, 'statistics/distribution-api/');
}

/** Write relative redirects after the canonical site is built. Never replace a real page. */
export function writeSiteRedirects(root) {
  const redirects = new Map();
  const moved = new Map();
  for (const [from, to] of Object.entries(formerSymbols)) {
    for (const path of [from, to]) {
      if (!/^(?:[A-Za-z0-9_()-]+\/){1,3}[A-Za-z0-9_-]+$/.test(path)) {
        throw new Error(`Invalid reference path: ${path}`);
      }
    }
    moved.set(`${reference}/${from}.html`, `${reference}/${to}.html`);
  }
  function redirect(from, destination) {
    const to = moved.get(destination) ?? destination;
    if (existsSync(join(root, from))) return;
    if (!to || !existsSync(join(root, to))) throw new Error(`No published target for ${from}`);
    const href = posix.relative(posix.dirname(from), to);
    // The deepest legacy URL is packages/typed-function/(root)/b-p/ under functions/.
    if (!/^(?:\.\.\/){0,5}(?:[A-Za-z0-9_()-]+\/){0,4}[A-Za-z0-9_-]+\.html$/.test(href)) {
      throw new Error(`Invalid redirect from ${from} to ${href}`);
    }
    mkdirSync(join(root, posix.dirname(from)), { recursive: true });
    // Preserve deep links to function cards, including the former statistics package.
    writeFileSync(
      join(root, from),
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Page moved | MathTS</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${href}">
<script>location.replace("${href}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=${href}"></noscript>
</head><body><p>This page has moved. <a href="${href}">Continue to ${posix.basename(to, '.html')}</a>.</p></body></html>
`,
      { flag: 'wx' }
    );
    redirects.set(from, to);
  }

  // Identify the same page within the same category, even if buckets change again.
  const destinations = new Map();
  for (const file of readdirSync(join(root, reference), { recursive: true })) {
    const path = file.replaceAll('\\', '/');
    if (!path.endsWith('.html')) continue;
    const target = posix.join(reference, path);
    redirect(posix.join(legacyReference, legacyPage(path)), target);
    const key = posix.join(posix.dirname(posix.dirname(path)), posix.basename(path));
    destinations.set(key, destinations.has(key) ? null : target);
  }
  // Both the current export path and the older functions path go directly to
  // the surviving symbol. Remember the old bucket for still earlier bookmarks.
  for (const [from, to] of moved) {
    if (moved.has(to)) throw new Error(`Redirect chain at ${from}`);
    if (
      existsSync(join(root, from)) &&
      !readFileSync(join(root, from), 'utf8').includes('<title>Page moved | MathTS</title>')
    ) {
      throw new Error(`Cannot redirect a published page: ${from}`);
    }
    const path = from.slice(reference.length + 1);
    redirect(from, to);
    redirect(posix.join(legacyReference, legacyPage(path)), to);
    destinations.set(posix.join(posix.dirname(posix.dirname(path)), posix.basename(path)), to);
  }
  for (const [bucket, names] of Object.entries(formerBuckets)) {
    for (const name of names.split(' ')) {
      const file = `${name}.html`;
      const key = posix.join(posix.dirname(bucket), file);
      redirect(posix.join(legacyReference, bucket, file), destinations.get(key));
    }
  }
  redirect('functions/statistics-kernels.html', 'functions/statistics.html');
  redirect('functions/parallel-worker.html', 'functions/parallel.html');
  // The other worker helpers already linked to shared function pages.
  for (const stem of [
    'DEFAULT_WORKER_CONFIG',
    'MIN_WORKER_CHUNK',
    'MathWorkerPool',
    'Transfer',
    'initializePool',
    'mathWorkerPool-2',
    'terminatePool',
  ]) {
    redirect(
      `${legacyReference}/parallel-worker/exports/${stem}.html`,
      `${reference}/parallel/${stem}.html`
    );
  }
  return redirects;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Wrote ${writeSiteRedirects('site').size} site redirects.`);
}
