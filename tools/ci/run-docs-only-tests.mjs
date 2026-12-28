#!/usr/bin/env node
/**
 * Documentation gates for docs-only and tools-only pull requests (CI Test 22.x leg).
 * Runs every vitest and node:test entry of `tools/ci/docs-only-manifest.json` after
 * `bun run build`, and exits 1 on any failure.
 *
 * Because tooling under `tools/` (except `tools/ci/`) ships through this track, the runner
 * takes a changed-file list (CHANGED_FILES, or the git diff of BASE_SHA...HEAD_SHA in the CI
 * step) and adds, beside the manifest gates:
 *
 * - every changed node:test file under tooling (`tools/`-relative `*.test.mjs`), run under
 *   `node --test`;
 * - for every other changed tool module (a `tools/`-relative `.mjs`), the node test beside it
 *   when one exists in the same folder or in `tools/test/`;
 * - for every changed NON-`.mjs` tool file (a JSON config, baseline or `.ts` benchmark under
 *   `tools/` except `tools/ci/`), the node test of its pinned checker when one exists (the
 *   layout allowlist: `tools/test/check-layout.test.mjs` plus the CLI
 *   `node tools/test/check-layout.mjs`), else every `tools/test/*.test.mjs` whose source
 *   names the file's basename, else — fail-closed — every `tools/test/*.test.mjs`;
 * - scoped prettier --check and oxlint passes over the changed `tools/**` files (the
 *   repo-wide Lint step is skipped on non-code pull requests).
 *
 * Fail-closed: when the changed-file list cannot be read, every node test under `tools/test/`
 * runs and the lint passes cover all of `tools/` instead.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../test/workspaces.mjs';

const manifest = JSON.parse(
  readFileSync(join(repoRoot, 'tools/ci/docs-only-manifest.json'), 'utf8')
);
const vitestBin = join(repoRoot, 'node_modules', 'vitest', 'vitest.mjs');

/** Return whether the path names a node:test file under tooling. */
export function isToolsTestPath(filePath) {
  const path = filePath.replace(/\\/g, '/').trim();
  return path.startsWith('tools/') && path.endsWith('.test.mjs');
}

/**
 * Node:test files that could pin a changed tool module, repo-relative: the sibling in the
 * module's own folder, then the `tools/test/` file of the same stem.
 */
export function candidateTestFiles(toolFile) {
  const path = toolFile.replace(/\\/g, '/').trim();
  if (!path.startsWith('tools/') || !path.endsWith('.mjs') || path.endsWith('.test.mjs')) {
    return [];
  }
  const slash = path.lastIndexOf('/');
  const dir = path.slice(0, slash);
  const stem = path.slice(slash + 1, -'.mjs'.length);
  return [...new Set([`${dir}/${stem}.test.mjs`, `tools/test/${stem}.test.mjs`])];
}

/**
 * Non-`.mjs` tool files with a pinned node:test gate, keyed by basename. These JSON files are
 * consumed by a specific checker whose node:test file does not (or not only) name the file in
 * its source, so the mention scan would miss them.
 */
export const pinnedToolDataTests = new Map([
  ['layout-allowlist.json', ['tools/test/check-layout.test.mjs']],
  // The function-pages generator reads this committed name list through
  // loadPackageRootPagedNames; no tools/test node:test source names the file, so the
  // mention scan would miss it and the fail-closed fallback would run every
  // tools/test/*.test.mjs, including the unrelated repo-tools checks.
  ['package-root-paged-names.json', ['tools/function-pages/generate-function-pages.test.mjs']],
]);

/**
 * Commands the runner must run beside the selected tests for a changed non-`.mjs` tool file,
 * keyed by the same basenames. The layout allowlist needs its CLI pass: the unit test pins the
 * report logic and the CLI checks the committed file itself.
 */
export const pinnedToolDataCommands = new Map([
  ['layout-allowlist.json', ['node tools/test/check-layout.mjs']],
]);

