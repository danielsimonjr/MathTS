import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  classifyRecord,
  MAX_SIGNATURE_LENGTH,
  normalizeWhitespaceAndBound,
  computeGapLists,
  parseFunctionsReferenceNames,
  mapDeclarationPathToSource,
  packageOfPath,
  packageRootEntryKey,
  assembleInventoryRecords,
  summarizeInventory,
  renderFunctionInventoryMarkdown,
} from './function-inventory.ts';

test('long module paths leave the Promise return type visible to reference pages', () => {
  const qualifier = `import("${'nested/'.repeat(20)}gpu").`;
  const signature = `(op: ${qualifier}ReduceOp, options?: ${qualifier}Options): Promise<number | null>`;
  assert.ok(signature.length > MAX_SIGNATURE_LENGTH);
  assert.equal(
    normalizeWhitespaceAndBound(signature),
    '(op: ReduceOp, options?: Options): Promise<number | null>'
  );
  const short = '(op: import("gpu").ReduceOp): Promise<number>';
  assert.equal(normalizeWhitespaceAndBound(short), short);
  assert.equal(normalizeWhitespaceAndBound('x'.repeat(500)).length, MAX_SIGNATURE_LENGTH);
});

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
    mkdirSync(join(root, 'cas/src/domain'), { recursive: true });
    writeFileSync(join(root, 'cas/src/domain/index.ts'), 'export {};\n');
    assert.equal(
      mapDeclarationPathToSource(
        root,
        join(root, 'functions/dist/declarations/cas/src/domain/index.d.ts')
      ),
      'cas/src/domain/index.ts'
    );
    mkdirSync(join(root, 'core/src/math'), { recursive: true });
    mkdirSync(join(root, 'core/dist/math'), { recursive: true });
    mkdirSync(join(root, 'typed-function/src'), { recursive: true });
    mkdirSync(join(root, 'typed-function/dist'), { recursive: true });
    writeFileSync(join(root, 'core/src/math/add.ts'), 'export function add() {}\n');
    writeFileSync(join(root, 'typed-function/src/mathts-typed.ts'), 'export function typed() {}\n');

    assert.equal(
      mapDeclarationPathToSource(root, join(root, 'core/dist/math/add.d.ts')),
      'core/src/math/add.ts'
    );
    assert.equal(
      mapDeclarationPathToSource(root, join(root, 'typed-function/dist/mathts-typed.d.ts')),
      'typed-function/src/mathts-typed.ts'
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
  assert.equal(packageOfPath('/repo', 'packages/example/src/index.ts'), 'packages/example');
  assert.equal(packageOfPath('/repo', 'functions/src/typed/add.ts'), 'functions');
  assert.equal(packageOfPath('/repo', 'typed-function/src/index.ts'), 'typed-function');
});

