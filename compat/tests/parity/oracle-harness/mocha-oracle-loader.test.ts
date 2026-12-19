/**
 * The mocha oracle loader must never let a mathjs source module run in place of compat
 * (#1785, #1836).
 *
 * The full oracle needs a checkout of the mathjs sources, which CI does not have. This test
 * needs none: it builds a stand-in "mathjs checkout" whose every `src/` module THROWS when
 * it is evaluated, and runs scripts through the real loader in a child `node`. A redirected
 * import must be the compat export; an import that the loader does not list must be refused.
 * Before #1836 the loader let `src/utils/is.js`, `src/utils/object.js` and
 * `src/type/unit/physicalConstants.js` through, so those tests ran mathjs code.
 *
 * A second stand-in checkout pins the runner of the whole mathjs unit suite
 * (`run-mocha-suite.mjs`). Its `node_modules/mocha` is a small script that runs the
 * `it` calls of one file through the real reporter (`mocha-suite-reporter.cjs`).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { realNode } from '../../helpers/real-node.js';

const compatRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const scripts = join(compatRoot, 'scripts', 'oracle');
const distIndex = join(compatRoot, 'dist/index.js');
const register = new URL('../../../scripts/oracle/mocha-oracle-register.mjs', import.meta.url).href;
const suiteRunner = join(scripts, 'run-mocha-suite.mjs');
const MARK = '[mathjs internal, not applicable to compat]';

/** Every mathjs `src/` module that a pinned oracle test file imports (v15.3.0). */
const IMPORTED_BY_PINNED_TESTS = [
  'src/defaultInstance.js',
  'src/error/ArgumentsError.js',
  'src/error/DimensionError.js',
  'src/expression/embeddedDocs/embeddedDocs.js',
  'src/type/unit/physicalConstants.js',
  'src/utils/is.js',
  'src/utils/map.js',
  'src/utils/object.js',
];

/** The mathjs `src/` modules that the public-API tests of the whole unit suite add. */
const IMPORTED_BY_THE_WHOLE_SUITE = [
  'src/constants.js',
  'src/core/create.js',
  'src/error/IndexError.js',
  'src/expression/embeddedDocs/embeddedDocs.js',
  'src/type/bignumber/BigNumber.js',
  'src/type/complex/Complex.js',
  'src/utils/array.js',
  'src/utils/factory.js',
  'src/utils/map.js',
  'src/utils/number.js',
];

/** mathjs `src/` modules with no public export: a test file that imports one is skipped. */
const NOT_APPLICABLE = [
  'src/expression/keywords.js',
  'src/expression/operators.js',
  'src/expression/transform/utils/lastDimToZeroBase.js',
  'src/function/algebra/sparse/csLu.js',
  'src/function/algebra/sparse/csPermute.js',
  'src/function/algebra/sparse/csSqr.js',
  'src/plain/number/arithmetic.js',
  'src/type/matrix/utils/broadcast.js',
  'src/utils/bignumber/constants.js',
  'src/utils/bignumber/formatter.js',
  'src/utils/bignumber/nearlyEqual.js',
  'src/utils/collection.js',
  'src/utils/customs.js',
  'src/utils/function.js',
  'src/utils/latex.js',
  'src/utils/optimizeCallback.js',
  'src/utils/string.js',
];

const POISON = "throw new Error('POISON: a mathjs source module was evaluated');\n";

/**
 * Stands in for `mocha --reporter <module> --reporter-option output=<file> <test file>`:
 * it runs the `it` calls of the file and drives the REAL reporter of the suite runner with
 * the runner events of mocha.
 */
