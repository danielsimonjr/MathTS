import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  isCompatBundleBudgetFollowup,
  isCompatSourceOnlyChange,
  isCompatTestOnlyChange,
  isDocsOnlyChange,
  isDocsOnlyPath,
  isInertPath,
  isNonCodeChange,
  needsDocsGates,
} from '../ci/classify-pr-changes.mjs';

test('markdown anywhere is documentation', () => {
  assert.equal(isDocsOnlyPath('README.md'), true);
  assert.equal(isDocsOnlyPath('CHANGELOG.md'), true);
  assert.equal(isDocsOnlyPath('.github/PULL_REQUEST_TEMPLATE.md'), true);
  assert.equal(isDocsOnlyPath('core/README.md'), true);
});

test('docs tree markdown is documentation, but code, data files and changesets are not', () => {
  assert.equal(isDocsOnlyPath('docs/Architecture/OVERVIEW.md'), true);
  assert.equal(isDocsOnlyPath('docs/benchmarks/wasm-public-call.json'), false);
  assert.equal(isDocsOnlyPath('docs/diagram.png'), false);
  assert.equal(isDocsOnlyPath('docs/guide.mdx'), false);
  assert.equal(isDocsOnlyPath('.changeset/brave-lions.md'), false);
});

test('non-markdown documentation assets under docs/ are documentation', () => {
  for (const path of [
    'docs/reference/functions.html',
    'docs/Architecture/Workbook/mathts-architecture.mermaid',
    'docs/Architecture/Workbook/package.json.txt',
    'docs/Architecture/Workbook/schwarzschild_example.mtsw',
    'docs/reports/2026-11-25-six-system-parity/data/pass1-gaps.csv',
    'docs/reports/2026-12-01-native-collection-coverage/fixture-results.tsv',
  ]) {
    assert.equal(isDocsOnlyPath(path), true, path);
  }
  assert.equal(
    isDocsOnlyChange([
      'docs/api/functions.md',
      'docs/reference/functions.html',
      'changelog-fragments/docs.md',
    ]),
    true
  );
  assert.equal(isNonCodeChange(['docs/reference/functions.html', '.gitignore']), true);
  assert.equal(needsDocsGates(['docs/reference/functions.html']), true);
});

test('documentation assets outside docs/, and code or data under docs/, are not documentation', () => {
  for (const path of [
    'examples/lightspeed.html',
    'examples/lightspeed.mtsw',
    'tools/benchmark/gpu/bench-3way.html',
    'docs/Architecture/duplicate-baseline.json',
    'docs/Architecture/functions-layers-baseline.json',
    'docs/Architecture/Workbook/tsconfig.json',
    'docs/benchmarks/wasm-public-call.json',
    'docs/superpowers/optimization/build-inventory.mjs',
    'docs/reports/2026-12-01-native-collection-coverage/inventory.mjs',
  ]) {
    assert.equal(isDocsOnlyPath(path), false, path);
  }
  assert.equal(isDocsOnlyChange(['docs/reference/functions.html', 'functions/src/a.ts']), false);
  assert.equal(
    isDocsOnlyChange(['docs/reference/functions.html', 'tools/generate-functions-reference.mjs']),
    false
  );
  assert.equal(isDocsOnlyChange(['docs/reference/functions.html', '.changeset/patch.md']), false);
});

test('non-markdown license files are not documentation-only', () => {
  assert.equal(isDocsOnlyPath('LICENSE'), false);
  assert.equal(isDocsOnlyPath('packages/foo/LICENSE.txt'), false);
  assert.equal(isDocsOnlyPath('LICENSE.md'), true);
});

test('code and workflow paths are not documentation', () => {
  for (const path of [
    '',
    'core/src/index.ts',
    'functions/tests/foo.test.ts',
    'tools/test/ci-step.mjs',
    'tools/ci/classify-pr-changes.mjs',
    'tools/ci/README.md',
    '.github/workflows/ci.yml',
    '.github/workflows/README.md',
    'package.json',
    'bun.lock',
    'tsconfig.base.json',
    'assembly/src/index.ts',
    'tools/test/export-lock.json',
    'tools/test/bundle-budget.json',
    'vitest.config.ts',
  ]) {
    assert.equal(isDocsOnlyPath(path), false, path);
  }
});

