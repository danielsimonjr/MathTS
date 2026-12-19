/**
 * Canonical Node ESM loader for running the mathjs v15.3.0 `test/unit-tests` against the
 * built `@danielsimonjr/mathts-compat` (`dist/index.js`).
 *
 * The mathjs unit tests import mathjs by source path (`src/defaultInstance.js`,
 * `src/error/ArgumentsError.js`, `src/utils/is.js`, ...). The run is an oracle for compat
 * only if none of those modules executes: every `src/` import must resolve to compat.
 *
 * - A module of {@link COMPAT_REDIRECTS} resolves to compat `dist/index.js`. The named
 *   imports of the test (`ArgumentsError`, `isCollection`, ...) are then the public compat
 *   exports of the same name, and a name that compat lacks is a link error.
 * - A module of {@link INTERNAL_REDIRECTS} gives a public-API test a mathjs-internal name
 *   that is not on the mathjs public API (so compat must not export it). It resolves to a
 *   stand-in module: helpers of `mocha-oracle-internals.mjs`, aliases of public compat
 *   exports, and names that throw because only mathjs code can provide them.
 * - A module of {@link NOT_APPLICABLE_MODULES} has no public export at all. It is REFUSED:
 *   a test file that imports it tests a mathjs internal, and `run-mocha-suite.mjs`
 *   records the file as not applicable instead of running it.
 * - Any other module under `<mathjs root>/src/` is REFUSED with an error. A new test file
 *   whose import is not listed here cannot silently run mathjs code in place of compat
 *   (the gap of #1836: `is.js`, `object.js` and `physicalConstants.js` were not redirected).
 *
 * Redirecting only `defaultInstance.js` leaves the mathjs error classes on the assertion
 * path and breaks `assert.throws(fn, ArgumentsError)` (class mismatch).
 *
 * Environment: `MATHTS_COMPAT_DIST` (compat `dist/index.js`) and `MATHJS_SOURCE_ROOT` (the
 * checkout of the mathjs v15.3.0 sources). `run-mocha-oracle.mjs` sets both.
 */

import witnesses from './arithmetic-overload-witnesses.json' with { type: 'json' };
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const compatDist = process.env.MATHTS_COMPAT_DIST;
if (!compatDist) {
  throw new Error('MATHTS_COMPAT_DIST must point at compat/dist/index.js');
}
const mathjsRoot = process.env.MATHJS_SOURCE_ROOT;
if (!mathjsRoot) {
  throw new Error('MATHJS_SOURCE_ROOT must point at the mathjs v15.3.0 source checkout');
}

const compatUrl = pathToFileURL(compatDist).href;
const mathjsRootUrl = pathToFileURL(realpathSync(mathjsRoot) + '/');
const mathjsSrcUrl = new URL('src/', mathjsRootUrl).href;
const namedBindings = new Map(
  Object.entries(JSON.parse(process.env.MATHJS_ORACLE_NAMED_BINDINGS ?? '{}')).map(
    ([file, name]) => [new URL(file, mathjsRootUrl).href, name]
  )
);
const witnessFiles = new Map(
  process.env.MATHJS_ORACLE_ARITHMETIC_WITNESSES
    ? Object.keys(witnesses).map((name) => [
        new URL(`test/unit-tests/function/arithmetic/${name}.test.js`, mathjsRootUrl).href,
        name,
      ])
    : []
);
const internalsUrl = new URL('./mocha-oracle-internals.mjs', import.meta.url).href;

/**
 * mathjs `src/` modules whose named exports are public compat exports. Each is re-exported
 * by the mathjs entry (`src/entry/mainAny.js`, `src/factoriesAny.js`) or is the default
 * instance, so every name that a test imports from it is on the mathjs public API.
 */
export const COMPAT_REDIRECTS = [
  '/src/defaultInstance.js',
  '/src/constants.js',
  '/src/type/bignumber/BigNumber.js',
  '/src/type/complex/Complex.js',
  '/src/core/create.js',
  '/src/utils/is.js',
  '/src/error/ArgumentsError.js',
  '/src/error/DimensionError.js',
  '/src/error/IndexError.js',
];

/**
 * mathjs `src/` modules from which a public-API test imports a name that is NOT on the
 * mathjs public API. Per module:
 *
 * - `compat: true`: the module also has public exports; every name not listed below is the
 *   compat export of the same name. Without it the stand-in module exports ONLY the listed
 *   names, so a same-named compat function cannot stand in for a mathjs helper
 *   (`flatten` of `utils/array.js` is not `math.flatten`; `createMap` of `utils/map.js` is
 *   not the factory of `math.map`).
 * - `standIns`: helper names implemented in `mocha-oracle-internals.mjs`. A helper is
 *   never the behaviour under test.
 * - `aliases`: a mathjs source name that the package exports under another public name
 *   (`embeddedDocs` is `docs`): the value is the compat export.
 * - `notApplicable`: names that only mathjs code can provide. Each is a function that
 *   throws {@link NOT_APPLICABLE_MARK} when called or constructed, so the tests that touch
 *   it fail with that mark and the rest of the file still runs against compat.
 */