const FAKE_MOCHA = `import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2);
const output = args[args.indexOf('--reporter-option') + 1].replace('output=', '');
const Reporter = createRequire(import.meta.url)(args[args.indexOf('--reporter') + 1]);
const runner = new EventEmitter();
new Reporter(runner, { reporterOptions: { output } });
const tests = [];
globalThis.it = (title, fn) => tests.push({ title, fn });
globalThis.it.skip = (title) => tests.push({ title });
await import(pathToFileURL(resolve(args.at(-1))).href);
let failed = 0;
for (const { title, fn } of tests) {
  const test = { fullTitle: () => title };
  if (fn === undefined) {
    runner.emit('pending', test);
    continue;
  }
  try {
    await fn();
    runner.emit('pass', test);
  } catch (err) {
    failed += 1;
    runner.emit('fail', test, err);
  }
}
runner.emit('end');
process.exit(failed > 0 ? 1 : 0);
`;

interface SuiteFile {
  file: string;
  status: string;
  passing?: number;
  pending?: number;
  failing?: number;
  internal?: number;
  reason?: string;
  import?: { module: string; names: string[]; reason: string };
  failures?: {
    title: string;
    error: string;
    message: string;
    internal: boolean;
    operator?: string;
    actual?: string;
    expected?: string;
  }[];
}

interface SuiteReport {
  mathjsVersion: string;
  totals: Record<string, number>;
  files: SuiteFile[];
}

let fakeMathjs = '';
let fakeCheckout = '';

function writeModuleIn(root: string, relativePath: string, source: string): void {
  const file = join(root, relativePath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, source);
}

function writeModule(relativePath: string, source: string): void {
  writeModuleIn(fakeMathjs, relativePath, source);
}

function runThroughLoader(script: string, env: NodeJS.ProcessEnv = {}): SpawnSyncReturns<string> {
  return spawnSync(realNode(), ['--import', register, join(fakeMathjs, script)], {
    cwd: fakeMathjs,
    env: { ...process.env, MATHTS_COMPAT_DIST: distIndex, MATHJS_SOURCE_ROOT: fakeMathjs, ...env },
    encoding: 'utf8',
  });
}

function runSuite(root: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync(realNode(), [suiteRunner, ...args], {
    env: { ...process.env, MATHTS_COMPAT_DIST: distIndex, MATHJS_SOURCE_ROOT: root },
    encoding: 'utf8',
  });
}

function readReport(path: string): SuiteReport {
  return JSON.parse(readFileSync(path, 'utf8')) as SuiteReport;
}

function byName(report: SuiteReport, name: string): SuiteFile {
  const found = report.files.find((file) => file.file.endsWith(`/${name}`));
  if (found === undefined) throw new Error(`the report has no file ${name}`);
  return found;
}

