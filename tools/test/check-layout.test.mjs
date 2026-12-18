import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  checkLayout,
  flatDirectoryReport,
  flatReportAnnotations,
  formatFlatReport,
  mirrorKey,
} from './check-layout.mjs';

const rules = {
  accepted: {
    helpers: { paths: ['a/tests/helpers', 'b/tests/helpers'], reason: 'Local test helpers' },
  },
  baseline: {
    ops: { paths: ['a/src/ops', 'b/src/ops'], resolution: 'Merge operations', targetPR: '13' },
    native: { paths: ['functions/src/native'], resolution: 'Flatten domains', targetPR: '10-12' },
  },
  forbiddenPaths: { 'functions/src/plain': 'active', 'functions/src/native': 'pending' },
};
const files = [
  'a/tests/helpers/x.ts',
  'a/tests/helpers/y.ts',
  'b/tests/helpers/z.ts',
  'a/src/ops/x.ts',
  'b/src/ops/y.ts',
  'functions/src/native/domain/x.ts',
];

test('counts distinct ancestor paths, excluding src, tests and the pending singleton', () => {
  assert.deepEqual(checkLayout(files, rules), {
    duplicates: [
      { name: 'helpers', section: 'accepted', paths: rules.accepted.helpers.paths },
      { name: 'ops', section: 'baseline', paths: rules.baseline.ops.paths },
    ],
    mirrors: [],
    errors: [],
  });
});

test('reports every path of a new duplicate, including a top-level directory', () => {
  const result = checkLayout([...files, 'units/src/a.ts', 'docs/units/sub/b.ts'], rules);
  assert.match(result.errors[0], /New duplicate "units".*docs\/units, units/);
});

for (const [name, parent] of [
  ['helpers', 'tests'],
  ['ops', 'src'],
]) {
  test(`${name} rejects new paths and names the existing ones`, () => {
    const { errors } = checkLayout([...files, `c/${parent}/${name}/file.ts`], rules);
    for (const root of ['a', 'b', 'c']) assert.ok(errors[0].includes(`${root}/${parent}/${name}`));
  });
  test(`${name} requires removal of stale paths even when no duplicate remains`, () => {
    const path = `b/${parent}/${name}`;
    const { errors } = checkLayout(
      files.filter((file) => !file.startsWith(path)),
      rules
    );
    assert.ok(errors[0].includes(`remove stale path ${path}`));
  });
}

test('active prohibitions override listed paths', () => {
  const { errors } = checkLayout(files, {
    ...rules,
    forbiddenPaths: { 'functions/src/native': 'active' },
  });
  assert.match(errors[0], /Forbidden directory.*functions\/src\/native/);
  assert.match(
    checkLayout([...files, 'functions/src/plain/sub/x.ts'], rules).errors[0],
    /Forbidden directory.*functions\/src\/plain/
  );
});

test('requires a written reason or a planned resolution and PR', () => {
  const invalid = structuredClone(rules);
  invalid.accepted.helpers.reason = ' ';
  delete invalid.baseline.ops.targetPR;
  assert.equal(checkLayout(files, invalid).errors.length, 2);
});

test('mirror key: the package prefix and the path after the first src or tests segment', () => {
  assert.equal(mirrorKey('matrix/src/types/dense'), mirrorKey('matrix/tests/types/dense'));
  assert.equal(mirrorKey('tests/wasm'), mirrorKey('src/wasm'));
  assert.notEqual(mirrorKey('tests/wasm'), mirrorKey('matrix/tests/wasm'));
  assert.notEqual(mirrorKey('matrix/src/x'), mirrorKey('functions/tests/x'));
  assert.equal(mirrorKey('docs/plans'), 'docs/plans');
});

const mirrorRules = { accepted: {}, baseline: {}, forbiddenPaths: {} };

test('mirror rule: a src/tests pair of one package needs no entry', () => {
  const result = checkLayout(
    ['matrix/src/backends/a.ts', 'matrix/tests/backends/a.test.ts'],
    mirrorRules
  );
  assert.deepEqual(result, {
    duplicates: [],
    mirrors: [{ name: 'backends', paths: ['matrix/src/backends', 'matrix/tests/backends'] }],
    errors: [],
  });
  // A pair at the repository root (empty package prefix) is a mirror pair too.
  assert.deepEqual(checkLayout(['src/x/a.ts', 'tests/x/a.test.ts'], mirrorRules).errors, []);
});

