/**
 * Pins the `full-suite-paths` decision of `.github/actions/detect-changes`.
 *
 * The `full_suite` output forces every test file on both Node versions (and the fuller
 * coverage run). Two invariants hold here:
 *
 * 1. The default regex still forces the full suite for every code path it matched
 *    before (any `tools/` path other than the two function-page tooling paths, any
 *    `.github/` path, lockfiles, package.json and the config files).
 * 2. The two function-page tooling paths force it only when the pull request is not
 *    non-code: the tier step drops them from the regex test after the classifier calls
 *    the whole pull request non_code, and leaves them in place otherwise.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isNonCodeChange } from '../ci/classify-pr-changes.mjs';

const action = readFileSync(
  fileURLToPath(new URL('../../.github/actions/detect-changes/action.yml', import.meta.url)),
  'utf8'
);

/** Extracts the `full-suite-paths` default regular expression from the action text. */
function fullSuiteRegex() {
  const match = action.match(/full-suite-paths:\n(?:.*\n)*?\s*default: '([^']+)'/);
  assert.ok(match, 'full-suite-paths default regex not found in action.yml');
  return new RegExp(match[1]);
}

/** Extracts the POSIX class of the function-page paths the tier step may drop. */
function droppedPathsClass() {
  const match = action.match(
    /grep -E -v '\^\(tools\/function-pages\/\|tools\/test\/layout-allowlist\[.\]json\)'/g
  );
  assert.ok(match, 'function-pages exclusion guard not found in the tier step');
  return ['tools/function-pages/', 'tools/test/layout-allowlist.json'];
}

/** Emulates the tier step: drop the tooling lines under the classifier guard, then test. */
function fullSuite(changes, options = {}) {
  const regex = fullSuiteRegex();
  const { classifierSaysNonCode = isNonCodeChange(changes), event = 'pull_request' } = options;
  if (event !== 'pull_request') return true;
  let remainder = changes;
  if (droppedPathsClass().some((p) => changes.some((c) => c.startsWith(p)))) {
    if (classifierSaysNonCode) {
      remainder = changes.filter((c) => !droppedPathsClass().some((p) => c.startsWith(p)));
    }
  }
  return remainder.some((path) => regex.test(path));
}

test('the full-suite regex still forces the full suite for every code path', () => {
  const regex = fullSuiteRegex();
  for (const path of [
    'tools/test/other.mjs',
    'tools/test/ci-step.test.mjs',
    'tools/ci/classify-pr-changes.mjs',
    'tools/test/layout-allowlist.json.bak',
    'tools/test/docs-only-manifest.json',
    '.github/workflows/ci.yml',
    '.github/actions/detect-changes/action.yml',
    'bun.lock',
    'turbo.json',
    'package.json',
    'core/package.json',
    'tsconfig.base.json',
    'core/tsconfig.json',
    'tsdown.config.ts',
    'vitest.config.ts',
    'assembly/src/index.ts',
    'bunfig.toml',
  ]) {
    assert.equal(regex.test(path), true, path);
  }
});

test('documentation paths never force the full suite through the regex', () => {
  const regex = fullSuiteRegex();
  for (const path of [
    'README.md',
    'TODO.md',
    'docs/api/functions.md',
    'docs/reference/functions/trigonometry/sin.md',
    'docs/Architecture/Workbook/example.mtsw',
    'changelog-fragments/2026-12-24-ci-docs-only-fast-path.md',
    '.claude/settings.json',
    '.gitignore',
  ]) {
    assert.equal(regex.test(path), false, path);
  }
});

test('a non-code pull request with function-page tooling does not force the full suite', () => {
  const changes = [
    'docs/api/functions.md',
    'tools/function-pages/generate-function-pages.mjs',
    'tools/function-pages/generate-function-pages.test.mjs',
    'tools/test/layout-allowlist.json',
    'changelog-fragments/ci.md',
    '.gitignore',
  ];
  assert.equal(isNonCodeChange(changes), true, 'classifier must call this non-code');
  assert.equal(fullSuite(changes), false);
  // The same list with the classifier unreachable stays on the full suite (fail closed).
  assert.equal(fullSuite(changes, { classifierSaysNonCode: false }), true);
});

test('a mixed code pull request keeps the full suite', () => {
  for (const extra of [
    'tools/test/other.mjs',
    'tools/ci/x.mjs',
    'package.json',
    'functions/src/x.ts',
  ]) {
    const changes = [
      'docs/api/functions.md',
      'tools/function-pages/generate-function-pages.mjs',
      'tools/function-pages/generate-function-pages.test.mjs',
      'tools/test/layout-allowlist.json',
      'changelog-fragments/ci.md',
      extra,
    ];
    assert.equal(isNonCodeChange(changes), false, extra);
    assert.equal(fullSuite(changes), true, extra);
  }
});

test('a pull request with only function-page tooling drops to the changed tier', () => {
  const changes = [
    'tools/function-pages/generate-function-pages.mjs',
    'tools/function-pages/generate-function-pages.test.mjs',
    'tools/function-pages/doctest-function-pages.test.mjs',
    'tools/test/layout-allowlist.json',
  ];
  assert.equal(isNonCodeChange(changes), true);
  assert.equal(fullSuite(changes), false);
});

test('events that are not pull_request and unreadable diffs stay on the full suite', () => {
  const changes = ['docs/api/functions.md'];
  for (const event of ['push', 'merge_group', 'schedule']) {
    assert.equal(fullSuite(changes, { event }), true, event);
  }
});
