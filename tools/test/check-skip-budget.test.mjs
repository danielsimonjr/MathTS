import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSuites, ROOT_SUITE } from './check-skip-budget.mjs';

/** suite -> notRun for the suites that printed a summary. */
const summarized = (log) =>
  Object.fromEntries(
    [...parseSuites(log)].filter(([, s]) => s.summarized).map(([name, s]) => [name, s.notRun])
  );

const ROOT_RUN = [
  ' RUN  v5.0.0 /repo',
  ' Test Files  6 passed (6)',
  '      Tests  124 passed (124)',
];

test('terminal output: turbo prefixes every line with the task', () => {
  const log = [
    '@x/a:build: ESM Build success in 51ms',
    '@x/a:test: $ vitest run',
    '@x/a:test:       Tests  4950 passed | 53 skipped (5003)',
    '@x/b:test: $ bun test --isolate',
    '@x/b:test:  933 pass',
    '@x/b:test:  4 skip',
    '@x/b:test:  1 todo',
    '@x/b:test: Ran 938 tests across 52 files. [12.00s]',
    ...ROOT_RUN,
  ].join('\n');
  assert.deepEqual(summarized(log), { '@x/a': 53, '@x/b': 5, [ROOT_SUITE]: 0 });
});

test('GitHub Actions output: turbo wraps each task in a group, without prefixes', () => {
  // `tee` captures turbo's `::group::` commands; the downloaded job log shows `##[group]`.
  for (const [open, close] of [
    ['::group::', '::endgroup::'],
    ['##[group]', '##[endgroup]'],
  ]) {
    const log = [
      `${open}@x/a:build`,
      'cache hit, replaying logs 1e7f91c7684f5bba',
      '      Tests  1 passed | 9 skipped (10)', // not a test task: ignored
      close,
      `${open}@x/a:test`,
      '$ vitest run',
      '      Tests  4950 passed | 53 skipped (5003)',
      close,
      `${open}@x/b:test`,
      '$ bun test --isolate',
      ' 933 pass',
      ' 4 skip',
      ' 1 todo',
      'Ran 938 tests across 52 files. [12.00s]',
      close,
      ...ROOT_RUN,
    ].join('\n');
    assert.deepEqual(summarized(log), { '@x/a': 53, '@x/b': 5, [ROOT_SUITE]: 0 }, open);
  }
});

test('GitHub Actions output: bun test nests a group per test file inside the task group', () => {
  // Only a live run shows this: a turbo cache hit replays the output of the run that
  // filled the cache, which outside GitHub Actions has no groups of its own.
  const log = [
    '::group::@x/b:test',
    'cache miss, executing 3db56cdc3566f4ff',
    '$ bun test',
    '::group::tests/one.test.ts:',
    '(pass) one',
    '::endgroup::',
    '::group::tests/two.test.ts:',
    '(skip) two',
    '::endgroup::',
    ' 1 pass',
    ' 1 skip',
    ' 0 fail',
    'Ran 2 tests across 2 files. [34.00ms]',
    '::endgroup::',
    '::group::@x/c:build',
    '::group::unclosed tool group',
    '::endgroup::',
    '::group::@x/c:test',
    '      Tests  4 passed | 1 todo (5)',
    '::endgroup::',
    ...ROOT_RUN,
  ].join('\n');
  assert.deepEqual(summarized(log), { '@x/b': 1, '@x/c': 1, [ROOT_SUITE]: 0 });
});

test('a package that printed no summary is reported unsummarized, not folded into root', () => {
  const log = ['::group::@x/a:test', '$ vitest run', 'Error: boom', '::endgroup::', ...ROOT_RUN];
  const suites = parseSuites(log.join('\n'));
  assert.equal(suites.get('@x/a')?.summarized ?? false, false);
  assert.deepEqual(summarized(log.join('\n')), { [ROOT_SUITE]: 0 });
});

test('uses all compat batches when interleaved coverage output loses its task group', () => {
  const compat = '@danielsimonjr/mathts-compat';
  const log = [
    `::group::${compat}:test:coverage`,
    ' 20 pass',
    ' 2 skip',
    'Ran 22 tests across 2 files.',
    '::endgroup::',
    '(pass) test oucompat bun test, all batches: 45 tests across 4 files: 41 pass, 3 skip, 1 todo, 0 fail',
    'tput',
    ...ROOT_RUN,
  ].join('\n');
  assert.deepEqual(summarized(log), { [compat]: 4, [ROOT_SUITE]: 0 });
});

test('ANSI colour escapes are stripped before matching', () => {
  const log =
    '::group::@x/a:test\n\x1b[2m      Tests \x1b[22m \x1b[32m7 passed\x1b[39m | \x1b[33m2 skipped\x1b[39m (9)\n::endgroup::';
  assert.deepEqual(summarized(log), { '@x/a': 2 });
});

test('coverage tasks (`test:coverage`) are read like plain test tasks', () => {
  // The Coverage job runs the suite once with coverage and feeds that log to the parser,
  // so a `test:coverage` task must summarize its package exactly like a `test` task.
  const log = [
    '@x/a:test:coverage: $ bun test --isolate --coverage',
    '@x/a:test:coverage:  933 pass',
    '@x/a:test:coverage:  4 skip',
    '@x/a:test:coverage:  1 todo',
    '@x/a:test:coverage: Ran 938 tests across 52 files. [12.00s]',
    '::group::@x/b:test:coverage',
    '$ vitest run --coverage',
    '      Tests  4950 passed | 53 skipped (5003)',
    '::endgroup::',
    ...ROOT_RUN,
  ].join('\n');
  assert.deepEqual(summarized(log), { '@x/a': 5, '@x/b': 53, [ROOT_SUITE]: 0 });
});

test('a plain `bun run test` log and its `test:coverage` twin parse identically', () => {
  const plain = [
    '::group::@x/a:test',
    '$ bun test --isolate',
    ' 933 pass',
    ' 4 skip',
    ' 1 todo',
    'Ran 938 tests across 52 files. [12.00s]',
    '::endgroup::',
    '::group::@x/b:test',
    '$ vitest run',
    '      Tests  4950 passed | 53 skipped (5003)',
    '::endgroup::',
    ...ROOT_RUN,
  ].join('\n');
  const coverage = plain
    .replaceAll('@x/a:test', '@x/a:test:coverage')
    .replaceAll('@x/b:test', '@x/b:test:coverage')
    .replace('$ bun test --isolate', '$ bun test --isolate --coverage')
    .replace('$ vitest run', '$ vitest run --coverage');
  assert.deepEqual(summarized(coverage), summarized(plain));
});

test('a build task named like coverage output is still ignored', () => {
  const log = [
    '::group::@x/a:build',
    '      Tests  1 passed | 9 skipped (10)',
    '::endgroup::',
    ...ROOT_RUN,
  ].join('\n');
  assert.deepEqual(summarized(log), { [ROOT_SUITE]: 0 });
});

test('a Turbo summary ends package grouping after task output was truncated', () => {
  const log = [
    '::group::@x/a:test:coverage',
    '$ bun test --coverage',
    '  1 skip',
    'Ran 2 tests across 2 files.',
    '::group::tests/truncated.test.ts:',
    '(pas',
    '::endgroup::',
    ' Tasks:    2 successful, 2 total',
    'Cached:    1 cached, 2 total',
    ...ROOT_RUN,
  ].join('\n');

  assert.deepEqual(summarized(log), { '@x/a': 1, [ROOT_SUITE]: 0 });
});