beforeAll(() => {
  fakeMathjs = mkdtempSync(join(tmpdir(), 'mathts-oracle-loader-'));
  const poisoned = [
    ...IMPORTED_BY_PINNED_TESTS,
    ...IMPORTED_BY_THE_WHOLE_SUITE,
    ...NOT_APPLICABLE,
    'src/function/arithmetic/gcd.js',
  ];
  for (const path of poisoned) writeModule(path, POISON);
  writeModule(
    'test/redirected.mjs',
    `import math from '../src/defaultInstance.js';
import { create, all } from '../src/core/create.js';
import { factory } from '../src/utils/factory.js';
import { ArgumentsError } from '../src/error/ArgumentsError.js';
import { DimensionError } from '../src/error/DimensionError.js';
import { IndexError } from '../src/error/IndexError.js';
import { isCollection, isBigNumber, isFraction } from '../src/utils/is.js';
import { hasOwnProperty } from '../src/utils/object.js';
import { createAvogadro, createJosephson } from '../src/type/unit/physicalConstants.js';
import { createMap, toObject, ObjectWrappingMap, PartitionedMap } from '../src/utils/map.js';
import { createE, createTau } from '../src/constants.js';
import { createBigNumberClass } from '../src/type/bignumber/BigNumber.js';
import { createComplexClass } from '../src/type/complex/Complex.js';
import { embeddedDocs } from '../src/expression/embeddedDocs/embeddedDocs.js';
import * as compat from ${JSON.stringify(pathToFileURL(distIndex).href)};

const dependencies = {
  config: { number: 'number', precision: 64, relTol: 1e-12 },
  BigNumber: math.BigNumber,
  Unit: math.Unit,
};
console.log(JSON.stringify({
  defaultIsCompat: math === compat.default,
  createIsCompat: create === compat.create && all === compat.all,
  factoryIsCompat: factory === compat.factory,
  errorsAreCompat:
    ArgumentsError === compat.ArgumentsError &&
    DimensionError === compat.DimensionError &&
    IndexError === compat.IndexError,
  predicatesAreCompat:
    isCollection === compat.isCollection &&
    isBigNumber === compat.isBigNumber &&
    isFraction === compat.isFraction,
  constantFactoryIsCompat: createAvogadro === compat.createAvogadro,
  constantsAreCompat: createE === compat.createE && createTau === compat.createTau,
  classFactoriesAreCompat:
    createBigNumberClass === compat.createBigNumberClass &&
    createComplexClass === compat.createComplexClass,
  embeddedDocsIsThePublicDocs: embeddedDocs === compat.docs && 'sin' in embeddedDocs,
  josephsonIsNotACompatExport: !('createJosephson' in compat),
  josephson: createJosephson(dependencies).toString(),
  hasOwnProperty: [hasOwnProperty({ a: 1 }, 'a'), hasOwnProperty({ a: 1 }, 'toString')],
  hasOwnPropertyIsNotACompatExport: !('hasOwnProperty' in compat),
  gcd: math.gcd(12n, 8n),
  // #1786: the scope helpers are the MathTS classes that compat recognises, and the
  // scope helper createMap is not the mathjs factory of the same public name.
  scopeHelpers: [
    toObject(createMap({ a: 1 })),
    math.isObjectWrappingMap(createMap({ a: 1 })),
    math.isObjectWrappingMap(new ObjectWrappingMap({})),
    math.isPartitionedMap(new PartitionedMap(new Map(), new Map(), new Set(['x']))),
    createMap !== compat.createMap,
    !('toObject' in compat) && !('PartitionedMap' in compat),
  ],
  embeddedDocsAreCompatDocs: embeddedDocs === compat.docs && !('embeddedDocs' in compat),
}));
`
  );
  writeModule(
    'test/stand-ins.mjs',
    `import * as arrayModule from '../src/utils/array.js';
import * as mapModule from '../src/utils/map.js';
import * as objectModule from '../src/utils/object.js';
import * as numberModule from '../src/utils/number.js';
import { factory, sortFactories, isFactory } from '../src/utils/factory.js';
import * as compat from ${JSON.stringify(pathToFileURL(distIndex).href)};

const message = (fn) => {
  try {
    fn();
    return 'did not throw';
  } catch (err) {
    return err.message;
  }
};
const scope = mapModule.createMap({ a: 1 });
const sameMap = new Map();
console.log(JSON.stringify({
  // A stand-in module exports the listed names only: no compat function of the same name.
  arrayExports: Object.keys(arrayModule),
  mapExports: Object.keys(mapModule).sort(),
  objectExports: Object.keys(objectModule),
  numberExports: Object.keys(numberModule),
  flattenIsNotMathFlatten: arrayModule.flatten !== compat.flatten,
  flatten: arrayModule.flatten([1, [2, [3, [4]]]]),
  createMapIsNotTheMapFactory: mapModule.createMap !== compat.createMap,
  createMap: [scope instanceof Map, scope.get('a'), mapModule.createMap(sameMap) === sameMap],
  toObject: mapModule.toObject(new Map([['x', 2]])),
  factoryIsCompat: factory === compat.factory,
  partitionedMap: message(() => new mapModule.PartitionedMap(new Map(), new Map(), new Set())),
  objectWrappingMap: message(() => new mapModule.ObjectWrappingMap({})),
  numberFormat: message(() => numberModule.format(1)),
  sortFactories: message(() => sortFactories([])),
  isFactory: message(() => isFactory({})),
}));
`
  );
  writeModule(
    'test/leak.mjs',
    "import '../src/function/arithmetic/gcd.js';\nconsole.log('ran');\n"
  );
  writeModule(
    'test/internal-module.mjs',
    "import { deepMap } from '../src/utils/collection.js';\nconsole.log(typeof deepMap);\n"
  );
  writeModule(
    'test/outside-src.mjs',
    "import { helper } from '../tools/helper.js';\nconsole.log(helper());\n"
  );
  writeModule('tools/helper.js', "export const helper = () => 'tools are not mathjs src';\n");

  // The stand-in checkout of the suite runner: mathjs 15.3.0 by its package.json, a mocha
  // stand-in, poisoned `src/` modules and six test files, one per status.
  fakeCheckout = mkdtempSync(join(tmpdir(), 'mathts-oracle-suite-'));
  const write = (path: string, source: string): void => writeModuleIn(fakeCheckout, path, source);
  write('package.json', JSON.stringify({ name: 'mathjs', version: '15.3.0', type: 'module' }));
  write('node_modules/mocha/package.json', JSON.stringify({ name: 'mocha', type: 'module' }));
  write('node_modules/mocha/bin/mocha.js', FAKE_MOCHA);
  for (const path of poisoned) write(path, POISON);
  write(
    'test/unit-tests/fast/passes.test.js',
    `import math from '../../../src/defaultInstance.js';
it('adds', () => {
  if (math.add(1, 2) !== 3) throw new Error('compat add is wrong');
});
it('subtracts', () => {
  if (math.subtract(3, 2) !== 1) throw new Error('compat subtract is wrong');
});
`
  );
  write(
    'test/unit-tests/fast/fails.test.js',
    `import assert from 'node:assert';
import math from '../../../src/defaultInstance.js';
import { sortFactories } from '../../../src/utils/factory.js';
it('passes', () => {
  if (math.add(1, 2) !== 3) throw new Error('compat add is wrong');
});
it('fails on a value', () => {
  throw new Error('Expected values to be strictly equal: 1 !== 2 ' + 'x'.repeat(400));
});
it('touches a mathjs internal', () => {
  sortFactories([]);
});
it('fails on a bigint, which JSON cannot hold', () => {
  assert.strictEqual(math.bigint(4), 5n);
});
it('fails on a type', () => {
  assert.deepStrictEqual(math.complex(1, 2), { re: 1, im: 2 });
});
it.skip('is pending', () => {});
`
  );
  write(
    'test/unit-tests/fast/unmapped.test.js',
    "import '../../../src/function/arithmetic/gcd.js';\nit('never runs', () => {});\n"
  );
  write(
    'test/unit-tests/fast/utils/collection.test.js',
    `import {
  deepMap, // eslint-disable-line camelcase
  reduce
} from '../../../../src/utils/collection.js';
it('never runs', () => deepMap(reduce));
`
  );
  write(
    'test/unit-tests/fast/utils/map.test.js',
    "import { createMap, assign } from '../../../../src/utils/map.js';\nit('runs', () => createMap(assign && {}));\n"
  );
  write('test/unit-tests/fast/not-a-test.js', "throw new Error('not a test file');\n");
  write(
    'test/unit-tests/slow/hangs.test.js',
    'setInterval(() => {}, 1000);\nawait new Promise(() => {});\n'
  );
});

