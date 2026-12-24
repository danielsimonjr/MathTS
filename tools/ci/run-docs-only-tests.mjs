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
 * Node:test files to run for a tools-only pull request: the changed test files themselves,
 * plus, for every other changed tool module, a sibling test when one exists.
 * @param {string[]} changedPaths
 * @param {(absolutePath: string) => boolean} pathExists existsSync of the repo-rooted path
 * @returns {string[]} repo-relative test paths, sorted and unique
 */
export function selectToolTests(changedPaths, pathExists = existsSync) {
  const selected = new Set();
  for (const raw of changedPaths) {
    const path = raw.replace(/\\/g, '/').trim();
    if (!path.startsWith('tools/')) continue;
    if (path.endsWith('.test.mjs')) {
      selected.add(path);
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
  // own node test runs here — fail-closed over all of tools/test/ when the changed-file
  // list is unreadable — beside the manifest gates, then the scoped passes below.
  const changed = await readChangedFiles();
  const selected =
    changed === null
      ? toolsTestFallback(readdirSync(join(repoRoot, 'tools/test')))
      : selectToolTests(changed);
  for (const rel of selected) {
    run(`node --test ${rel}`, ['--test', rel], repoRoot);
  }

  const lintTargets = changed === null ? ['tools'] : toolsLintTargets(changed);
  if (lintTargets.length > 0) {
    const list = lintTargets.map((file) => `'${file}'`).join(' ');
    const scope =
      changed === null ? 'tools (fallback)' : `${lintTargets.length} changed tool files`;
    runCommand(`prettier --check ${scope}`, `bunx prettier --check ${list}`);
    runCommand(`oxlint ${scope}`, `bunx oxlint --deny-warnings ${list}`);
  }

  for (const cmd of manifest.commands ?? []) {
    runCommand(cmd, cmd);
  }

  console.log('run-docs-only-tests: all documentation gates passed');
}

if (isEntryPoint()) {
  await main();
}
