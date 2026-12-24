import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  classifyRecord,
  computeGapLists,
  parseFunctionsReferenceNames,
  mapDeclarationPathToSource,
  packageOfPath,
  assembleInventoryRecords,
  summarizeInventory,
  renderFunctionInventoryMarkdown,
} from './function-inventory.ts';

test('classifyRecord marks callables as function, re-export aliases as alias, others as helper', () => {
  assert.equal(classifyRecord('function', null), 'function');
  assert.equal(classifyRecord('type-guard', null), 'function');
  assert.equal(classifyRecord('function', 'max'), 'alias');
  assert.equal(classifyRecord('type-guard', 'isNaN'), 'alias');
  assert.equal(classifyRecord('class', 'OtherClass'), 'alias');
  assert.equal(classifyRecord('class', null), 'helper');
  assert.equal(classifyRecord('constant', null), 'helper');
});

test('parseFunctionsReferenceNames reads only identifier backticks inside the generated index', () => {
  const md = [
    'Prose outside `ignoredOutside`',
    '<!-- BEGIN GENERATED EXPORT INDEX (tools/generate-functions-reference.mjs) -->',
    '> From `@danielsimonjr/mathts-functions` (3 exports).',
    '`abs` (typed)',
    '`sin`',
    '`abs`',
    '`addScalar` (factories)',
    '<!-- END GENERATED EXPORT INDEX -->',
    'Footer `ignoredAfter`',
  ].join('\n');
  assert.deepEqual(parseFunctionsReferenceNames(md), ['abs', 'addScalar', 'sin']);
});

test('computeGapLists finds non-functions surface names and missing reference docs', () => {
  const gaps = computeGapLists(
    {
      functionsExport: ['add', 'sin', 'hiddenHelper'],
      expressionScope: ['add', 'pi', 'exprOnly'],
      compatAll: ['sin', 'pi', 'compatOnly'],
    },
    ['add', 'sin']
  );
  assert.deepEqual(gaps.notFunctionsExports, [
    { name: 'compatOnly', surfaces: ['compatAll'] },
    { name: 'exprOnly', surfaces: ['expressionScope'] },
    { name: 'pi', surfaces: ['expressionScope', 'compatAll'] },
  ]);
  assert.deepEqual(gaps.missingFromFunctionsReference, ['hiddenHelper']);
});

test('mapDeclarationPathToSource maps dist .d.ts back to src .ts and ignores external files', () => {
  const root = mkdtempSync(join(tmpdir(), 'func-inv-'));
  try {
    mkdirSync(join(root, 'core/src/math'), { recursive: true });
    mkdirSync(join(root, 'core/dist/math'), { recursive: true });
    mkdirSync(join(root, 'packages/typed-function/src'), { recursive: true });
    mkdirSync(join(root, 'packages/typed-function/dist'), { recursive: true });
    writeFileSync(join(root, 'core/src/math/add.ts'), 'export function add() {}\n');
    writeFileSync(
      join(root, 'packages/typed-function/src/typed.ts'),
      'export function typed() {}\n'
    );

    assert.equal(
      mapDeclarationPathToSource(root, join(root, 'core/dist/math/add.d.ts')),
      'core/src/math/add.ts'
    );
    assert.equal(
      mapDeclarationPathToSource(root, join(root, 'packages/typed-function/dist/typed.d.ts')),
      'packages/typed-function/src/typed.ts'
    );
    assert.equal(
      mapDeclarationPathToSource(root, join(root, 'core/dist/generated-only.d.ts')),
      'core/dist/generated-only.d.ts'
    );
    assert.equal(mapDeclarationPathToSource(root, join(root, 'node_modules/foo/index.d.ts')), null);
    assert.equal(mapDeclarationPathToSource(root, '/elsewhere/bar.ts'), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('packageOfPath keeps packages/<name> as two segments', () => {
  assert.equal(packageOfPath('/repo', 'functions/src/typed/add.ts'), 'functions');
  assert.equal(
    packageOfPath('/repo', 'packages/typed-function/src/index.ts'),
    'packages/typed-function'
  );
});

test('assembleInventoryRecords merges identical declarations across surfaces and keeps aliases distinct', () => {
  const surfaces = {
    functionsExport: ['max', 'amax', 'pi', 'ghost'],
    expressionScope: ['max', 'pi', 'ghost'],
    compatAll: ['max'],
    runtimeTypes: new Map([
      ['max', 'function'],
      ['amax', 'function'],
      ['pi', 'number'],
      ['ghost', 'function'],
    ]),
    source: 'runtime',
  };
  const maxRes = {
    sourceFile: 'functions/src/typed/max.ts',
    package: 'functions',
    category: 'typed',
    kind: 'function',
    canonicalName: 'max',
    aliasOf: null,
    signatures: ['(...args: number[]): number'],
  };
  const amaxRes = {
    ...maxRes,
    aliasOf: 'max',
  };
  const piRes = {
    sourceFile: 'core/src/constants.ts',
    package: 'core',
    category: '(root)',
    kind: 'constant',
    canonicalName: 'pi',
    aliasOf: null,
    signatures: [],
  };
  const resolved = {
    functionsExport: new Map([
      ['max', maxRes],
      ['amax', amaxRes],
      ['pi', piRes],
    ]),
    expressionScope: new Map([
      ['max', maxRes],
      ['pi', piRes],
    ]),
    compatAll: new Map([['max', maxRes]]),
  };

  const records = assembleInventoryRecords(surfaces, resolved);
  assert.equal(records.length, 4);

  const byName = new Map(records.map((r) => [r.name, r]));
  assert.deepEqual(byName.get('max').surfaces, {
    functionsExport: true,
    expressionScope: true,
    compatAll: true,
  });
  assert.equal(byName.get('max').classification, 'function');
  assert.equal(byName.get('amax').classification, 'alias');
  assert.equal(byName.get('amax').aliasOf, 'max');
  assert.equal(byName.get('pi').classification, 'helper');
  assert.equal(byName.get('ghost').sourceFile, null);
  assert.equal(byName.get('ghost').kind, 'function');
  assert.deepEqual(byName.get('ghost').surfaces, {
    functionsExport: true,
    expressionScope: true,
    compatAll: false,
  });

  const summary = summarizeInventory(
    { functionsExport: 4, expressionScope: 3, compatAll: 1 },
    records
  );
  assert.deepEqual(summary.byClassification, { function: 2, alias: 1, helper: 1 });
  assert.deepEqual(summary.byKind, { function: 3, class: 0, constant: 1, 'type-guard': 0 });

  const inv = {
    schemaVersion: 1,
    note: 'test',
    summary,
    aliases: [
      {
        name: 'amax',
        aliasOf: 'max',
        package: 'functions',
        category: 'typed',
        surfaces: ['functionsExport'],
      },
    ],
    gaps: {
      notFunctionsExports: [{ name: 'exprOnly', surfaces: ['expressionScope'] }],
      missingFromFunctionsReference: ['ghost'],
    },
    records,
  };
  const md = renderFunctionInventoryMarkdown(inv);
  assert.match(md, /^# Function Inventory\n/);
  assert.match(md, /\| `amax` \| `max` \| functions \| typed \| functionsExport \|/);
  assert.match(md, /\| `exprOnly` \| expressionScope \|/);
  assert.match(md, /- `ghost`/);
  assert.doesNotMatch(md, /\*\*Version\*\*/);
  assert.doesNotMatch(md, /\b\d{4}-\d{2}-\d{2}\b/);
});
