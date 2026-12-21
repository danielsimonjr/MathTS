#!/usr/bin/env node
/**
 * Lock runtime dependency names and specs for every workspace manifest plus the root.
 *
 *   node tools/test/check-runtime-deps.mjs
 *   node tools/test/check-runtime-deps.mjs --write
 *
 * Unlike check-published-deps.mjs (registry shape only), this fails when any
 * `dependencies`, `peerDependencies`, or `optionalDependencies` entry is added,
 * removed, or retargeted. devDependencies are intentionally unlocked.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { repoRoot, workspaceDirs } from './workspaces.mjs';

const LOCK_PATH = join(repoRoot, 'tools/test/runtime-deps-lock.json');
const FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];
const writeMode = process.argv.includes('--write');

/**
 * Returns the package.json paths of the root and of each workspace.
 * @param {string} [root] repository root; defaults to this checkout (tests pass a fixture)
 * @returns {string[]} repo-relative package.json paths (root first).
 */
export function runtimeManifestPaths(root = repoRoot) {
  return ['package.json', ...workspaceDirs(root).map((dir) => `${dir}/package.json`)];
}

/**
 * Reads the runtime dependency fields of one package.json.
 * @param {string} relPath repo-relative path to a package.json
 * @param {string} [root] repository root
 */
export function readRuntimeDepFields(relPath, root = repoRoot) {
  const pkg = JSON.parse(readFileSync(join(root, relPath), 'utf8'));
  /** @type {Record<string, Record<string, string>>} */
  const out = {};
  for (const field of FIELDS) {
    /** @type {Record<string, string>} */
    const section = {};
    for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
      section[name] = String(spec);
    }
    out[field] = section;
  }
  return out;
}

/**
 * Collects the runtime dependency fields of every package.json in the repository.
 * @param {string} [root] repository root
 * @returns {Record<string, Record<string, Record<string, string>>>}
 */
export function collectRuntimeDepsLock(root = repoRoot) {
  /** @type {Record<string, Record<string, Record<string, string>>>} */
  const lock = {};
  for (const rel of runtimeManifestPaths(root)) {
    lock[rel] = readRuntimeDepFields(rel, root);
  }
  return lock;
}

/**
 * Returns the version of each workspace package.
 * @param {string} [root] repository root
 * @returns {Record<string, string>} each workspace package name mapped to its version.
 */
export function workspaceVersions(root = repoRoot) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const dir of workspaceDirs(root)) {
    const pkg = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
    if (pkg.name && pkg.version) out[pkg.name] = pkg.version;
  }
  return out;
}

const PLAIN_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * Whether `version` satisfies the plain caret range `spec` (`^X.Y.Z`, no prerelease).
 * Any other spec form returns false.
 * @param {string} spec
 * @param {string} version
 */
export function caretSatisfies(spec, version) {
  const r = spec.startsWith('^') ? PLAIN_VERSION.exec(spec.slice(1)) : null;
  const v = PLAIN_VERSION.exec(version);
  if (!r || !v) return false;
  const [rMaj, rMin, rPat] = r.slice(1).map(Number);
  const [vMaj, vMin, vPat] = v.slice(1).map(Number);
  // The caret keeps the left-most non-zero part fixed.
  if (rMaj > 0) return vMaj === rMaj && (vMin > rMin || (vMin === rMin && vPat >= rPat));
  if (rMin > 0) return vMaj === 0 && vMin === rMin && vPat >= rPat;
  return vMaj === 0 && vMin === 0 && vPat === rPat;
}

/**
 * A spec change is drift, except a release bump: a dependency on a workspace package
 * whose new spec is a plain caret range that the package's current version satisfies.
 * `changeset version` writes such a spec, and keeps the spec while the dependency stays
 * in range. A lock entry written before the bump never fails a later release.
 * Additions, removals and every other retarget stay drift.
 * @param {Record<string, Record<string, Record<string, string>>>} actual
 * @param {Record<string, Record<string, Record<string, string>>>} expected
 * @param {Record<string, string>} [versions] workspace package name -> current version
 * @returns {string[]}
 */
export function diffRuntimeDeps(actual, expected, versions = {}) {
  const problems = [];
  const paths = new Set([...Object.keys(actual), ...Object.keys(expected)]);
  for (const rel of [...paths].sort()) {
    const a = actual[rel];
    const e = expected[rel];
    if (!a) {
      problems.push(`missing manifest in lock: ${rel}`);
      continue;
    }
    if (!e) {
      problems.push(`unexpected manifest in tree: ${rel}`);
      continue;
    }
    for (const field of FIELDS) {
      const aSec = a[field] ?? {};
      const eSec = e[field] ?? {};
      const names = new Set([...Object.keys(aSec), ...Object.keys(eSec)]);
      for (const name of [...names].sort()) {
        if (!(name in eSec)) {
          problems.push(`${rel} ${field}.${name} added (spec "${aSec[name]}")`);
        } else if (!(name in aSec)) {
          problems.push(`${rel} ${field}.${name} removed (was "${eSec[name]}")`);
        } else if (
          aSec[name] !== eSec[name] &&
          !(Object.hasOwn(versions, name) && caretSatisfies(aSec[name], versions[name]))
        ) {
          problems.push(`${rel} ${field}.${name} spec changed: "${eSec[name]}" -> "${aSec[name]}"`);
        }
      }
    }
  }
  return problems;
}

/**
 * Check all workspace edges, including test tooling and peers that Turbo can omit.
 * @param {string} [root] repository root
 * @returns {string[]} cycle diagnostics
 */
export function workspaceCycles(root = repoRoot) {
  const edges = new Map();
  for (const dir of workspaceDirs(root)) {
    const pkg = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
    edges.set(
      pkg.name,
      [...FIELDS, 'devDependencies'].flatMap((field) => Object.keys(pkg[field] ?? {}))
    );
  }
  const problems = [];
  const visited = new Set();
  const stack = [];
  function visit(name) {
    if (!edges.has(name)) return;
    const start = stack.indexOf(name);
    if (start >= 0) {
      problems.push('workspace cycle: ' + [...stack.slice(start), name].join(' -> '));
      return;
    }
    if (visited.has(name)) return;
    visited.add(name);
    stack.push(name);
    for (const dep of edges.get(name)) visit(dep);
    stack.pop();
  }
  for (const name of edges.keys()) visit(name);
  return problems;
}

// pathToFileURL, not new URL(argv[1], 'file:'): a Windows path such as C:\... is not a URL path.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const actual = collectRuntimeDepsLock();
  if (writeMode) {
    writeFileSync(LOCK_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    console.log(`Wrote ${LOCK_PATH}`);
    process.exit(0);
  }
  if (!existsSync(LOCK_PATH)) {
    console.error(`FAIL: missing ${LOCK_PATH} — run with --write once.`);
    process.exit(1);
  }
  const expected = JSON.parse(readFileSync(LOCK_PATH, 'utf8'));
  const problems = [
    ...workspaceCycles(),
    ...diffRuntimeDeps(actual, expected, workspaceVersions()),
  ];
  if (problems.length > 0) {
    console.error(`FAIL: ${problems.length} runtime dependency drift(s):`);
    for (const p of problems) console.error(`  ${p}`);
    console.error('Update tools/test/runtime-deps-lock.json in the same PR when deliberate.');
    process.exit(1);
  }
  console.log(`OK: runtime dependency lock matches ${runtimeManifestPaths().length} manifest(s).`);
}