test('mixed diffs are not docs-only', () => {
  assert.equal(isDocsOnlyChange(['README.md', 'core/src/a.ts']), false);
  assert.equal(isDocsOnlyChange(['docs/foo.md', 'package.json']), false);
  assert.equal(isDocsOnlyChange(['docs/foo.md', '.changeset/patch.md']), false);
});

test('markdown-only diffs are docs-only', () => {
  assert.equal(isDocsOnlyChange(['README.md', 'CHANGELOG.md', 'docs/foo.md']), true);
});

test('empty diff is not docs-only', () => {
  assert.equal(isDocsOnlyChange([]), false);
});

test('only compat test files and accompanying changelog fragments skip benchmarks', () => {
  const compatTest = 'compat/tests/factories/bundle-and-shims/bundled-export-metadata.test.ts';
  const fragment = 'changelog-fragments/compat-oracle.md';
  assert.equal(isCompatTestOnlyChange([compatTest]), true);
  assert.equal(isCompatTestOnlyChange([compatTest, fragment]), true);
  assert.equal(isCompatTestOnlyChange([fragment]), false);
  assert.equal(isCompatTestOnlyChange([]), false);
  for (const file of [
    'compat/tests/parity/oracle-harness/sweep.ts',
    'compat/tests/parity/snapshot.json',
    'compat/src/index.ts',
    'compat/package.json',
    'compat/vitest.config.ts',
    'functions/tests/math.test.ts',
    'tools/test/run-wall-clock-gates.mjs',
    '.github/workflows/ci.yml',
    'bun.lock',
  ]) {
    assert.equal(isCompatTestOnlyChange([compatTest, file]), false, file);
  }
});

test('only shim source changes bypass the native base-against-head comparison', () => {
  const source = 'compat/src/instance/instance-core.ts';
  const testCase =
    'compat/tests/bignumber/trig-and-functions/bignumber-atan2-finite-rounding.test.ts';
  const changeset = '.changeset/compat-atan2.md';
  const fragment = 'changelog-fragments/compat-atan2.md';
  assert.equal(isCompatSourceOnlyChange([source, testCase, changeset, fragment]), true);
  assert.equal(isCompatSourceOnlyChange([testCase, changeset, fragment]), false);
  assert.equal(isCompatSourceOnlyChange([]), false);
  assert.equal(
    isCompatSourceOnlyChange([
      source,
      'compat/tests/types/collection-type-consumer.mts',
      'compat/tests/expression/parse-and-evaluate/expression-type-consumer.mts',
      changeset,
      fragment,
    ]),
    true
  );
  for (const path of [
    'assembly/src/exports.ts',
    'core/src/types/bignumber/bignumber.ts',
    'core/src/decimal/engine/decimal-sum.ts',
    'functions/src/shared/limits.ts',
    'matrix/src/index.ts',
    'compat/package.json',
    'compat/tsdown.config.ts',
    'compat/tests/test-module.mts',
    'functions/tests/collection-type-consumer.mts',
    'tools/test/consumer-typecheck.mjs',
    'tools/benchmark/ab/cases/decomp.mjs',
    '.github/workflows/ci.yml',
    'bun.lock',
  ]) {
    assert.equal(isCompatSourceOnlyChange([source, path]), false, path);
  }
});

