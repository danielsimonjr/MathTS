/**
 * Shared helpers of the packed-consumer checks: entry-point policy, tarball packing and
 * installation into a temporary consumer project. The consumer-side tools (TypeScript,
 * esbuild) are installed in that temporary folder and never become repository dependencies.
 *
 * The temporary folder can instead install published versions from the registry
 * (`registry: true`), which reproduces what an npm user receives today.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MATHTS_WORKSPACE_PREFIX,
  repoRoot,
  workspaceDirs,
  workspacePackageDirsByName,
} from './workspaces.mjs';

/** npm and npx are .cmd files on Windows; a .cmd file runs only through a shell. */
export const shell = process.platform === 'win32';

/** Path of the entry-point policy; `MATHTS_CONSUMER_ENTRIES` overrides it. */
export const ENTRIES_PATH =
  process.env.MATHTS_CONSUMER_ENTRIES ??
  fileURLToPath(new URL('./consumer-entries.json', import.meta.url));

/**
 * Read the entry-point policy. Fails loudly when the file is missing or unreadable.
 * @returns {{ nodeOnly: Record<string,string>, requireExempt: Record<string,string>, notBrowserFacing: Record<string,string> }}
 */
export function readEntryPolicy() {
  return JSON.parse(readFileSync(ENTRIES_PATH, 'utf8'));
}

/**
 * Create a scratch folder that is removed when the process ends.
 *
 * A folder of the same `prefix` that is older than `MATHTS_SCRATCH_STALE_HOURS` (default 6) is a
 * leftover of a killed run (a CI timeout, a hard kill) and is removed first. The new folder is
 * removed on normal exit, on `process.exit()`, on an uncaught error and on SIGINT or SIGTERM.
 * A SIGKILL cannot be handled; the sweep of the next run removes that folder.
 * `MATHTS_SCRATCH_ROOT` replaces the parent folder (default: the OS temp folder).
 * @param {string} prefix folder name prefix, for example `mathts-packed-`
 * @param {{ keep?: boolean }} [opts] `keep: true` leaves the folder in place
 * @returns {string} absolute folder path
 */
export function makeScratch(prefix, { keep = false } = {}) {
  const root = process.env.MATHTS_SCRATCH_ROOT ?? tmpdir();
  const staleHours = Number(process.env.MATHTS_SCRATCH_STALE_HOURS ?? 6);
  if (!Number.isFinite(staleHours) || staleHours < 0) {
    throw new Error(
      `MATHTS_SCRATCH_STALE_HOURS must be a number of hours >= 0, got '${process.env.MATHTS_SCRATCH_STALE_HOURS}'`
    );
  }
  const staleMs = staleHours * 3_600_000;
  for (const name of readdirSync(root).filter((n) => n.startsWith(prefix))) {
    const old = join(root, name);
    try {
      if (Date.now() - statSync(old).mtimeMs > staleMs)
        rmSync(old, { recursive: true, force: true });
    } catch (err) {
      console.error(`scratch sweep: cannot remove ${old}: ${err.message}`);
    }
  }
  const dir = mkdtempSync(join(root, prefix));
  if (!keep) {
    const remove = () => {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch (err) {
        console.error(`scratch cleanup: cannot remove ${dir}: ${err.message}`);
      }
    };
    process.on('exit', remove);
    for (const [signal, code] of [
      ['SIGINT', 130],
      ['SIGTERM', 143],
    ]) {
      process.on(signal, () => process.exit(code));
    }
  }
  return dir;
}

/**
 * Run a command and stream its output.
 * @param {string} cmd executable
 * @param {string[]} argv arguments
 * @param {string} cwd working directory
 */
export function run(cmd, argv, cwd) {
  execFileSync(cmd, argv, { cwd, stdio: 'inherit', shell });
}

/**
 * Public (non-private) workspace packages.
 * @param {string[]} [onlyDirs] limit to these workspace directories
 * @returns {{ dir: string, pkg: Record<string, any> }[]}
 */
export function publicPackages(onlyDirs) {
  return workspaceDirs()
    .filter((dir) => !onlyDirs || onlyDirs.includes(dir))
    .map((dir) => ({
      dir,
      pkg: JSON.parse(readFileSync(join(repoRoot, dir, 'package.json'), 'utf8')),
    }))
    .filter(({ pkg }) => !pkg.private);
}

/**
 * Every public entry point as an import specifier.
 * @param {{ pkg: Record<string, any> }[]} packages
 * @param {{ types?: boolean }} [opts] `types: true` keeps only entries that declare types
 * @returns {string[]}
 */