test('mirror rule: a listed path accepts its mirror', () => {
  const listed = {
    ...mirrorRules,
    accepted: { backends: { reason: 'r', paths: ['gpu/src/backends', 'matrix/src/backends'] } },
  };
  const tree = ['gpu/src/backends/a.ts', 'matrix/src/backends/a.ts'];
  assert.deepEqual(checkLayout([...tree, 'matrix/tests/backends/a.test.ts'], listed).errors, []);
  const { errors } = checkLayout([...tree, 'matrix/tests/other/backends/a.test.ts'], listed);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /New path matrix\/tests\/other\/backends for "backends"/);
});

test('mirror rule: a mirror pair plus a third location is still a duplicate', () => {
  const tree = ['matrix/src/x/a.ts', 'matrix/tests/x/a.ts', 'functions/src/x/a.ts'];
  const result = checkLayout(tree, mirrorRules);
  assert.deepEqual(result.duplicates, [
    {
      name: 'x',
      section: 'unlisted',
      paths: ['functions/src/x', 'matrix/src/x', 'matrix/tests/x'],
    },
  ]);
  assert.match(result.errors[0], /New duplicate "x"/);
  assert.deepEqual(result.mirrors, []);
});

for (const [label, tree] of [
  ['different packages', ['matrix/src/x/a.ts', 'functions/tests/x/a.ts']],
  ['another relative path in one package', ['matrix/src/x/a.ts', 'matrix/tests/other/x/a.ts']],
  ['src in two packages', ['matrix/src/x/a.ts', 'functions/src/x/a.ts']],
  ['tests in two packages', ['matrix/tests/x/a.ts', 'functions/tests/x/a.ts']],
]) {
  test(`mirror rule rejects ${label}`, () => {
    const result = checkLayout(tree, mirrorRules);
    assert.equal(result.duplicates.length, 1);
    assert.deepEqual(result.mirrors, []);
    assert.match(result.errors[0], /New duplicate "x"/);
  });
}

test('an entry made redundant by the mirror rule is reported as stale', () => {
  const redundant = {
    ...mirrorRules,
    accepted: {
      backends: { reason: 'r', paths: ['matrix/src/backends', 'matrix/tests/backends'] },
    },
  };
  const { errors } = checkLayout(
    ['matrix/src/backends/a.ts', 'matrix/tests/backends/a.ts'],
    redundant
  );
  assert.deepEqual(errors, ['backends: remove the stale entry from layout-allowlist.json']);
});

test('an entry without a paths array or with an unknown forbidden status is an error', () => {
  const invalid = {
    accepted: { x: { reason: 'r' } },
    baseline: {},
    forbiddenPaths: { 'a/b': 'later' },
  };
  const { errors } = checkLayout(['a/b/c.ts'], invalid);
  assert.ok(errors.includes('x: provide a paths array'));
  assert.ok(errors.some((error) => /Forbidden path a\/b: status must be/.test(error)));
});

/** `count` tracked files directly inside `dir`. */
const filesIn = (dir, count) => Array.from({ length: count }, (_, i) => `${dir}/f${i}.ts`);

test('flat report: more than 25 direct files is reported, 25 is not', () => {
  const { rows, warnings } = flatDirectoryReport([
    ...filesIn('a/src/at', 25),
    ...filesIn('a/src/over', 26),
  ]);
  assert.deepEqual(rows, [
    { path: 'a/src/over', area: 'src', package: 'a', count: 26, excepted: false, reason: null },
  ]);
  assert.deepEqual(warnings, []);
});