test('only compatibility code and its own byte ceiling qualify for focused CI', () => {
  const compatEntry = 'compat/dist/index.js';
  const budget = 'tools/test/bundle-budget.json';
  const paths = [
    'compat/src/example.ts',
    'compat/tests/example.test.ts',
    budget,
    'changelog-fragments/example.md',
  ];
  const before = { files: { [compatEntry]: 800, 'core/dist/index.js': 400 }, bundles: {} };
  const after = { ...before, files: { ...before.files, [compatEntry]: 900 } };

  assert.equal(isCompatBundleBudgetFollowup(paths, before, after), true);
  assert.equal(isCompatBundleBudgetFollowup(paths, before, before), false);
  assert.equal(isCompatBundleBudgetFollowup([budget], before, after), false);
  assert.equal(isCompatBundleBudgetFollowup(paths.slice(0, 2), before, after), false);
  for (const extra of [
    'core/src/example.ts',
    'tools/test/example.mjs',
    '.github/workflows/example.yml',
  ]) {
    assert.equal(isCompatBundleBudgetFollowup([...paths, extra], before, after), false, extra);
  }
  assert.equal(
    isCompatBundleBudgetFollowup(paths, before, {
      ...after,
      files: { ...after.files, 'core/dist/index.js': 500 },
    }),
    false
  );
  assert.equal(
    isCompatBundleBudgetFollowup(paths, before, { ...after, bundles: { entry: 100 } }),
    false
  );
  assert.equal(isCompatBundleBudgetFollowup(paths, before, { ...after, files: {} }), false);
  assert.equal(isCompatBundleBudgetFollowup(paths, null, after), false);
});

test('inert repository metadata is non-code', () => {
  for (const path of [
    '.claude/settings.json',
    '.claude/output-styles/terse.md',
    '.vscode/settings.json',
    '.gitignore',
    '.gitattributes',
    '.editorconfig',
    '.dropboxignore',
    'LICENSE',
    'CODEOWNERS',
  ]) {
    assert.equal(isInertPath(path), true, path);
  }
  for (const path of [
    '',
    'core/src/index.ts',
    'core/.gitignore',
    'functions/tests/a.test.ts',
    '.github/workflows/ci.yml',
    '.oxlintrc.json',
    '.prettierrc',
    '.prettierignore',
    '.husky/pre-commit',
    'package.json',
    'bun.lock',
    'tools/ci/classify-pr-changes.mjs',
  ]) {
    assert.equal(isInertPath(path), false, path);
  }
});

test('a diff of docs and inert metadata is non-code; any code path makes it code', () => {
  assert.equal(isNonCodeChange(['.claude/settings.json', '.gitignore']), true);
  assert.equal(isNonCodeChange(['README.md', '.claude/settings.json']), true);
  assert.equal(isNonCodeChange(['README.md']), true);
  assert.equal(isNonCodeChange(['.gitignore', 'core/src/index.ts']), false);
  assert.equal(isNonCodeChange(['.gitignore', 'core/tests/a.test.ts']), false);
  assert.equal(isNonCodeChange(['.gitignore', '.changeset/brave-lions.md']), false);
  assert.equal(isNonCodeChange([]), false);
});

test('the docs gates run only for non-code diffs that change test-read Markdown', () => {
  assert.equal(needsDocsGates(['README.md', '.gitignore']), true);
  assert.equal(needsDocsGates(['docs/api/core.md']), true);
  assert.equal(needsDocsGates(['.claude/settings.json', 'changelog-fragments/x.md']), false);
  assert.equal(needsDocsGates(['changelog-fragments/x.md']), false);
  assert.equal(needsDocsGates(['.gitignore']), false);
  assert.equal(needsDocsGates(['README.md', 'core/src/index.ts']), false);
});

test('the function-pages tooling counts as documentation', () => {
  for (const path of [
    'tools/function-pages/generate-function-pages.mjs',
    'tools/function-pages/generate-function-pages.test.mjs',
    'tools/function-pages/doctest-function-pages.test.mjs',
    'tools/test/layout-allowlist.json',
  ]) {
    assert.equal(isDocsOnlyPath(path), true, path);
  }
  assert.equal(
    isDocsOnlyChange([
      'docs/api/functions.md',
      'tools/function-pages/generate-function-pages.mjs',
      'tools/function-pages/doctest-function-pages.test.mjs',
      'tools/test/layout-allowlist.json',
      'changelog-fragments/ci.md',
    ]),
    true
  );
  assert.equal(isNonCodeChange(['tools/function-pages/generate-function-pages.mjs']), true);
  assert.equal(
    needsDocsGates(['tools/function-pages/generate-function-pages.mjs', '.gitignore']),
    true
  );
});