test('assembleInventoryRecords merges identical declarations across surfaces and keeps aliases distinct', () => {
  const surfaces = {
    functionsExport: ['max', 'amax', 'pi', 'ghost'],
    expressionScope: ['max', 'pi', 'ghost'],
    compatAll: ['max'],
    packageRoot: [],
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
    packageRoot: false,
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
    packageRoot: false,
  });

  const summary = summarizeInventory(
    { functionsExport: 4, expressionScope: 3, compatAll: 1, packageRoot: 0 },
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

test('a package-root record carries the new surface flag and its real package and category', () => {
  const entry = {
    npmName: '@danielsimonjr/mathts-tensor',
    subpath: null,
    package: 'tensor',
    declarationFile: 'tensor/dist/index.d.ts',
    names: ['matMul', 'einsum'],
  };
  const surfaces = {
    functionsExport: ['matMul'],
    expressionScope: [],
    compatAll: [],
    packageRoot: [entry],
    runtimeTypes: new Map([
      ['matMul', 'function'],
      ['einsum', 'function'],
    ]),
    source: 'runtime',
  };
  const matMulRes = {
    sourceFile: 'tensor/src/math/matmul.ts',
    package: 'tensor',
    category: 'math',
    kind: 'function',
    canonicalName: 'matMul',
    aliasOf: null,
    signatures: ['(a: Tensor, b: Tensor): Tensor'],
  };
  const resolved = {
    functionsExport: new Map([
      [
        'matMul',
        { ...matMulRes, sourceFile: 'functions/src/typed/matmul.ts', package: 'functions' },
      ],
    ]),
    expressionScope: new Map(),
    compatAll: new Map(),
  };
  const packageRootResolved = new Map([
    [
      packageRootEntryKey(entry),
      new Map([
        ['matMul', matMulRes],
        [
          'einsum',
          { ...matMulRes, sourceFile: 'tensor/src/math/einsum.ts', canonicalName: 'einsum' },
        ],
      ]),
    ],
  ]);

  const records = assembleInventoryRecords(surfaces, resolved, packageRootResolved);
  const einsum = records.find((r) => r.name === 'einsum');
  assert.equal(einsum.package, 'tensor');
  assert.equal(einsum.category, 'math');
  assert.equal(einsum.surfaces.packageRoot, true);
  assert.equal(einsum.surfaces.functionsExport, false);
  assert.deepEqual(einsum.signatures, ['(a: Tensor, b: Tensor): Tensor']);

  // The same name on two declarations is two records: the functions-package export and the
  // tensor package root's own export. Each carries the surface that found it.
  const matMuls = records.filter((r) => r.name === 'matMul');
  assert.equal(matMuls.length, 2);
  assert.deepEqual(
    matMuls.map((r) => [r.package, r.surfaces.functionsExport, r.surfaces.packageRoot]).sort(),
    [
      ['functions', true, false],
      ['tensor', false, true],
    ]
  );
});

test('a package-root entry that shares a declaration adds the flag to the existing record', () => {
  const entry = {
    npmName: '@danielsimonjr/mathts-units',
    subpath: null,
    package: 'units',
    declarationFile: 'units/dist/index.d.ts',
    names: ['Unit'],
  };
  const surfaces = {
    functionsExport: [],
    expressionScope: [],
    compatAll: ['Unit'],
    packageRoot: [entry],
    runtimeTypes: new Map([['Unit', 'function']]),
    source: 'runtime',
  };
  const unitRes = {
    sourceFile: 'core/src/types/unit.ts',
    package: 'core',
    category: 'types',
    kind: 'class',
    canonicalName: 'Unit',
    aliasOf: null,
    signatures: ['new (value: number, unitStr: string)'],
  };
  const resolved = {
    functionsExport: new Map(),
    expressionScope: new Map(),
    compatAll: new Map([['Unit', unitRes]]),
  };
  const packageRootResolved = new Map([[packageRootEntryKey(entry), new Map([['Unit', unitRes]])]]);

  const records = assembleInventoryRecords(surfaces, resolved, packageRootResolved);
  assert.equal(records.length, 1, 'one declaration is one record, whatever reaches it');
  assert.deepEqual(records[0].surfaces, {
    functionsExport: false,
    expressionScope: false,
    compatAll: true,
    packageRoot: true,
  });
  assert.equal(records[0].package, 'core');
});

test('packageRootEntryKey separates two entries of one package', () => {
  const root = {
    npmName: '@danielsimonjr/mathts-statistics',
    subpath: null,
    package: 'statistics',
    declarationFile: 'statistics/dist/index.d.ts',
    names: [],
  };
  const kernels = { ...root, subpath: './kernels', declarationFile: 'statistics/dist/native.d.ts' };
  assert.notEqual(packageRootEntryKey(root), packageRootEntryKey(kernels));
  assert.equal(
    packageRootEntryKey(root),
    ['statistics', '.', '@danielsimonjr/mathts-statistics'].join('\u0000')
  );
  assert.equal(
    packageRootEntryKey(kernels),
    ['statistics', './kernels', '@danielsimonjr/mathts-statistics'].join('\u0000')
  );
});

test('the shared declaration directory does not cost a public overload its return type', () => {
  const module =
    '../../../node_modules/@danielsimonjr/mathts-functions/dist/declarations/functions/src/support/evaluate.js';
  const signature = `(expression: readonly string[], options?: import("../instance/instance-api.js").CompatEvaluateOptions): import("${module}").CompiledExpressionResult[]`;
  assert.ok(signature.length > MAX_SIGNATURE_LENGTH);
  assert.equal(
    normalizeWhitespaceAndBound(signature),
    '(expression: readonly string[], options?: CompatEvaluateOptions): CompiledExpressionResult[]'
  );
});