afterAll(() => {
  if (fakeMathjs) rmSync(fakeMathjs, { recursive: true, force: true });
  if (fakeCheckout) rmSync(fakeCheckout, { recursive: true, force: true });
});

describe('mathjs unit oracle loader (#1785, #1836)', () => {
  it('needs the built compat', () => {
    expect(existsSync(distIndex)).toBe(true);
  });

  it('resolves every redirected mathjs src import to compat, and evaluates no mathjs module', () => {
    const result = runThroughLoader('test/redirected.mjs');
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      defaultIsCompat: true,
      createIsCompat: true,
      factoryIsCompat: true,
      errorsAreCompat: true,
      predicatesAreCompat: true,
      constantFactoryIsCompat: true,
      constantsAreCompat: true,
      classFactoriesAreCompat: true,
      embeddedDocsIsThePublicDocs: true,
      josephsonIsNotACompatExport: true,
      // the value that mathjs 15.3.0 `physicalConstants.test.js` expects
      josephson: '4.835978484169836e+14 Hz / V',
      hasOwnProperty: [true, false],
      hasOwnPropertyIsNotACompatExport: true,
      gcd: 4,
      scopeHelpers: [{ a: 1 }, true, true, true, true, true],
      embeddedDocsAreCompatDocs: true,
    });
  });

  it('redirects exactly one pinned test binding and preserves its default and configured helpers', () => {
    const file = 'test/named-subject.mjs';
    writeModule(
      'subject-dist.mjs',
      `export const add = () => 'named';
export default { add: () => 'default', create: () => ({ add: () => 'configured' }) };`
    );
    const env = {
      MATHTS_COMPAT_DIST: join(fakeMathjs, 'subject-dist.mjs'),
      MATHJS_ORACLE_NAMED_BINDINGS: JSON.stringify({ [file]: 'add' }),
    };
    const declaration = 'const add = math.add';
    writeModule(
      file,
      `import math from '../src/defaultInstance.js';
${declaration}
console.log(add(), math.add(), math.create().add());`
    );
    const valid = runThroughLoader(file, env);
    expect(valid.status, valid.stderr).toBe(0);
    expect(valid.stdout.trim()).toBe('named default configured');
    for (const source of ['', declaration + '\n' + declaration]) {
      writeModule(file, source);
      const result = runThroughLoader(file, env);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Expected exactly one named oracle binding');
    }
  });

  it('gives a mathjs-internal name a helper, or a function that throws the not-applicable mark', () => {
    const result = runThroughLoader('test/stand-ins.mjs');
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    const out = JSON.parse(result.stdout) as Record<string, unknown>;
    // utils/array.js is a compat module now: its names are the whole compat surface.
    expect(out.arrayExports).toEqual(expect.arrayContaining(['flatten', 'resize']));
    expect(out).toMatchObject({
      mapExports: ['ObjectWrappingMap', 'PartitionedMap', 'assign', 'createMap', 'toObject'],
      objectExports: ['hasOwnProperty'],
      flattenIsNotMathFlatten: true,
      flatten: [1, 2, 3, 4],
      createMapIsNotTheMapFactory: true,
      // As in mathjs, an object scope is wrapped (an ObjectWrappingMap), not copied into a Map.
      createMap: [false, 1, true],
      toObject: { x: 2 },
      factoryIsCompat: true,
    });
    // utils/number.js is a compat module now, so its `format` is the public one.
    expect(out.numberExports).toEqual(expect.arrayContaining(['format']));
    for (const name of ['sortFactories', 'isFactory']) {
      expect(out[name]).toContain(MARK);
    }
  });

  it('refuses a mathjs src import that is not redirected', () => {
    const result = runThroughLoader('test/leak.mjs');
    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('/src/function/arithmetic/gcd.js');
    expect(result.stderr).toContain('not redirected to compat');
    expect(result.stderr).not.toContain('POISON');
  });

  it('refuses a mathjs-internal module', () => {
    const internalModule = runThroughLoader('test/internal-module.mjs');
    expect(internalModule.status).not.toBe(0);
    expect(internalModule.stdout).toBe('');
    expect(internalModule.stderr).toContain('mathjs-internal module /src/utils/collection.js');
    expect(internalModule.stderr).toContain('not applicable to compat');
    expect(internalModule.stderr).not.toContain('POISON');
  });

  it('leaves modules outside the mathjs src folder alone (test helpers of mathjs tools/)', () => {
    const result = runThroughLoader('test/outside-src.mjs');
    expect(result.stderr).toBe('');
    expect(result.stdout.trim()).toBe('tools are not mathjs src');
  });

  it('lists every mathjs src module that the oracle files import', () => {
    const loader = readFileSync(join(scripts, 'mocha-oracle-loader.mjs'), 'utf8');
    for (const path of [
      ...IMPORTED_BY_PINNED_TESTS,
      ...IMPORTED_BY_THE_WHOLE_SUITE,
      ...NOT_APPLICABLE,
    ]) {
      expect(loader).toContain(`'/${path}'`);
    }
  });

  it('the runner refuses to run without a mathjs checkout and without a tally', () => {
    const runner = join(scripts, 'run-mocha-oracle.mjs');
    const env = { ...process.env, MATHTS_COMPAT_DIST: distIndex };
    const noRoot = spawnSync(realNode(), [runner, 'matrix'], {
      env: { ...env, MATHJS_SOURCE_ROOT: '' },
      encoding: 'utf8',
    });
    expect(noRoot.status).toBe(2);
    expect(noRoot.stderr).toContain('MATHJS_SOURCE_ROOT');

    // The stand-in has no package.json and no mocha: not a mathjs checkout.
    const notACheckout = spawnSync(realNode(), [runner, 'matrix'], {
      env: { ...env, MATHJS_SOURCE_ROOT: fakeMathjs },
      encoding: 'utf8',
    });
    expect(notACheckout.status).toBe(2);
    expect(notACheckout.stderr).toContain('not a mathjs checkout');

    const badSuite = spawnSync(realNode(), [runner, 'nope'], { env, encoding: 'utf8' });
    expect(badSuite.status).toBe(2);
  });
});