/**
 * Whether the runner selects anything (tests or commands) for this changed non-`.mjs` tool
 * path. Paths under `tools/ci/` remain code and take the full suite upstream.
 */
function isGatedNonMjsToolFile(path) {
  return path.startsWith('tools/') && !path.startsWith('tools/ci/') && !path.endsWith('.mjs');
}

/**
 * Node:test files for a changed non-`.mjs` tool file: its pinned gate when the basename has
 * one, else the `tools/test/*.test.mjs` files whose source names the basename, else —
 * fail-closed — every `tools/test/*.test.mjs`. An uncovered file must never select fewer
 * checks than the fallback.
 * @param {string} toolPath normalized repo-relative path
 * @param {() => {file: string, source: string}[]} [scanToolsTests]
 */
export function nonMjsToolTests(toolPath, scanToolsTests = defaultToolsTestScan) {
  const basename = toolPath.slice(toolPath.lastIndexOf('/') + 1);
  const pinned = pinnedToolDataTests.get(basename);
  if (pinned) return pinned;
  const scanned = scanToolsTests();
  const mentioning = scanned.filter((entry) => entry.source.includes(basename)).map((e) => e.file);
  if (mentioning.length > 0) return mentioning;
  return scanned.map((entry) => entry.file);
}

/** All `tools/test/*.test.mjs` with their source text, sorted, for the mention scan. */
function defaultToolsTestScan() {
  const dir = join(repoRoot, 'tools/test');
  return readdirSync(dir)
    .filter((file) => file.endsWith('.test.mjs'))
    .sort()
    .map((file) => ({
      file: `tools/test/${file}`,
      source: readFileSync(join(dir, file), 'utf8'),
    }));
}

/**
 * Commands to run for the changed non-`.mjs` tool files, repo-relative, sorted and unique.
 * @param {string[]} changedPaths
 */
export function selectToolCommands(changedPaths) {
  const selected = new Set();
  for (const raw of changedPaths) {
    const path = raw.replace(/\\/g, '/').trim();
    if (!isGatedNonMjsToolFile(path)) continue;
    for (const command of pinnedToolDataCommands.get(path.slice(path.lastIndexOf('/') + 1)) ?? []) {
      selected.add(command);
    }
  }
  return [...selected].sort();
}

/**
 * Node:test files to run for a tools-only pull request: the changed test files themselves;
 * for every other changed tool module, a sibling test when one exists; and for every changed
 * non-`.mjs` tool file (JSON config, baseline, `.ts` benchmark), the tests that read it
 * (see `nonMjsToolTests`; the scan reads repo files, so inject `scanToolsTests` in tests).
 * @param {string[]} changedPaths
 * @param {(absolutePath: string) => boolean} [pathExists] existsSync of the repo-rooted path
 * @param {() => {file: string, source: string}[]} [scanToolsTests]
 * @returns {string[]} repo-relative test paths, sorted and unique
 */
export function selectToolTests(
  changedPaths,
  pathExists = existsSync,
  scanToolsTests = defaultToolsTestScan
) {
  const selected = new Set();
  for (const raw of changedPaths) {
    const path = raw.replace(/\\/g, '/').trim();
    if (!path.startsWith('tools/')) continue;
    if (path.endsWith('.test.mjs')) {
      selected.add(path);
      continue;
    }
    if (!path.endsWith('.mjs')) {
      if (isGatedNonMjsToolFile(path)) {
        for (const test of nonMjsToolTests(path, scanToolsTests)) selected.add(test);
      }
      continue;
    }
    for (const candidate of candidateTestFiles(path)) {
      if (pathExists(join(repoRoot, candidate))) selected.add(candidate);
    }
  }
  return [...selected].sort();
}

/**
 * Changed `tools/**` paths for the scoped prettier and oxlint passes, sorted and unique.
 * @param {string[]} changedPaths
 */
