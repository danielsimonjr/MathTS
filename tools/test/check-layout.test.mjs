import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkLayout } from './check-layout.mjs';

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
