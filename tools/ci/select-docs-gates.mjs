import { isDocsOnlyPath } from './classify-pr-changes.mjs';

// These checkers have their own tests, selected separately by the runner.
// Shared helpers that also feed documentation checks have explicit rules below.
const helpers = new Set([
  'tools/test/async-exports.mjs',
  'tools/test/readme-fences.mjs',
  'tools/test/ci-step.mjs',
  'tools/test/check-bundle-budget.mjs',
  'tools/test/check-cast-budget.mjs',
  'tools/test/check-changelog-fragment.mjs',
  'tools/test/check-code-docs.mjs',
  'tools/test/check-compat-clones.mjs',
  'tools/test/check-coverage-floors.mjs',
  'tools/test/check-export-lock.mjs',
  'tools/test/check-layout.mjs',
  'tools/test/check-runtime-deps.mjs',
  'tools/test/check-skip-budget.mjs',
  'tools/test/check-typecheck-graph.mjs',
  'tools/test/layout-allowlist.json',
  'tools/benchmark/wasm/gen-benchmark-results.mjs',
  'tools/benchmark/sprint-baseline.mjs',
]);

/** Standalone tools whose tests have a different path or file extension. */
export function standaloneTest(path) {
  if (
    /^tools\/benchmark\/ab\/(?:[^/]+\.mjs|cases\/[^/]+\.mjs|allowed-output-changes\.json)$/.test(
      path
    )
  ) {
    return 'tools/test/ab-harness.test.mjs';
  }
  if (
    /^tools\/benchmark\/scalar-search\/(?:bench\.ts|bundle\.mjs|lib\.mjs|pinned-rows\.json|run\.mjs)$/.test(
      path
    )
  ) {
    return 'tools/test/scalar-search-harness.test.mjs';
  }
  const cli =
    /^tools\/(chunking-for-files|compress-for-context)\/(?:\1\.ts|package(?:-lock)?\.json|tsconfig\.json)$/.exec(
      path
    );
  return cli ? `tools/test/${cli[1]}.test.mjs` : null;
}

const readmePath = /^(?:[^/]+\/)?README\.md$/;

function scopeOf(file) {
  if (file.split('/').some((part) => !part || part === '..' || part === '.')) return null;
  if (file.startsWith('tools/workbench/')) return 'workbench';
  if (helpers.has(file) || standaloneTest(file) || /^tools\/test\/[^/]+\.test\.mjs$/.test(file))
    return 'test';
  if (file.startsWith('docs/') && isDocsOnlyPath(file)) return 'docs';
  if (readmePath.test(file)) return 'docs';
  return null;
}

/**
 * Select only within an audited scope. Missing diffs, mixed scopes and unrecognized
 * inputs (including generators) retain the whole manifest. Workbench has a separate
 * build and smoke workflow. The runner adds changed tool tests and lint independently.
 */
export function selectDocsGates(manifest, changed, hasExecutableFence = () => true) {
  const { vitest = [], nodeTest = [], commands = [] } = manifest;
  const full = { vitest, nodeTest, commands };
  if (!changed?.length) return full;
  const paths = changed.map((path) => path.replaceAll('\\', '/').trim());
  // A release note can accompany any scope. Its code fences still count below.
  const inputs = paths.filter((path) => !/^changelog-fragments\/[^/]+\.md$/.test(path));
  const scopes = new Set(inputs.map(scopeOf));
  if (scopes.has(null) || scopes.size > 1) return full;

  const files = new Set(paths);
  const fences = files.has('tools/test/readme-fences.mjs');
  // The statistics README is required to show an awaited shapiroWilkTest call,
  // including when a change deletes its last code fence.
  let samples =
    fences || files.has('tools/test/async-exports.mjs') || files.has('statistics/README.md');
  try {
    samples ||= paths.some((path) => path.endsWith('.md') && hasExecutableFence(path));
  } catch {
    return full;
  }
  const readme = inputs.some((path) => readmePath.test(path));
  // Both indexes, the published pages, the guides and the offline HTML mirror
  // reference each other. Keep their generators together in manifest order.
  const reference = paths.some((path) => /^docs\/(?:api|reference)\//.test(path));
  const stats = reference || files.has('README.md') || files.has('docs/getting-started.md');
  const packaging = 'tests/integration/packaging-and-examples/';
  const rules = new Map([
    ['tests/docs/async-samples.test.ts', samples],
    ['tests/docs/readme-fences.test.ts', readme || fences],
    [packaging + 'examples-smoke.test.ts', files.has('examples/README.md')],
    [packaging + 'dogfood-g27-packaging.test.ts', readme || files.has('tools/test/ci-step.mjs')],
    [packaging + 'export-index-completeness.test.ts', reference],
    ['functions/tests/docs-and-generation/docs-reference-completeness.test.ts', reference],
    ['functions/tests/docs-and-generation/docs-sync.test.ts', reference],
    [
      'functions/tests/algebra/symbolic/docs-partial-derivative-example.test.ts',
      files.has('docs/advanced.md'),
    ],
    ['functions/tests/gpu-kernels/deterministic.test.ts', files.has('docs/determinism.md')],
    ['functions/tests/public-api/return-class-doc-2005.test.ts', files.has('functions/README.md')],
    ['evaluator/tests/dogfood-796.test.ts', files.has('evaluator/README.md')],
    [
      'expression/tests/public-api/dogfood-g20-parser-evaluator.test.ts',
      files.has('expression/README.md'),
    ],
    [
      'functions/tests/factories/dogfood-g22-expression-sandbox.test.ts',
      files.has('expression/README.md'),
    ],
    ['parser/tests/dogfood-715.test.ts', files.has('parser/README.md')],
    ['units/tests/value-contract.test.ts', files.has('units/README.md')],
    // These three suites consume mathjs embedded examples from node_modules.
    ['compat/tests/help/named-docs-values.test.ts', false],
    [
      'compat/tests/parity/surface/full-surface.test.ts#embedded-docs|intentional divergences',
      false,
    ],
    ['compat/tests/parity/adversarial/adversarial-g19.test.ts#F4:', false],
    ['tools/function-pages/doctest-function-pages.test.mjs', reference],
    ['tools/function-pages/generate-function-pages.test.mjs', reference],
    ['tools/test/generate-functions-reference.test.mjs', reference],
    ['tools/test/site-generators.test.mjs', reference],
    ['tools/test/detect-changes-full-suite.test.mjs', false],
    ['tools/test/simplify-rules.test.mjs', files.has('docs/audit/simplify-rules.md')],
    ['tools/test/sync-readme-functions-stats.test.mjs', stats],
    ['node tools/sync-readme-functions-stats.mjs --check', stats],
    ['bun run docs:deps', reference],
    ['node tools/generate-public-api-index.mjs --check', reference],
    ['bun run docs:functions:check', reference],
    ['node tools/function-pages/generate-function-pages.mjs --check', reference],
    ['bunx oxlint --deny-warnings tools/function-pages', reference],
  ]);

  // New gates run until their dependencies have been audited.
  function keep(entry) {
    const key = typeof entry === 'string' ? entry : entry.file + '#' + entry.testNamePattern;
    return files.has(key) || rules.get(key) !== false;
  }
  return {
    vitest: vitest.filter(keep),
    nodeTest: nodeTest.filter(keep),
    commands: commands.filter(keep),
  };
}