test('flat report: src and tests folders themselves and their subfolders are counted', () => {
  const { rows } = flatDirectoryReport([
    ...filesIn('b/tests', 30),
    ...filesIn('src', 27),
    ...filesIn('docs/notes', 40),
    ...filesIn('a/src/deep', 10),
    ...filesIn('a/src/deep/inner', 26),
  ]);
  assert.deepEqual(
    rows.map(({ path, area, package: pkg, count }) => [path, area, pkg, count]),
    [
      ['b/tests', 'tests', 'b', 30],
      ['src', 'src', '', 27],
      ['a/src/deep/inner', 'src', 'a', 26],
    ]
  );
});

test('flat report: exceptions by exact path and recursive', () => {
  const tree = [
    ...filesIn('e/src/transform', 27),
    ...filesIn('e/src/transform/sub', 27),
    ...filesIn('e/src/docs/a', 30),
    ...filesIn('e/src/docs/b/c', 28),
  ];
  const { rows, warnings } = flatDirectoryReport(tree, {
    exceptions: [
      { path: 'e/src/transform', reason: 'registry' },
      { path: 'e/src/docs', reason: 'data', recursive: true },
    ],
  });
  assert.deepEqual(
    rows.map((row) => [row.path, row.excepted, row.reason]),
    [
      ['e/src/docs/a', true, 'data'],
      ['e/src/docs/b/c', true, 'data'],
      ['e/src/transform', true, 'registry'],
      ['e/src/transform/sub', false, null],
    ]
  );
  assert.deepEqual(warnings, []);
});

test('flat report: an exception without a reason does not apply and warns', () => {
  const { rows, warnings } = flatDirectoryReport(filesIn('a/src/x', 26), {
    exceptions: [{ path: 'a/src/x', reason: ' ' }],
  });
  assert.equal(rows[0].excepted, false);
  assert.deepEqual(warnings, ['flatDirectoryExceptions: a/src/x: provide a reason']);
});

test('flat report: a non-boolean recursive flag does not apply and warns', () => {
  const { rows, warnings } = flatDirectoryReport(filesIn('a/src/x/y', 26), {
    exceptions: [{ path: 'a/src/x', reason: 'r', recursive: 'yes' }],
  });
  assert.equal(rows[0].excepted, false);
  assert.deepEqual(warnings, ['flatDirectoryExceptions: a/src/x: recursive must be true or false']);
});

test('flat report: stale exceptions warn', () => {
  const { warnings } = flatDirectoryReport(filesIn('a/src/x', 25), {
    exceptions: [
      { path: 'a/src/x', reason: 'r' },
      { path: 'a/src/gone', reason: 'r', recursive: true },
    ],
  });
  assert.deepEqual(warnings, [
    'flatDirectoryExceptions: a/src/x: stale, not over 25 direct files',
    'flatDirectoryExceptions: a/src/gone: stale, no tracked files',
  ]);
});

test('flat report: format and annotations', () => {
  const report = flatDirectoryReport(
    [...filesIn('a/src/x', 27), ...filesIn('a/tests', 26), ...filesIn('src', 30)],
    { exceptions: [{ path: 'a/src/x', reason: 'registry' }] }
  );
  assert.deepEqual(formatFlatReport(report), [
    'Flat directories: more than 25 tracked files directly inside a src or tests directory (warn only)',
    'Package\tsrc\ttests',
    '(root)\t1\t0',
    'a\t1\t1',
    'Classification\tFiles\tArea\tPackage\tPath\tReason',
    'WARN\t30\tsrc\t(root)\tsrc',
    'EXCEPTED\t27\tsrc\ta\ta/src/x\tregistry',
    'WARN\t26\ttests\ta\ta/tests',
    'Flat directories: 3 over 25 (2 warn, 1 excepted)',
  ]);
  assert.deepEqual(flatReportAnnotations(report), [
    '::warning title=Flat directory::src has 30 direct files (> 25)',
    '::warning title=Flat directory::a/tests has 26 direct files (> 25)',
  ]);
  assert.deepEqual(
    flatReportAnnotations({ threshold: 25, rows: [], warnings: ['50% done\nnext'] }),
    ['::warning title=Layout allowlist::50%25 done%0Anext']
  );
  const many = flatDirectoryReport(
    Array.from({ length: 12 }, (_, i) => filesIn(`p${i}/src`, 26)).flat()
  );
  const annotations = flatReportAnnotations(many);
  assert.equal(annotations.length, 11);
  assert.match(annotations[10], /12 directories over 25 direct files; 2 more/);
});

