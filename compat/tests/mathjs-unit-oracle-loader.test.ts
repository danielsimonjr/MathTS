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
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { realNode } from './helpers/real-node.js';

const compatRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = join(compatRoot, 'scripts');
const distIndex = join(compatRoot, 'dist/index.js');
const register = join(scripts, 'mathjs-unit-oracle-register.mjs');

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

const POISON = "throw new Error('POISON: a mathjs source module was evaluated');\n";

let fakeMathjs = '';

function writeModule(relativePath: string, source: string): void {
  const file = join(fakeMathjs, relativePath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, source);
}

function runThroughLoader(script: string, env: NodeJS.ProcessEnv = {}): SpawnSyncReturns<string> {
  return spawnSync(realNode(), ['--import', register, join(fakeMathjs, script)], {
    cwd: fakeMathjs,
    env: { ...process.env, MATHTS_COMPAT_DIST: distIndex, MATHJS_SOURCE_ROOT: fakeMathjs, ...env },
    encoding: 'utf8',
  });
}

beforeAll(() => {
  fakeMathjs = mkdtempSync(join(tmpdir(), 'mathts-oracle-loader-'));
  for (const path of [
    ...IMPORTED_BY_PINNED_TESTS,
    'src/core/create.js',
    'src/utils/factory.js',
    'src/error/IndexError.js',
    'src/function/arithmetic/gcd.js',
  ]) {
    writeModule(path, POISON);
  }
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
import { embeddedDocs } from '../src/expression/embeddedDocs/embeddedDocs.js';
import * as compat from ${JSON.stringify(distIndex)};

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
    'test/leak.mjs',
    "import '../src/function/arithmetic/gcd.js';\nconsole.log('ran');\n"
  );
  writeModule(
    'test/outside-src.mjs',
    "import { helper } from '../tools/helper.js';\nconsole.log(helper());\n"
  );
  writeModule('tools/helper.js', "export const helper = () => 'tools are not mathjs src';\n");
});

afterAll(() => {
  if (fakeMathjs) rmSync(fakeMathjs, { recursive: true, force: true });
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

  it('refuses a mathjs src import that is not redirected', () => {
    const result = runThroughLoader('test/leak.mjs');
    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('/src/function/arithmetic/gcd.js');
    expect(result.stderr).toContain('not redirected to compat');
    expect(result.stderr).not.toContain('POISON');
  });

  it('leaves modules outside the mathjs src folder alone (test helpers of mathjs tools/)', () => {
    const result = runThroughLoader('test/outside-src.mjs');
    expect(result.stderr).toBe('');
    expect(result.stdout.trim()).toBe('tools are not mathjs src');
  });

  it('lists every mathjs src module that the pinned oracle files import', () => {
    const loader = readFileSync(join(scripts, 'mathjs-unit-oracle-loader.mjs'), 'utf8');
    for (const path of IMPORTED_BY_PINNED_TESTS) {
      expect(loader).toContain(`'/${path}'`);
    }
  });

  it('the runner refuses to run without a mathjs checkout and without a tally', () => {
    const runner = join(scripts, 'run-mathjs-unit-oracle.mjs');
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