export const INTERNAL_REDIRECTS = {
  '/src/type/unit/physicalConstants.js': { compat: true, standIns: ['createJosephson'] },
  '/src/utils/factory.js': { compat: true, notApplicable: ['sortFactories', 'isFactory'] },
  '/src/utils/object.js': { standIns: ['hasOwnProperty'] },
  // pickRandom imports its public names through utils/array.js; flatten there is a helper.
  '/src/utils/array.js': { compat: true, standIns: ['flatten'] },
  // #1786: the scope helpers of the expression tests (MathTS core classes, no mathjs code).
  '/src/utils/map.js': {
    standIns: ['createMap', 'toObject', 'ObjectWrappingMap', 'PartitionedMap'],
    notApplicable: ['assign'],
  },
  // The format suite imports the public `format` through utils/number.js.
  '/src/utils/number.js': { compat: true },
  '/src/expression/embeddedDocs/embeddedDocs.js': { aliases: { embeddedDocs: 'docs' } },
};

/**
 * mathjs `src/` modules with no export on the mathjs public API. A test file that imports
 * one tests a mathjs internal, not the public API, and is not applicable to a drop-in
 * library: the runner of the whole suite skips it and records this reason. The loader
 * refuses these modules like any unlisted one.
 */
export const NOT_APPLICABLE_MODULES = {
  '/src/expression/keywords.js': 'the reserved-keyword set of the parser',
  '/src/expression/operators.js': 'the operator precedence table of the parser',
  '/src/expression/transform/utils/lastDimToZeroBase.js': 'a helper of the index transforms',
  '/src/function/algebra/sparse/csLu.js': 'the CSparse LU kernel (public entry: `slu`)',
  '/src/function/algebra/sparse/csPermute.js': 'a CSparse kernel',
  '/src/function/algebra/sparse/csSqr.js': 'a CSparse kernel',
  '/src/plain/number/arithmetic.js': 'the plain-number kernels behind the typed functions',
  '/src/type/matrix/utils/broadcast.js': 'the matrix broadcasting helper',
  '/src/utils/bignumber/constants.js': 'the BigNumber constant helpers',
  '/src/utils/bignumber/formatter.js': 'the BigNumber formatter behind `format`',
  '/src/utils/bignumber/nearlyEqual.js': 'the BigNumber comparison helper',
  '/src/utils/collection.js': 'the collection helpers (deepMap, deepForEach, reduce)',
  '/src/utils/customs.js': 'the sandbox property guards of the expression compiler',
  '/src/utils/function.js': 'the memoize helpers',
  '/src/utils/latex.js': 'the LaTeX symbol helpers behind `toTex`',
  '/src/utils/optimizeCallback.js': 'the callback optimiser of map/forEach/filter',
  '/src/utils/string.js': 'the string helpers behind `format`',
};

/** Starts the message of every error that a `notApplicable` name throws. */
export const NOT_APPLICABLE_MARK = '[mathjs internal, not applicable to compat]';

/**
 * How a mathjs `src/` module resolves. The runner of the whole suite uses it to decide,
 * before a file runs, whether the file is applicable.
 *
 * @param {string} path `/src/...` relative to the mathjs root.
 * @returns {{ kind: 'compat' } | { kind: 'internal', names: string[], compat: boolean } | { kind: 'not-applicable', reason: string } | { kind: 'unmapped' }}
 */
export function classifyModule(path) {
  if (COMPAT_REDIRECTS.includes(path)) return { kind: 'compat' };
  if (Object.hasOwn(INTERNAL_REDIRECTS, path)) {
    const entry = INTERNAL_REDIRECTS[path];
    return {
      kind: 'internal',
      compat: entry.compat === true,
      names: [
        ...(entry.standIns ?? []),
        ...Object.keys(entry.aliases ?? {}),
        ...(entry.notApplicable ?? []),
      ],
    };
  }
  if (Object.hasOwn(NOT_APPLICABLE_MODULES, path)) {
    return { kind: 'not-applicable', reason: NOT_APPLICABLE_MODULES[path] };
  }
  return { kind: 'unmapped' };
}

/**
 * The module that stands in for a module of {@link INTERNAL_REDIRECTS}. A `data:` module
 * may import absolute URLs.
 *
 * @param {string} path
 * @returns {string} A `data:` URL of the module source.
 */