export function entrySpecifiers(packages, { types = false } = {}) {
  return packages.flatMap(({ pkg }) => {
    const exp = pkg.exports ?? { '.': { types: pkg.types, import: pkg.main } };
    return Object.entries(exp)
      .filter(
        ([sub, target]) => sub !== './package.json' && typeof target === 'object' && target !== null
      )
      .filter(([, target]) =>
        types ? Boolean(target.types) : String(target.import).endsWith('.js')
      )
      .map(([sub]) => (sub === '.' ? pkg.name : `${pkg.name}/${sub.slice(2)}`));
  });
}

/**
 * The filename `npm pack` emits for a package manifest.
 * @param {{ name: string, version: string }} pkg
 * @returns {string}
 */
export function expectedTarballName(pkg) {
  return `${pkg.name.replace(/^@/, '').replace(/\//g, '-')}-${pkg.version}.tgz`;
}

/**
 * `npm pack` every given package into a folder.
 * @param {{ dir: string }[]} packages
 * @param {string} dest absolute destination folder
 * @returns {string[]} absolute tarball paths
 */
export function packWorkspace(packages, dest) {
  mkdirSync(dest, { recursive: true });
  for (const { dir } of packages) {
    run(
      'npm',
      ['pack', '--ignore-scripts', '--silent', '--pack-destination', dest],
      join(repoRoot, dir)
    );
  }
  return readdirSync(dest)
    .filter((f) => f.endsWith('.tgz'))
    .map((f) => join(dest, f));
}

/**
 * Return tarballs for `packages`, reusing existing non-empty `.tgz` files from
 * `MATHTS_CONSUMER_TARBALLS_DIR` when set and packing only missing packages there.
 * Falls back to packing into `fallbackDest` when `MATHTS_CONSUMER_TARBALLS_DIR` is unset.
 * @param {{ dir: string, pkg: { name: string, version: string } }[]} packages
 * @param {string} fallbackDest absolute folder used when `MATHTS_CONSUMER_TARBALLS_DIR` is unset
 * @param {Record<string, string | undefined>} [env]
 * @param {(pkgs: { dir: string, pkg: { name: string, version: string } }[], dest: string) => string[]} [pack]
 * @returns {string[]} absolute tarball paths for `packages`
 */
export function prepareWorkspaceTarballs(
  packages,
  fallbackDest,
  env = process.env,
  pack = packWorkspace
) {
  const shared = env.MATHTS_CONSUMER_TARBALLS_DIR?.trim();
  if (!shared) return pack(packages, fallbackDest);
  mkdirSync(shared, { recursive: true });
  const hasTarball = (target) => {
    try {
      const info = statSync(target);
      return info.isFile() && info.size > 0;
    } catch {
      return false;
    }
  };
  const missing = packages.filter(({ pkg }) => !hasTarball(join(shared, expectedTarballName(pkg))));
  if (missing.length > 0) pack(missing, shared);
  return packages.map(({ pkg }) => {
    const target = join(shared, expectedTarballName(pkg));
    if (!hasTarball(target)) {
      throw new Error(`prepareWorkspaceTarballs: expected packed tarball ${target}`);
    }
    return target;
  });
}

/**
 * A whole-number npm limit from the environment, or its default. Fails loudly on a bad value.
 * @param {Record<string, string | undefined>} env
 * @param {string} name environment variable
 * @param {number} fallback default value
 * @param {number} min smallest allowed value
 * @returns {number}
 */
function npmLimit(env, name, fallback, min) {
  const text = env[name];
  if (text === undefined) return fallback;
  const value = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(value) || value < min) {
    throw new Error(`${name} must be a whole number of at least ${min} (got '${text}')`);
  }
  return value;
}

/**
 * The npm arguments of a consumer install. npm's default `fetch-timeout` (300000 ms) equals the
 * limit of the slowest consumer test, so one stalled registry request used that whole limit. A
 * bounded timeout makes a stalled request fail and retry in time.
 * `MATHTS_CONSUMER_NPM_FETCH_TIMEOUT_MS` (default 60000) and `MATHTS_CONSUMER_NPM_FETCH_RETRIES`
 * (default 4) replace the limits.
 * @param {string[]} specs tarball paths, registry specs, and consumer-side tools
 * @param {Record<string, string | undefined>} [env]
 * @returns {string[]}
 */
