#!/usr/bin/env node
/**
 * Classify documentation, non-code and compatibility-test-only pull requests. Used by .github/workflows/ci.yml.
 * Docs-only means every changed path is an allowlisted documentation path, or tooling under
 * `tools/` except `tools/ci/` (which the docs-only CI gates cover, see `isToolsTrackPath`);
 * anything else (src, tests, tools/ci, .github, lockfiles, tsconfig, bundle locks, assembly,
 * etc.) is code.
 */
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

/** Non-Markdown documentation file types under docs/ that no build, test or gate reads. */
const DOCS_ASSET_EXTENSIONS = ['.html', '.mermaid', '.mtsw', '.csv', '.tsv', '.txt'];

/**
 * Tooling under `tools/` counts as documentation for `pull_request` events when the whole
 * pull request is non-code: the docs-only track gates changed tool files itself. For every
 * changed tool file, `tools/ci/run-docs-only-tests.mjs` runs its own node test and a scoped
 * prettier + oxlint pass beside the manifest gates of `tools/ci/docs-only-manifest.json`,
 * and `tools/test/bundle-budget.json` keeps its compat-bundle-budget tier in the Detect
 * changes action. `tools/ci/**` itself stays code: the full suite remains its gate.
 */

/** Return whether a path is tooling the docs-only track gates (under tools/, not tools/ci/). */
export function isToolsTrackPath(filePath) {
  const path = filePath.replace(/\\/g, '/').trim();
  return path.startsWith('tools/') && !path.startsWith('tools/ci/');
}

/** Return whether a changed path counts as documentation-only for CI skipping. */
export function isDocsOnlyPath(filePath) {
  const path = filePath.replace(/\\/g, '/').trim();
  if (!path) return false;

  if (
    path.startsWith('.changeset/') ||
    path.startsWith('.github/workflows/') ||
    path.startsWith('tools/ci/')
  ) {
    return false;
  }

  if (path.endsWith('.md')) return true;

  // Tooling under tools/ except tools/ci/ is gated on the docs-only track (see
  // isToolsTrackPath), so a pull request whose only non-documentation changes are these
  // paths is non-code.
  if (isToolsTrackPath(path)) return true;

  // Documentation assets under docs/: rendered pages, diagrams, workbook examples and
  // report data tables. Code (.mjs, .ts), configuration and data that a gate or test
  // reads (.json baselines, benchmark records, inventories) stay outside this list.
  return path.startsWith('docs/') && DOCS_ASSET_EXTENSIONS.some((ext) => path.endsWith(ext));
}

/** Return whether every changed path in the pull request is documentation-only. */
export function isDocsOnlyChange(paths) {
  const files = paths.map((p) => p.trim()).filter(Boolean);
  if (files.length === 0) return false;
  return files.every(isDocsOnlyPath);
}

/**
 * Repository metadata that no build, test or lint step reads: Claude Code project
 * settings, git attributes and ignore files, editor settings, license and code owners.
 * Lint and format configuration is not here, because those steps read it.
 */
const INERT_PATHS = [
  /^\.claude\//,
  /^\.vscode\//,
  /^\.gitignore$/,
  /^\.gitattributes$/,
  /^\.editorconfig$/,
  /^\.dropboxignore$/,
  /^LICENSE[^/]*$/,
  /^CODEOWNERS$/,
];

/** Return whether a changed path is inert repository metadata (see `INERT_PATHS`). */
export function isInertPath(filePath) {
  const path = filePath.replace(/\\/g, '/').trim();
  return path !== '' && INERT_PATHS.some((pattern) => pattern.test(path));
}

/**
 * Return whether no changed path is code: every path is documentation or inert
 * metadata. Such a pull request skips the build, test, coverage, browser and
 * benchmark gates; it keeps the changelog and format checks.
 */
export function isNonCodeChange(paths) {
  const files = paths.map((p) => p.trim()).filter(Boolean);
  if (files.length === 0) return false;
  return files.every((path) => isDocsOnlyPath(path) || isInertPath(path));
}

/**
 * Return whether a non-code pull request changes documentation that tests read, so the
 * documentation gates must run. Changelog fragments and changesets are read only by
 * the release tools, not by any test.
 */
export function needsDocsGates(paths) {
  const files = paths.map((p) => p.trim()).filter(Boolean);
  return (
    isNonCodeChange(files) &&
    files.some(
      (path) => isDocsOnlyPath(path) && !/^(?:changelog-fragments|\.changeset)\//.test(path)
    )
  );
}

/**
 * Recognize compatibility test cases and their changelog fragments. Helper, source,
 * package, tooling, and workflow changes retain the benchmark job.
 */
