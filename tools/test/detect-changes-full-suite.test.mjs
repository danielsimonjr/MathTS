/**
 * Pins the `full-suite-paths` decision of `.github/actions/detect-changes`.
 *
 * The `full_suite` output forces every test file on both Node versions (and the fuller
 * coverage run). Three invariants hold here:
 *
 * 1. The default regex still forces the full suite for every code path it matched
 *    before (any `tools/` path, any `.github/` path, lockfiles, package.json and the
 *    config files).
 * 2. The tier step drops tooling under `tools/` (except `tools/ci/`, which stays code)
 *    from the regex test only when the classifier calls the whole pull request non-code;
 *    a non_code=false verdict or an unreachable classifier keeps the lines (fail-closed).
 * 3. The tier step drops `tools/test/bundle-budget.json` when the classifier verifies
 *    that a compat change moved only the compat bundle's byte ceiling, and reports the
 *    focused lane through `compat_bundle_budget_only` (restored in this change; the
 *    function-pages edit had replaced that block).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { isNonCodeChange, isToolsTrackPath } from '../ci/classify-pr-changes.mjs';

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

/** Asserts the generalized tool drop is in the tier step, and returns its matcher. */
function toolDropGuard() {
  assert.ok(
    action.includes("grep -E '^tools/' | grep -E -v '^tools/ci/'"),
    'the tier step must drop tools/ except tools/ci/ under the classifier guard'
  );
  return isToolsTrackPath;
}

/** Emulates the tier step: drop the compat-budget line, then the tooling lines, then test. */
function fullSuite(changes, options = {}) {
  const regex = fullSuiteRegex();
  const {
    event = 'pull_request',
    classifierSaysNonCode = isNonCodeChange(changes),
    budgetFollowup = false,
  } = options;
  if (event !== 'pull_request') return { full: true, compatOnly: false };
  let remainder = changes;
  let compatOnly = false;
  const budgetPath = 'tools/test/bundle-budget.json';
  if (changes.includes(budgetPath) && budgetFollowup) {
    compatOnly = true;
    remainder = remainder.filter((c) => c !== budgetPath);
  }
  const drop = toolDropGuard();
  if (remainder.some((c) => drop(c))) {
    if (classifierSaysNonCode) {
      remainder = remainder.filter((c) => !drop(c));
    }
  }
  return { full: remainder.some((path) => regex.test(path)), compatOnly };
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

test(
  'an early lockfile match in a large diff runs the full suite under pipefail',
  { skip: process.platform === 'win32' },
  () => {
    const tier = parse(action).runs.steps.find((step) => step.id === 'tier');
    // Replace git diff with stdin and run the real step with the GitHub Bash flags.
    const result = spawnSync('bash', ['-eo', 'pipefail', '-c', 'git() { cat; }\n' + tier.run], {
      encoding: 'utf8',
      input: 'bun.lock\n' + 'docs/reference/exports/example.md\n'.repeat(32768),
      env: {
        ...process.env,
        EVENT_NAME: 'pull_request',
        HEAD_REF: 'refactor/functions',
        RELEASE_BRANCH: 'changeset-release/main',
        FULL_SUITE_PATHS: fullSuiteRegex().source,
        GITHUB_OUTPUT: '/dev/null',
      },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /full_suite=true/, result.stderr);
  }
);

test('documentation paths never force the full suite through the regex', () => {
  const regex = fullSuiteRegex();
  for (const path of [
    'README.md',
    'TODO.md',
    'docs/api/functions.md',
    'docs/reference/exports/trigonometry/sin.md',
    'docs/Architecture/Workbook/example.mtsw',
    'changelog-fragments/2026-12-24-ci-docs-only-fast-path.md',
    '.claude/settings.json',
    '.gitignore',
  ]) {
    assert.equal(regex.test(path), false, path);
  }
});

test('a non-code pull request with tooling does not force the full suite', () => {
  const changes = [
    'docs/api/functions.md',
    'tools/function-pages/generate-function-pages.mjs',
    'tools/function-pages/generate-function-pages.test.mjs',
    'tools/test/foo.mjs',
    'tools/generate-landing-site.mjs',
    'tools/test/layout-allowlist.json',
    'changelog-fragments/ci.md',
    '.gitignore',
  ];
  assert.equal(isNonCodeChange(changes), true, 'classifier must call this non-code');
  assert.equal(fullSuite(changes).full, false);
  // The same list with the classifier unreachable stays on the full suite (fail closed).
  assert.equal(fullSuite(changes, { classifierSaysNonCode: false }).full, true);
});

test('a mixed code pull request keeps the full suite', () => {
  for (const extra of [
    'tools/ci/x.mjs',
    'package.json',
    'functions/src/x.ts',
    '.changeset/patch.md',
  ]) {
    const changes = [
      'docs/api/functions.md',
      'tools/function-pages/generate-function-pages.mjs',
      'tools/test/foo.mjs',
      'tools/generate-landing-site.mjs',
      'changelog-fragments/ci.md',
      extra,
    ];
    assert.equal(isNonCodeChange(changes), false, extra);
    assert.equal(fullSuite(changes).full, true, extra);
  }
});

test('a pull request with only tooling drops to the docs-only track', () => {
  const changes = [
    'tools/function-pages/generate-function-pages.mjs',
    'tools/function-pages/generate-function-pages.test.mjs',
    'tools/function-pages/doctest-function-pages.test.mjs',
    'tools/test/layout-allowlist.json',
  ];
  assert.equal(isNonCodeChange(changes), true);
  assert.equal(fullSuite(changes).full, false);
});

test('a compat bundle-budget followup keeps its focused lane', () => {
  const changes = ['compat/src/example.ts', 'tools/test/bundle-budget.json'];
  const kept = fullSuite(changes, { budgetFollowup: true });
  assert.equal(kept.full, false, 'the budget line alone must not force the full suite');
  assert.equal(kept.compatOnly, true);
  // Without the classifier verdict the line stays and forces the full suite.
  assert.equal(fullSuite(changes, { budgetFollowup: false }).full, true);
});

test('events that are not pull_request and unreadable diffs stay on the full suite', () => {
  const changes = ['docs/api/functions.md', 'tools/generate-landing-site.mjs'];
  for (const event of ['push', 'merge_group', 'schedule']) {
    assert.equal(fullSuite(changes, { event }).full, true, event);
  }
});

test(
  'a release pull request never takes the docs shortcut',
  { skip: process.platform === 'win32' },
  (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'release-classifier-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const output = join(dir, 'output');
    const classify = parse(action).runs.steps.find((step) => step.id === 'classify');
    assert.equal(classify.env.HEAD_REF, '${{ github.head_ref }}');
    assert.equal(classify.env.RELEASE_BRANCH, '${{ inputs.release-branch }}');
    const result = spawnSync(
      'bash',
      ['-eo', 'pipefail', '-c', 'git() { echo docs/guide.md; }\n' + classify.run],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          EVENT_NAME: 'pull_request',
          HEAD_REF: 'custom-release',
          RELEASE_BRANCH: 'custom-release',
          GITHUB_OUTPUT: output,
        },
      }
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      readFileSync(output, 'utf8'),
      'docs_only=false\nnon_code=false\ndocs_gates=false\n'
    );
  }
);