function standInModule(path) {
  const {
    compat = false,
    standIns = [],
    aliases = {},
    notApplicable = [],
  } = INTERNAL_REDIRECTS[path];
  const lines = [];
  if (compat) lines.push(`export * from ${JSON.stringify(compatUrl)};`);
  if (standIns.length > 0) {
    lines.push(`export { ${standIns.join(', ')} } from ${JSON.stringify(internalsUrl)};`);
  }
  const renamed = Object.entries(aliases).map(([name, compatName]) => `${compatName} as ${name}`);
  if (renamed.length > 0) {
    lines.push(`export { ${renamed.join(', ')} } from ${JSON.stringify(compatUrl)};`);
  }
  if (notApplicable.length > 0) {
    lines.push(`import { notApplicable } from ${JSON.stringify(internalsUrl)};`);
    for (const name of notApplicable) {
      lines.push(
        `export const ${name} = notApplicable(${JSON.stringify(name)}, ${JSON.stringify(path)});`
      );
    }
  }
  return `data:text/javascript,${encodeURIComponent(`${lines.join('\n')}\n`)}`;
}

/**
 * Node resolve hook: replace every mathjs `src/` module with compat, and refuse the rest.
 *
 * @param {string} specifier
 * @param {import('node:module').ResolveHookContext} context
 * @param {import('node:module').ResolveHook} nextResolve
 */
export function resolve(specifier, context, nextResolve) {
  const result = nextResolve(specifier, context);
  return result instanceof Promise
    ? result.then((res) => redirect(res, context))
    : redirect(result, context);
}

function redirect(res, context) {
  if (!res.url.startsWith(mathjsSrcUrl)) return res;
  const path = `/src/${res.url.slice(mathjsSrcUrl.length)}`;
  if (COMPAT_REDIRECTS.includes(path)) {
    return { url: compatUrl, shortCircuit: true };
  }
  if (Object.hasOwn(INTERNAL_REDIRECTS, path)) {
    return { url: standInModule(path), shortCircuit: true };
  }
  if (Object.hasOwn(NOT_APPLICABLE_MODULES, path)) {
    throw new Error(
      `[mathjs unit oracle] ${context.parentURL ?? 'the entry'} imports the mathjs-internal ` +
        `module ${path} (${NOT_APPLICABLE_MODULES[path]}), which has no export on the mathjs ` +
        'public API. A test of it is not applicable to compat, and the oracle must not ' +
        'execute mathjs code.'
    );
  }
  throw new Error(
    `[mathjs unit oracle] ${context.parentURL ?? 'the entry'} imports the mathjs source module ` +
      `${path}, which is not redirected to compat. The oracle must not execute mathjs code: ` +
      'add the module to COMPAT_REDIRECTS (public compat exports only), INTERNAL_REDIRECTS ' +
      '(a test imports a mathjs-internal name from it) or NOT_APPLICABLE_MODULES (it has no ' +
      'public export) in compat/scripts/oracle/mocha-oracle-loader.mjs.'
  );
}

/**
 * The matrix manifest also runs these suites with their original default-instance bindings.
 * In the arithmetic manifest, replace only the pinned declaration of the function under test.
 * Helpers and calls on configured instances keep their original bindings.
 */
export function load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  return result instanceof Promise
    ? result.then((source) => patchBindings(url, source))
    : patchBindings(url, result);
}

function patchBindings(url, result) {
  const witnessName = witnessFiles.get(url);
  const name = namedBindings.get(url) ?? witnessName;
  if (!name) return result;
  const lines = Buffer.from(result.source).toString('utf8').split('\n');
  const declaration = `const ${name} = math.${name}`;
  const index = lines.indexOf(declaration);
  if (index < 0 || lines.lastIndexOf(declaration) !== index) {
    throw new Error(`Expected exactly one named oracle binding "${declaration}" in ${url}`);
  }
  if (namedBindings.has(url))
    lines[index] = `import { ${name} } from ${JSON.stringify(compatUrl)};`;
  if (witnessName) {
    const entries = Object.entries(witnesses[witnessName]);
    for (const [key, [line, expression]] of entries) {
      const original = lines[line - 1] ?? '';
      if (!expression.startsWith(name + '(') || original.split(expression).length !== 2)
        throw new Error(`Missing pinned ${name}(${key}) call at ${url}:${line}`);
      // Keep the actual binding and the original argument evaluations. Only
      // instrument the selected call site, even if its enclosing test calls other bindings.
      const args = expression.slice(name.length + 1);
      lines[line - 1] = original.replace(
        expression,
        () => `observeOverload(${JSON.stringify(key)}, ${name}, ${args}`
      );
    }
    const helper = new URL('./oracle-overload-observer.mjs', import.meta.url).href;
    lines.push(
      `import { overloadObserver } from ${JSON.stringify(helper)};`,
      `const { observeOverload, verifyOverloads } = overloadObserver(math, ${JSON.stringify(name)}, ${JSON.stringify(entries.map(([key]) => key))});`,
      'after(verifyOverloads);'
    );
  }
  return { ...result, source: lines.join('\n') };
}
