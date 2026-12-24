import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  candidateTestFiles,
  readChangedFiles,
  selectToolTests,
  toolsTestFallback,
  toolsLintTargets,
} from '../ci/run-docs-only-tests.mjs';

import { repoRoot } from './workspaces.mjs';

const repoPrefix = repoRoot.replaceAll('\\', '/').replace(/\/$/, '');
const existsPaths = new Set([
  `${repoPrefix}/tools/generate-landing-site.mjs`,
  `${repoPrefix}/tools/generate-landing-site.test.mjs`,
  `${repoPrefix}/tools/test/generate-function-pages.test.mjs`,
]);

const exists = (abs) => existsPaths.has(abs.replaceAll('\\', '/'));

test('a changed tool test file is selected on its own name', () => {
  assert.deepEqual(selectToolTests(['tools/test/foo.test.mjs'], exists), [
    'tools/test/foo.test.mjs',
  ]);
});

test('a changed tool module pulls the sibling test in its own folder', () => {
  assert.deepEqual(selectToolTests(['tools/generate-landing-site.mjs'], exists), [
    'tools/generate-landing-site.test.mjs',
  ]);
});

test('a changed tool module pulls the tools/test/ file of the same stem', () => {
  assert.deepEqual(selectToolTests(['tools/function-pages/generate-function-pages.mjs'], exists), [
    'tools/test/generate-function-pages.test.mjs',
  ]);
});

test('a changed tool module with no test beside it selects nothing extra', () => {
  assert.deepEqual(selectToolTests(['tools/sync-readme-functions-stats.mjs'], exists), []);
});

test('non-tooling paths select nothing and windows separators normalize', () => {
  assert.deepEqual(selectToolTests(['docs\\api\\functions.md', 'core\\src\\x.ts', ''], exists), []);
});

test('candidates and selection dedupe the same-folder and tools/test spellings', () => {
  assert.deepEqual(candidateTestFiles('tools/test/foo.mjs'), ['tools/test/foo.test.mjs']);
  assert.deepEqual(selectToolTests(['tools/test/foo.mjs', 'tools\\test\\foo.test.mjs'], exists), [
    'tools/test/foo.test.mjs',
  ]);
});

test('lint targets keep only tools paths and dedupe windows spellings', () => {
  assert.deepEqual(toolsLintTargets(['tools/test/foo.mjs', 'docs/api.md', 'tools/test/foo.mjs']), [
    'tools/test/foo.mjs',
  ]);
});

test('the fallback selection normalizes and prefixes tools/test/ entries', () => {
  assert.deepEqual(toolsTestFallback(['a.test.mjs', 'tools\\test\\b.test.mjs', 'c.mjs']), [
    'tools/test/a.test.mjs',
    'tools/test/b.test.mjs',
  ]);
});

test('readChangedFiles prefers CHANGED_FILES and returns null without a source', async () => {
  assert.deepEqual(await readChangedFiles({ CHANGED_FILES: 'docs/a.md\n' }), ['docs/a.md']);
  assert.equal(await readChangedFiles({}), null);
  assert.equal(await readChangedFiles({ BASE_SHA: 'a'.repeat(40) }), null);
});

test('a failed git diff is the fallback; an empty diff is an empty list', async () => {
  const calls = [];
  const spawnGit = (args) => {
    calls.push(args);
    if (calls.length === 1) return { error: new Error('bad sha'), status: 128, stdout: '' };
    return { status: 0, stdout: 'docs/a.md\n' };
  };
  assert.equal(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    null
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    ['docs/a.md']
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, () => ({
      status: 0,
      stdout: '',
    })),
    []
  );
});