export function isCompatTestOnlyChange(paths) {
  const test = /^compat\/tests\/.+\.test\.ts$/;
  const fragment = /^changelog-fragments\/[^/]+\.md$/;
  return (
    paths.some((path) => test.test(path)) &&
    paths.every((path) => test.test(path) || fragment.test(path))
  );
}

/** Compat implementation changes do not affect the native functions or matrix entries. */
export function isCompatSourceOnlyChange(paths) {
  const source = /^compat\/src\/.+\.ts$/;
  const testCase = /^compat\/tests\/.+\.test\.ts$/;
  const consumer = /^compat\/tests\/(?:[^/]+\/)*[^/]+-type-consumer\.mts$/;
  const metadata = /^(?:\.changeset|changelog-fragments)\/[^/]+\.md$/;
  return (
    paths.some((path) => source.test(path)) &&
    paths.every(
      (path) =>
        source.test(path) || testCase.test(path) || consumer.test(path) || metadata.test(path)
    )
  );
}

const bundleBudgetPath = 'tools/test/bundle-budget.json';
const compatBundleEntry = 'compat/dist/index.js';

/** Verify that the only budget change is the published compat bundle's byte ceiling. */
export function changesOnlyCompatBundleBudget(before, after) {
  const previous = before?.files?.[compatBundleEntry];
  const current = after?.files?.[compatBundleEntry];
  return (
    Number.isSafeInteger(previous) &&
    Number.isSafeInteger(current) &&
    previous > 0 &&
    current > 0 &&
    previous !== current &&
    isDeepStrictEqual(
      { ...before, files: { ...before.files, [compatBundleEntry]: current } },
      after
    )
  );
}

/**
 * Check whether a pull request qualifies for the full compat package tests.
 * @param {string[]} paths Changed paths, including both sides of renames.
 * @param {object | null} before Bundle budget at the merge base.
 * @param {object | null} after Bundle budget at the pull request head.
 * @returns {boolean} Whether the only changes are compat code, documentation, and its ceiling.
 */
export function isCompatBundleBudgetFollowup(paths, before, after) {
  const compatCode = /^compat\/(?:src|tests)\//;
  return (
    paths.includes(bundleBudgetPath) &&
    paths.some((path) => compatCode.test(path)) &&
    paths.every(
      (path) =>
        path === bundleBudgetPath ||
        compatCode.test(path) ||
        //Documentation qualifies; tooling under tools/ does not (isToolsTrackPath, which
        //isDocsOnlyPath now accepts). A tool change riding a budget change keeps the full suite.
        (isDocsOnlyPath(path) && !isToolsTrackPath(path))
    ) &&
    changesOnlyCompatBundleBudget(before, after)
  );
}

function compareBudgetAtCommits(paths, left, right) {
  if (!/^[a-f0-9]{40}$/.test(left) || !/^[a-f0-9]{40}$/.test(right)) return false;
  try {
    const base = execFileSync('git', ['merge-base', left, right], { encoding: 'utf8' }).trim();
    const read = (revision) =>
      JSON.parse(
        execFileSync('git', ['show', `${revision}:${bundleBudgetPath}`], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        })
      );
    return isCompatBundleBudgetFollowup(paths, read(base), read(right));
  } catch {
    return false;
  }
}

/**
 * Read the changed-path list from CHANGED_FILES or stdin. Stdin is read asynchronously:
 * a synchronous readFileSync(0) fails with EAGAIN once a piped list exceeds the 64 KiB
 * pipe buffer, as the release pull request's change list does.
 */
async function readChangedPaths() {
  const fromEnv = process.env.CHANGED_FILES?.trim();
  if (fromEnv) {
    return fromEnv.split('\n').filter(Boolean);
  }
  if (process.stdin.isTTY) return [];
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks)
    .toString('utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

async function main() {
  const [option, left, right] = process.argv.slice(2);
  if (option === '--compat-bundle-budget') {
    const paths = await readChangedPaths();
    process.stdout.write(String(compareBudgetAtCommits(paths, left, right)) + '\n');
    return;
  }

  const event = process.env.GITHUB_EVENT_NAME ?? '';
  if (event && event !== 'pull_request') {
    process.stdout.write(
      'docs_only=false\nnon_code=false\ndocs_gates=false\ncompat_test_only=false\ncompat_source_only=false\n'
    );
    return;
  }

  const paths = await readChangedPaths();
  const docsOnly = isDocsOnlyChange(paths);
  process.stdout.write(
    `docs_only=${docsOnly}\nnon_code=${isNonCodeChange(paths)}\ndocs_gates=${needsDocsGates(paths)}\ncompat_test_only=${isCompatTestOnlyChange(paths)}\ncompat_source_only=${isCompatSourceOnlyChange(paths)}\n`
  );
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('tools/ci/classify-pr-changes.mjs')) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