describe('runner of the whole mathjs unit suite', () => {
  it('refuses to run without a checkout, on another mathjs version, and without a test file', () => {
    const noRoot = runSuite('', []);
    expect(noRoot.status).toBe(2);
    expect(noRoot.stderr).toContain('MATHJS_SOURCE_ROOT');

    const notACheckout = runSuite(fakeMathjs, []);
    expect(notACheckout.status).toBe(2);
    expect(notACheckout.stderr).toContain('not a mathjs checkout');

    const packageJson = join(fakeCheckout, 'package.json');
    const pinned = readFileSync(packageJson, 'utf8');
    writeFileSync(packageJson, pinned.replace('15.3.0', '15.2.0'));
    const otherVersion = runSuite(fakeCheckout, []);
    writeFileSync(packageJson, pinned);
    expect(otherVersion.status).toBe(2);
    expect(otherVersion.stderr).toContain('is mathjs 15.2.0; the suite pins 15.3.0');

    const noFile = runSuite(fakeCheckout, ['--only', 'no-such-file']);
    expect(noFile.status).toBe(2);

    const badOption = runSuite(fakeCheckout, ['--nope', '1']);
    expect(badOption.status).toBe(2);
  });

  it('records each file as ran, not applicable or crashed at import, and fails on a failure', () => {
    const out = join(fakeCheckout, 'fast.json');
    const result = runSuite(fakeCheckout, ['--only', '/fast/', '--out', out]);
    expect(result.status).toBe(1);
    const report = readReport(out);
    expect(report.mathjsVersion).toBe('15.3.0');
    // `not-a-test.js` is not a `*.test.js` file.
    expect(report.files.map((file) => file.file)).toEqual([
      'test/unit-tests/fast/fails.test.js',
      'test/unit-tests/fast/passes.test.js',
      'test/unit-tests/fast/unmapped.test.js',
      'test/unit-tests/fast/utils/collection.test.js',
      'test/unit-tests/fast/utils/map.test.js',
    ]);
    expect(report.totals).toEqual({
      files: 5,
      filesRan: 3,
      filesNotApplicable: 1,
      filesCrashedAtImport: 1,
      filesTimedOut: 0,
      filesWithFailures: 1,
      passing: 4,
      pending: 1,
      failing: 3,
      internal: 1,
    });

    expect(byName(report, 'passes.test.js')).toMatchObject({
      status: 'ran',
      passing: 2,
      failing: 0,
      internal: 0,
      failures: [],
    });

    const fails = byName(report, 'fails.test.js');
    expect(fails).toMatchObject({ status: 'ran', passing: 1, pending: 1, failing: 3, internal: 1 });
    const [value, internal, bigint, type] = fails.failures ?? [];
    expect(value).toMatchObject({ title: 'fails on a value', error: 'Error', internal: false });
    // The message is cut to 300 characters plus the ellipsis.
    expect(value?.message.length).toBe(301);
    expect(internal).toMatchObject({ title: 'touches a mathjs internal', internal: true });
    expect(internal?.message).toContain(MARK);
    // Both sides of an assertion are recorded; mocha's `json` reporter dies on the bigint.
    expect(bigint).toMatchObject({
      title: 'fails on a bigint, which JSON cannot hold',
      error: 'AssertionError',
      operator: 'strictEqual',
      actual: '4n',
      expected: '5n',
      internal: false,
    });
    expect(type).toMatchObject({ operator: 'deepStrictEqual', expected: '{ re: 1, im: 2 }' });
    expect(type?.actual).toContain('Complex');

    const unmapped = byName(report, 'unmapped.test.js');
    expect(unmapped.status).toBe('crashed-at-import');
    expect(unmapped.reason).toContain('/src/function/arithmetic/gcd.js');
    expect(unmapped.reason).toContain('not redirected to compat');

    // A module with no public export; the import spans lines and carries a comment.
    expect(byName(report, 'collection.test.js')).toEqual({
      file: 'test/unit-tests/fast/utils/collection.test.js',
      status: 'not-applicable',
      import: {
        module: '/src/utils/collection.js',
        names: ['deepMap', 'reduce'],
        reason: 'the collection helpers (deepMap, deepForEach, reduce)',
      },
    });
    // `assign` of utils/map.js is redirected now, so the file runs.
    expect(byName(report, 'map.test.js')).toMatchObject({ status: 'ran', passing: 1, failing: 0 });
    expect(result.stdout).not.toContain('POISON');
  });

  it('with a baseline, passes only when every file has the status and tally of the baseline', () => {
    const out = join(fakeCheckout, 'baseline.json');
    expect(runSuite(fakeCheckout, ['--only', '/fast/', '--out', out]).status).toBe(1);
    const same = runSuite(fakeCheckout, ['--only', '/fast/', '--baseline', out]);
    expect(same.stderr).toBe('');
    expect(same.status).toBe(0);

    const report = readReport(out);
    byName(report, 'passes.test.js').passing = 1;
    const drifted = join(fakeCheckout, 'drifted.json');
    writeFileSync(drifted, JSON.stringify(report));
    const differs = runSuite(fakeCheckout, ['--only', '/fast/', '--baseline', drifted]);
    expect(differs.status).toBe(1);
    expect(differs.stderr).toContain('differs from the baseline');
    expect(differs.stderr).toContain('passes.test.js');
  });

  it('stops a file that does not end, and records it as timed out', () => {
    const out = join(fakeCheckout, 'slow.json');
    const result = runSuite(fakeCheckout, [
      '--only',
      '/slow/',
      '--file-timeout-ms',
      '1500',
      '--out',
      out,
    ]);
    expect(result.status).toBe(1);
    const report = readReport(out);
    expect(report.totals).toMatchObject({ files: 1, filesTimedOut: 1, filesRan: 0 });
    expect(report.files[0]).toMatchObject({
      file: 'test/unit-tests/slow/hangs.test.js',
      status: 'timed-out',
      reason: 'no end within 1500 ms',
    });
    expect(result.stderr).toContain('no tally');
  });
});