export function toolsLintTargets(changedPaths) {
  return [...new Set(changedPaths.map((p) => p.replace(/\\/g, '/').trim()))]
    .filter((path) => path.startsWith('tools/'))
    .sort();
}

/** Extensions oxlint lints. JSON baselines and data files have no lint: the scoped oxlint
 * pass covers code files only, else it exits 1 ("No files found to lint") with nothing to
 * report. Those files still get prettier and their test/CLI selection. */
const LINTABLE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.jsx', '.tsx']);

/**
 * The subset of `toolsLintTargets` that the scoped oxlint pass can lint, sorted and unique.
 * Empty when oxlint has nothing to check.
 * @param {string[]} changedPaths
 */
export function oxlintTargets(changedPaths) {
  return toolsLintTargets(changedPaths).filter((path) => {
    const file = path.slice(path.lastIndexOf('/') + 1);
    const dot = file.lastIndexOf('.');
    return dot > -1 && LINTABLE_EXTENSIONS.has(file.slice(dot));
  });
}

/** Every node:test file under tools/test/, the fail-closed fallback selection. */
export function toolsTestFallback(entries) {
  return entries
    .map((entry) => entry.replace(/\\/g, '/').trim())
    .filter((entry) => entry.endsWith('.test.mjs'))
    .map((entry) => (entry.startsWith('tools/') ? entry : `tools/test/${entry}`))
    .sort();
}

/**
 * Read the changed-file list, or null when unreadable. Accepts CHANGED_FILES env or the git
 * diff of BASE_SHA...HEAD_SHA (what the CI step passes). Null (fallback) when neither is
 * given, or when the git call fails. An empty diff returns []: nothing to select. A real
 * pull request never reaches this runner with an empty diff, because the Documentation
 * gates step requires a non-code verdict from a non-empty diff upstream.
 * @param {object} env
 * @param {(args: string[]) => {error?: unknown, status: number|null, stdout: string}} [spawnGit]
 */