test('one code path beside the function-pages tooling makes the pull request code', () => {
  const docs = [
    'docs/api/functions.md',
    'tools/function-pages/generate-function-pages.mjs',
    'tools/test/layout-allowlist.json',
    'changelog-fragments/ci.md',
  ];
  for (const extra of [
    'tools/test/other.mjs',
    'tools/ci/x.mjs',
    '.github/workflows/ci.yml',
    'package.json',
    'bun.lock',
    'functions/src/x.ts',
  ]) {
    assert.equal(isNonCodeChange([...docs, extra]), false, `${extra} must keep the full suite`);
    assert.equal(isDocsOnlyChange([...docs, extra]), false, extra);
  }
  // The allowlist is matched as an exact file, not a prefix under tools/test/.
  assert.equal(
    isNonCodeChange([...docs, 'tools/test/layout-allowlist.json.bak']),
    false,
    'paths past the allowlist file stay code'
  );
});

test('a non-pull_request event never classifies as non-code', async () => {
  const script = fileURLToPath(new URL('../ci/classify-pr-changes.mjs', import.meta.url));
  const result = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {
      env: { ...process.env, GITHUB_EVENT_NAME: 'push', CHANGED_FILES: '' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    child.stdin.end(
      ['docs/api/functions.md', 'tools/function-pages/generate-function-pages.mjs'].join('\n')
    );
  });
  assert.equal(result.code, 0, result.stderr);
  assert.equal(
    result.stdout,
    'docs_only=false\nnon_code=false\ndocs_gates=false\ncompat_test_only=false\ncompat_source_only=false\n'
  );
});

test('a changed-path list larger than the pipe buffer is read from stdin without EAGAIN', async () => {
  const script = fileURLToPath(new URL('../ci/classify-pr-changes.mjs', import.meta.url));
  const docs = [];
  for (let i = 0; Buffer.byteLength(docs.join('\n')) < 120 * 1024; i++) {
    docs.push('changelog-fragments/2026-12-20-release-note-' + String(i).padStart(5, '0') + '.md');
  }
  const cases = [
    {
      paths: docs,
      expected:
        'docs_only=true\nnon_code=true\ndocs_gates=false\ncompat_test_only=false\ncompat_source_only=false\n',
    },
    {
      paths: [...docs, 'core/src/index.ts'],
      expected:
        'docs_only=false\nnon_code=false\ndocs_gates=false\ncompat_test_only=false\ncompat_source_only=false\n',
    },
  ];
  // The relay writes the whole list to its stdout, a real OS pipe read by the classifier,
  // the same way the detect-changes action pipes the git diff output into the classifier.
  // A pipe from the test runner's own child.stdin does not reproduce the EAGAIN that a
  // filled pipe causes.
  const relay =
    "const fs = require('node:fs'); const chunks = []; const buf = Buffer.alloc(65536); " +
    'let n; while ((n = fs.readSync(0, buf, 0, buf.length, null)) > 0) chunks.push(Buffer.from(buf.subarray(0, n))); ' +
    'fs.writeSync(1, Buffer.concat(chunks));';
  for (const { paths, expected } of cases) {
    const input = paths.join('\n') + '\n';
    assert.ok(Buffer.byteLength(input) > 100 * 1024, 'payload exceeds 100 KiB');
    for (let run = 0; run < 20; run++) {
      const result = await new Promise((resolve, reject) => {
        const child = spawn('bash', ['-c', 'node -e "$0" | node "$1"', relay, script], {
          env: { ...process.env, GITHUB_EVENT_NAME: 'pull_request', CHANGED_FILES: '' },
          stdio: ['pipe', 'pipe', 'pipe'],
        });
        let stdout = '';
        let stderr = '';
        child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
        child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
        child.on('error', reject);
        child.on('close', (code) => resolve({ code, stdout, stderr }));
        child.stdin.on('error', () => {});
        child.stdin.end(input);
      });
      assert.equal(result.stderr.includes('EAGAIN'), false, result.stderr);
      assert.equal(result.code, 0, 'run ' + run + ': ' + result.stderr);
      assert.equal(result.stdout, expected, 'run ' + run);
    }
  }
});
