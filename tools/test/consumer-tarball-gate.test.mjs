/**
 * Tests of the tarball gate of the no-node consumer check (`mathtsTarballProblems` in
 * consumer-env.mjs). A consumer that takes a workspace package from the npm registry
 * typechecks the published code instead of this tree, so the gate fails on that consumer. The
 * gate owns WORKSPACE packages: a registry package that only shares the `@danielsimonjr/mathts-`
 * name prefix is not a workspace package and is not a gate problem. The retired
 * `@danielsimonjr/mathts-workerpool` is the live case: the worker pool lives in
 * `@danielsimonjr/mathts-parallel` now, but a third-party dependency still pulls the old
 * package from the registry. Run with `node --test` (never `bun run`).
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { mathtsTarballProblems } from './consumer-env.mjs';

const scratch = [];
after(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});

/** A consumer folder whose `package-lock.json` holds the given `packages` map. */
function consumerWith(packages) {
  const dir = mkdtempSync(join(tmpdir(), 'mathts-tarball-gate-'));
  scratch.push(dir);
  writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ packages }, null, 2));
  return dir;
}

/** A lock entry of a workspace package installed as a local tarball. */
const tarballEntry = {
  name: '@danielsimonjr/mathts-core',
  version: '0.33.2',
  resolved: 'file:../tarballs/danielsimonjr-mathts-core-0.33.2.tgz',
};

describe('mathtsTarballProblems', () => {
  const packed = new Set(['@danielsimonjr/mathts-core']);

  it('reports no problem when every packed workspace package is a file: tarball', () => {
    const dir = consumerWith({
      '': {},
      'node_modules/@danielsimonjr/mathts-core': tarballEntry,
    });
    assert.deepEqual(mathtsTarballProblems(dir, packed), []);
  });

  it('reports a packed workspace package that is missing from the lockfile', () => {
    const dir = consumerWith({ '': {} });
    assert.deepEqual(mathtsTarballProblems(dir, packed), [
      '@danielsimonjr/mathts-core: not present in package-lock after install',
    ]);
  });

  it('reports a packed workspace package that resolved from the registry', () => {
    const dir = consumerWith({
      '': {},
      'node_modules/@danielsimonjr/mathts-core': {
        ...tarballEntry,
        resolved: 'https://registry.npmjs.org/@danielsimonjr/mathts-core/-/mathts-core-0.19.0.tgz',
      },
    });
    assert.deepEqual(mathtsTarballProblems(dir, packed), [
      '@danielsimonjr/mathts-core: expected file: tarball (got https://registry.npmjs.org/@danielsimonjr/mathts-core/-/mathts-core-0.19.0.tgz)',
    ]);
  });

  it('reports a workspace package outside the packed set that resolved from the registry', () => {
    const dir = consumerWith({
      '': {},
      'node_modules/@danielsimonjr/mathts-core': tarballEntry,
      'node_modules/@danielsimonjr/mathts-parallel': {
        version: '0.6.11',
        resolved:
          'https://registry.npmjs.org/@danielsimonjr/mathts-parallel/-/mathts-parallel-0.6.11.tgz',
      },
    });
    assert.deepEqual(mathtsTarballProblems(dir, packed), [
      '@danielsimonjr/mathts-parallel: resolved from registry (https://registry.npmjs.org/@danielsimonjr/mathts-parallel/-/mathts-parallel-0.6.11.tgz)',
    ]);
  });

  it('ignores a registry package outside the workspace that shares the mathts name prefix', () => {
    const dir = consumerWith({
      '': {},
      'node_modules/@danielsimonjr/mathts-core': tarballEntry,
      'node_modules/@danielsimonjr/mathts-workerpool': {
        version: '0.2.7',
        resolved:
          'https://registry.npmjs.org/@danielsimonjr/mathts-workerpool/-/mathts-workerpool-0.2.7.tgz',
      },
    });
    assert.deepEqual(mathtsTarballProblems(dir, packed), []);
  });
});