export async function readChangedFiles(
  env = process.env,
  spawnGit = (args) => spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8' })
) {
  const fromEnv = env.CHANGED_FILES?.trim();
  if (fromEnv) {
    return fromEnv
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }
  const { BASE_SHA, HEAD_SHA } = env;
  if (!BASE_SHA?.trim() || !HEAD_SHA?.trim()) return null;
  const result = spawnGit([
    'diff',
    '--no-renames',
    '--name-only',
    `${BASE_SHA.trim()}...${HEAD_SHA.trim()}`,
  ]);
  if (result.error || result.status !== 0) return null;
  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Run a subprocess and exit the runner on non-zero status. */
function run(label, args, cwd = repoRoot) {
  console.log(`\n::group::${label}`);
  const child = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  console.log('::endgroup::');
  if (child.status !== 0) {
    console.error(`run-docs-only-tests: ${label} failed (exit ${child.status ?? 'error'})`);
    process.exit(child.status ?? 1);
  }
}

/** Match the full CI commands for standalone V8 probes selected by the fallback. */
export function toolTestArgs(file) {
  if (file === 'tools/test/compat-fast-instance.test.mjs') {
    return ['--allow-natives-syntax', file];
  }
  if (file === 'tools/test/kernels-alloc.test.mjs') {
    return ['--expose-gc', '--allow-natives-syntax', '--max-semi-space-size=1', file];
  }
  return ['--test', file];
}

/** Run a shell command (of the manifest, or a derived lint pass) and exit on failure. */
function runCommand(label, cmd, cwd = repoRoot) {
  console.log(`\n::group::${label}`);
  const child = spawnSync(cmd, { cwd, stdio: 'inherit', shell: true });
  console.log('::endgroup::');
  if (child.status !== 0) {
    console.error(`run-docs-only-tests: ${label} failed`);
    process.exit(child.status ?? 1);
  }
}

/**
 * Root vitest.config.ts includes only `tests/{docs,integration,wasm}`.
 * Package tests need that package's config, whose include is `tests/**`.
 * @param {string} file repo-relative test path
 */
function vitestTarget(file) {
  const testsAt = file.indexOf('/tests/');
  if (testsAt === -1) {
    return { cwd: repoRoot, args: [vitestBin, 'run', file] };
  }
  const pkg = file.slice(0, testsAt);
  const config = join(repoRoot, pkg, 'vitest.config.ts');
  if (!existsSync(config)) {
    return { cwd: repoRoot, args: [vitestBin, 'run', file] };
  }
  return {
    cwd: join(repoRoot, pkg),
    args: [vitestBin, 'run', '--config', config, file.slice(testsAt + 1)],
  };
}

/** Return whether this file is the script node started, also through a link. */
function isEntryPoint() {
  if (!process.argv[1]) return false;
  return process.argv[1].replaceAll('\\', '/').endsWith('tools/ci/run-docs-only-tests.mjs');
}

async function main() {
  if (typeof globalThis.Bun !== 'undefined') {
    console.error('run-docs-only-tests: use Node, not Bun.');
    process.exit(1);
  }

  if (!existsSync(vitestBin)) {
    console.error('run-docs-only-tests: vitest missing — run bun install');
    process.exit(1);
  }

  for (const entry of manifest.vitest) {
    if (typeof entry === 'string') {
      const target = vitestTarget(entry);
      run(`vitest ${entry}`, target.args, target.cwd);
      continue;
    }
    const target = vitestTarget(entry.file);
    target.args.push('-t', entry.testNamePattern);
    run(`vitest ${entry.file} (${entry.testNamePattern})`, target.args, target.cwd);
  }

  for (const rel of manifest.nodeTest ?? []) {
    run(`node --test ${rel}`, ['--test', rel]);
  }

  // Tooling under tools/ (except tools/ci/) ships through this track: every changed tool's
  // own node test runs here — non-`.mjs` files (JSON configs, baselines, `.ts` benchmarks)
  // select the tests that read them, fail-closed to all of tools/test/ when none does, and
  // an unreadable changed-file list runs every node:test file under tools/test/ — beside the
  // manifest gates, then the pinned data-file commands and the scoped passes below.
  const changed = await readChangedFiles();
  const selected =
    changed === null
      ? toolsTestFallback(readdirSync(join(repoRoot, 'tools/test')))
      : selectToolTests(changed);
  for (const rel of selected) {
    const args = toolTestArgs(rel);
    run(`node ${args.join(' ')}`, args, repoRoot);
  }
  for (const command of changed === null ? [] : selectToolCommands(changed)) {
    runCommand(command, command);
  }

  const lintTargets = changed === null ? ['tools'] : toolsLintTargets(changed);
  if (lintTargets.length > 0) {
    const list = lintTargets.map((file) => `"${file}"`).join(' ');
    const scope =
      changed === null ? 'tools (fallback)' : `${lintTargets.length} changed tool files`;
    runCommand(`prettier --check ${scope}`, `bunx prettier --check ${list}`);
    // JSON data files and baselines have no lint; their content is gated by the selection
    // above instead. An oxlint pass over a bare JSON path exits 1 with no report.
    const oxlintList = changed === null ? list : oxlintTargets(changed);
    if (oxlintList.length > 0) {
      const oxlintScope =
        changed === null ? 'tools (fallback)' : `${oxlintList.length} changed code files`;
      const files = oxlintList.map((file) => `"${file}"`).join(' ');
      runCommand(`oxlint ${oxlintScope}`, `bunx oxlint --deny-warnings ${files}`);
    }
  }

  for (const cmd of manifest.commands ?? []) {
    runCommand(cmd, cmd);
  }

  console.log('run-docs-only-tests: all documentation gates passed');
}

if (isEntryPoint()) {
  await main();
}