test('flat report rows never change the errors of checkLayout', () => {
  const tree = [...files, ...filesIn('a/src/flat', 40)];
  assert.ok(flatDirectoryReport(tree).rows.length > 0);
  assert.deepEqual(checkLayout(tree, rules).errors, []);
});

const here = fileURLToPath(new URL('.', import.meta.url));

/** Run the CLI in a throwaway git repository holding `tree` and `allowlist`. */
function runCli(tree, allowlist, githubActions = '') {
  const root = mkdtempSync(join(tmpdir(), 'check-layout-'));
  try {
    mkdirSync(join(root, 'tools/test'), { recursive: true });
    for (const name of ['check-layout.mjs', 'workspaces.mjs'])
      copyFileSync(join(here, name), join(root, 'tools/test', name));
    writeFileSync(join(root, 'tools/test/layout-allowlist.json'), JSON.stringify(allowlist));
    for (const file of tree) {
      mkdirSync(join(root, file, '..'), { recursive: true });
      writeFileSync(join(root, file), '');
    }
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', '-A'], { cwd: root });
    const env = { ...process.env, GITHUB_ACTIONS: githubActions };
    return spawnSync(process.execPath, ['tools/test/check-layout.mjs'], {
      cwd: root,
      encoding: 'utf8',
      env,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('CLI: flat directories warn with exit code 0; a new duplicate still fails', () => {
  const allowlist = {
    forbiddenPaths: {},
    accepted: {},
    baseline: {},
    flatDirectoryExceptions: [{ path: 'a/src/gone', reason: 'r' }],
  };
  const flat = runCli([...filesIn('a/src/flat', 26), 'a/tests/flat/x.ts'], allowlist);
  assert.equal(flat.status, 0, flat.stderr);
  assert.equal(flat.stderr, '');
  assert.match(flat.stdout, /src\/tests mirror pairs accepted automatically/);
  assert.match(flat.stdout, /^WARN\t26\tsrc\ta\ta\/src\/flat$/m);
  assert.match(flat.stdout, /^WARN flatDirectoryExceptions: a\/src\/gone: stale/m);
  assert.doesNotMatch(flat.stdout, /::warning/);
  const annotated = runCli(filesIn('a/src/flat', 26), allowlist, 'true');
  assert.equal(annotated.status, 0, annotated.stderr);
  assert.match(annotated.stdout, /^::warning title=Flat directory::a\/src\/flat has 26/m);

  const duplicate = runCli(['a/src/x/a.ts', 'b/tests/x/a.ts'], allowlist);
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /New duplicate "x": a\/src\/x, b\/tests\/x/);

  // A malformed exceptions table only warns.
  const broken = runCli(filesIn('a/src/flat', 26), { ...allowlist, flatDirectoryExceptions: 7 });
  assert.equal(broken.status, 0, broken.stderr);
  assert.match(broken.stdout, /^WARN flatDirectoryExceptions: must be an array$/m);
});

test('the real allowlist is valid, and its flat-directory exceptions are well formed', () => {
  const allowlist = JSON.parse(readFileSync(join(here, 'layout-allowlist.json'), 'utf8'));
  assert.deepEqual(Object.keys(allowlist).sort(), [
    'accepted',
    'baseline',
    'flatDirectoryExceptions',
    'forbiddenPaths',
  ]);
  assert.ok(Array.isArray(allowlist.flatDirectoryExceptions));
  for (const exception of allowlist.flatDirectoryExceptions) {
    assert.deepEqual(
      Object.keys(exception).filter((key) => !['path', 'reason', 'recursive'].includes(key)),
      []
    );
    assert.match(exception.path, /(^|\/)(src|tests)(\/|$)/);
    assert.ok(exception.reason.trim());
    if ('recursive' in exception) assert.equal(typeof exception.recursive, 'boolean');
  }
  const paths = allowlist.flatDirectoryExceptions.map((exception) => exception.path);
  assert.equal(new Set(paths).size, paths.length);
});