export function npmInstallArgs(specs, env = process.env) {
  const timeout = npmLimit(env, 'MATHTS_CONSUMER_NPM_FETCH_TIMEOUT_MS', 60000, 1);
  const retries = npmLimit(env, 'MATHTS_CONSUMER_NPM_FETCH_RETRIES', 4, 0);
  return [
    'install',
    '--no-audit',
    '--no-fund',
    '--loglevel=error',
    `--fetch-timeout=${timeout}`,
    `--fetch-retries=${retries}`,
    ...specs,
  ];
}

/**
 * Install packages into a consumer project.
 * @param {string} consumer absolute project folder (holds package.json)
 * @param {string[]} specs tarball paths, registry specs, and consumer-side tools such as `typescript@5`
 */
export function installInto(consumer, specs) {
  run('npm', npmInstallArgs(specs), consumer);
}

/**
 * Version of a repository dev dependency, read from the root `node_modules`.
 * @param {string} name
 * @returns {string}
 */
export function installedVersion(name) {
  return JSON.parse(readFileSync(join(repoRoot, 'node_modules', name, 'package.json'), 'utf8'))
    .version;
}

/**
 * Split tsc output into diagnostics: a line with `error TSnnnn` plus its indented continuation.
 * @param {string} output
 * @returns {string[]}
 */
export function tscDiagnostics(output) {
  return output.split(/\r?\n(?=\S)/).filter((d) => /error TS\d+/.test(d));
}

/**
 * Problems with the workspace packages of a consumer `package-lock.json`.
 *
 * A consumer that takes a workspace package from the npm registry typechecks the published
 * code instead of this tree, so the gate fails on that consumer. The gate owns WORKSPACE
 * packages, and workspace MEMBERSHIP decides which packages the gate owns — not the
 * `@danielsimonjr/mathts-` name prefix. A registry package that only shares the prefix is not a
 * workspace package and is not a problem. The retired `@danielsimonjr/mathts-workerpool` is the
 * live case. The worker pool lives in `@danielsimonjr/mathts-parallel` now, while a
 * third-party dependency still pulls the old package. Each package gets at most one problem
 * line. `packedNames` comes first, then the remaining workspace names. A private workspace
 * package can enter the tree as a dependency.
 *
 * @param {string} consumerDir temporary consumer project root (holds `package-lock.json`)
 * @param {Set<string>} packedNames workspace package names installed as local tarballs
 * @returns {string[]} one line per problem (empty when the install is sound)
 */
export function mathtsTarballProblems(consumerDir, packedNames) {
  const workspaceNames = new Set(workspacePackageDirsByName().keys());
  const lock = JSON.parse(readFileSync(join(consumerDir, 'package-lock.json'), 'utf8'));
  const problems = [];
  /** @type {Map<string, string>} */
  const installed = new Map();
  for (const [pkgPath, meta] of Object.entries(lock.packages ?? {})) {
    if (pkgPath === '' || meta === undefined) continue;
    const scoped = /^node_modules\/(@danielsimonjr\/mathts-[^/]+)$/.exec(pkgPath);
    const name = typeof meta.name === 'string' ? meta.name : scoped?.[1];
    if (!name?.startsWith(MATHTS_WORKSPACE_PREFIX)) continue;
    if (!workspaceNames.has(name)) continue; // a retired or third-party name, not ours
    installed.set(name, meta.resolved ?? '');
  }
  for (const name of packedNames) {
    const resolved = installed.get(name);
    if (resolved === undefined) problems.push(`${name}: not present in package-lock after install`);
    else if (!resolved.startsWith('file:'))
      problems.push(`${name}: expected file: tarball (got ${resolved})`);
  }
  for (const [name, resolved] of installed) {
    if (packedNames.has(name)) continue; // loop above already reported it
    if (!resolved.startsWith('file:'))
      problems.push(`${name}: resolved from registry (${resolved})`);
  }
  return problems;
}

/**
 * Run a TypeScript project in a consumer folder.
 * @param {string} consumer
 * @param {string} [project] tsconfig path relative to the consumer
 * @returns {string[]} diagnostics (empty on success)
 */
export function runTsc(consumer, project = '.') {
  let output = '';
  try {
    output = execFileSync('npx', ['--no-install', 'tsc', '-p', project], {
      cwd: consumer,
      encoding: 'utf8',
      shell,
    });
  } catch (err) {
    output = `${err.stdout ?? ''}${err.stderr ?? ''}`;
    if (!/error TS\d+/.test(output)) throw err; // tsc itself failed to run
  }
  return tscDiagnostics(output);
}
