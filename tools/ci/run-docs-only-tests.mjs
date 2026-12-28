#!/usr/bin/env node
/**
 * Documentation gates for docs-only and tools-only pull requests (CI Test 22.x leg).
 * Use the same plan to decide whether CI needs a build and which checks to run.
 * Changed tools get their tests and scoped formatting and lint. The Workbench desktop
 * workflow already builds, tests and smoke-tests tools/workbench on every such PR.
 * An unrecognized scope keeps the manifest. An unreadable diff also runs the full
 * tools/test fallback, with formatting and lint over all of tools/.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasAsyncSample } from '../test/async-exports.mjs';
import { selectDocsGates, standaloneTest } from './select-docs-gates.mjs';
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
 * @param {boolean} [desktopCovered] whether the Workbench workflow covers this diff
 * @returns {string[]} repo-relative test paths, sorted and unique
 */
export function selectToolTests(
  changedPaths,
  pathExists = existsSync,
  scanToolsTests = defaultToolsTestScan,
  desktopCovered = false
) {
  const selected = new Set();
  let scanned;
  const scanOnce = () => (scanned ??= scanToolsTests());
  for (const raw of changedPaths) {
    const path = raw.replace(/\\/g, '/').trim();
    if (!path.startsWith('tools/')) continue;
    if (path.endsWith('.test.mjs')) {
      selected.add(path);
      continue;
    }
    const standalone = standaloneTest(path);
    if (standalone) {
      selected.add(standalone);
      if (!path.endsWith('.mjs')) continue;
    }
    if (!path.endsWith('.mjs')) {
      if (desktopCovered && path.startsWith('tools/workbench/')) continue;
      if (isGatedNonMjsToolFile(path)) {
        for (const test of nonMjsToolTests(path, scanOnce)) selected.add(test);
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
  spawnGit = (args) =>
    spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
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
    '-z',
    `${BASE_SHA.trim()}...${HEAD_SHA.trim()}`,
  ]);
  if (result.error || result.status !== 0) return null;
  return result.stdout.split('\0').filter(Boolean);
}

/** Execute a program with literal arguments, including file names supplied by the diff. */
function run(label, args, cwd = repoRoot, program = process.execPath) {
  console.log(`\n::group::${label}`);
  const child = spawnSync(program, args, { cwd, stdio: 'inherit' });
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

/** Only trusted, static commands from the manifest and the pinned checkers run in a shell. */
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

// Only tests known to read sources or fixtures alone can run without package builds.
const sourceTests = new Set([
  'tools/test/ab-harness.test.mjs',
  'tools/test/check-changelog-fragment.test.mjs',
  'tools/test/check-code-docs.test.mjs',
  'tools/test/check-compat-clones.test.mjs',
  'tools/test/check-coverage-floors.test.mjs',
  'tools/test/check-export-lock.test.mjs',
  'tools/test/check-layout.test.mjs',
  'tools/test/check-runtime-deps.test.mjs',
  'tools/test/check-skip-budget.test.mjs',
  'tools/test/check-typecheck-graph.test.mjs',
  'tools/test/chunking-for-files.test.mjs',
  'tools/test/classify-pr-changes.test.mjs',
  'tools/test/compress-for-context.test.mjs',
  'tools/test/detect-changes-full-suite.test.mjs',
  'tools/test/docs-only-ci-guard.test.mjs',
  'tools/test/gen-benchmark-results.test.mjs',
  'tools/test/run-docs-only-runner.test.mjs',
  'tools/test/scalar-search-harness.test.mjs',
  'tools/test/select-docs-gates.test.mjs',
  'tools/test/workflow-policy.test.mjs',
]);

function hasDesktopWorkflow(changed) {
  // GitHub evaluates path filters against the first 300 files only.
  if (changed.length > 300 || !changed.some((p) => p.startsWith('tools/workbench/'))) return false;
  const workflow = join(repoRoot, '.github/workflows/workbench.yml');
  if (!existsSync(workflow)) return false;
  const source = readFileSync(workflow, 'utf8');
  return (
    source.includes("'tools/workbench/**'") && source.includes('npm test --prefix tools/workbench')
  );
}

/** Decide both the build and the test selection before reading any built outputs. */
export function docsPlan(changed) {
  // --no-renames reports a removed test and its replacement. Run the remaining
  // suite rather than asking Node to load a deleted file. Pinned gates still apply.
  const removed = new Set(
    changed?.filter((p) => isToolsTestPath(p) && !existsSync(join(repoRoot, p)))
  );
  const fallback = !changed?.length || removed.size > 0;
  const desktopCovered = !fallback && hasDesktopWorkflow(changed);
  const missingDesktop = !desktopCovered && changed?.some((p) => p.startsWith('tools/workbench/'));
  const gates = selectDocsGates(manifest, fallback || missingDesktop ? null : changed, (path) =>
    hasAsyncSample(readFileSync(join(repoRoot, path), 'utf8'))
  );
  const presentTests = changed?.filter((p) => !removed.has(p)) ?? [];
  const selected = selectToolTests(presentTests, existsSync, defaultToolsTestScan, desktopCovered);
  if (fallback) selected.push(...toolsTestFallback(readdirSync(join(repoRoot, 'tools/test'))));
  const nodeTest = [...new Set([...gates.nodeTest, ...selected])];
  const commands = [...new Set([...selectToolCommands(presentTests), ...gates.commands])];
  const buildRequired =
    gates.vitest.length > 0 ||
    nodeTest.some((path) => !sourceTests.has(path)) ||
    commands.some((command) => command !== 'node tools/test/check-layout.mjs');
  return { vitest: gates.vitest, nodeTest, commands, buildRequired };
}

/** Preserve the root format:check file types. Prettier still applies .prettierignore. */
export function formatTargets(changed, exists = existsSync) {
  return [...new Set(changed)].filter(
    (path) => /\.(?:ts|tsx|js|jsx|json|md)$/.test(path) && exists(join(repoRoot, path))
  );
}

function checkPaths(tool, flags, files) {
  // Bound each invocation even when a generator changes thousands of reference pages.
  for (let start = 0; start < files.length; start += 250) {
    const batch = files.slice(start, start + 250);
    run(`${tool} ${batch.length} paths`, [tool, ...flags, '--', ...batch], repoRoot, 'bunx');
  }
}

/** Keep packages and name filters isolated when sharing a Vitest process. */
export function vitestGroups(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const file = typeof entry === 'string' ? entry : entry.file;
    const target = vitestTarget(file);
    const path = target.args.pop();
    if (entry.testNamePattern) target.args.push('-t', entry.testNamePattern);
    const key = JSON.stringify(target);
    if (!groups.has(key)) groups.set(key, target);
    groups.get(key).args.push(path);
  }
  return [...groups.values()];
}

async function main() {
  if (typeof globalThis.Bun !== 'undefined') {
    console.error('run-docs-only-tests: use Node, not Bun.');
    process.exit(1);
  }
  const changed = await readChangedFiles();
  if (process.argv[2] === '--format') {
    if (!changed?.length) run('Full format check', ['run', 'format:check'], repoRoot, 'bun');
    else checkPaths('prettier', ['--check'], formatTargets(changed));
    return;
  }

  const plan = docsPlan(changed);
  if (process.argv[2] === '--build-required') {
    console.log(`build_required=${plan.buildRequired}`);
    return;
  }

  console.log(
    `Docs plan: ${plan.vitest.length} Vitest files, ${plan.nodeTest.length} Node tests, ${plan.commands.length} commands, build=${plan.buildRequired}`
  );
  for (const { args, cwd } of vitestGroups(plan.vitest)) {
    run(`vitest ${args.slice(2).join(' ')}`, args, cwd);
  }
  for (const rel of plan.nodeTest) {
    const args = toolTestArgs(rel);
    run(`node ${args.join(' ')}`, args);
  }

  const present = changed?.filter((path) => existsSync(join(repoRoot, path)));
  checkPaths('prettier', ['--check'], !changed?.length ? ['tools'] : toolsLintTargets(present));
  checkPaths('oxlint', ['--deny-warnings'], !changed?.length ? ['tools'] : oxlintTargets(present));
  for (const command of plan.commands) runCommand(command, command);

  console.log('run-docs-only-tests: all documentation gates passed');
}

if (isEntryPoint()) {
  await main();
}
