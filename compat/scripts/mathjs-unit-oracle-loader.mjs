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
 * - A module of {@link INTERNAL_REDIRECTS} exports, besides public names, a mathjs-internal
 *   name that is not on the mathjs public API (so compat must not export it). It resolves
 *   to compat plus the listed stand-ins of `mathjs-unit-oracle-internals.mjs`.
 * - Any other module under `<mathjs root>/src/` is REFUSED with an error. A new test file
 *   whose import is not listed here cannot silently run mathjs code in place of compat
 *   (the gap of #1836: `is.js`, `object.js` and `physicalConstants.js` were not redirected).
 *
 * Redirecting only `defaultInstance.js` leaves the mathjs error classes on the assertion
 * path and breaks `assert.throws(fn, ArgumentsError)` (class mismatch).
 *
 * Environment: `MATHTS_COMPAT_DIST` (compat `dist/index.js`) and `MATHJS_SOURCE_ROOT` (the
 * checkout of the mathjs v15.3.0 sources). `run-mathjs-unit-oracle.mjs` sets both.
 */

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
const mathjsSrcUrl = `${pathToFileURL(realpathSync(mathjsRoot)).href}/src/`;
const internalsUrl = new URL('./mathjs-unit-oracle-internals.mjs', import.meta.url).href;

/** mathjs `src/` modules whose named exports are public compat exports. */
export const COMPAT_REDIRECTS = [
  '/src/defaultInstance.js',
  '/src/constants.js',
  '/src/type/bignumber/BigNumber.js',
  '/src/type/complex/Complex.js',
  '/src/core/create.js',
  // The pickRandom and format suites import these public names through utility modules.
  '/src/utils/array.js',
  '/src/utils/number.js',
  '/src/utils/is.js',
  '/src/error/ArgumentsError.js',
  '/src/error/DimensionError.js',
  '/src/error/IndexError.js',
];

/**
 * mathjs `src/` modules that also export names outside the mathjs public API. The value
 * lists those internal names; each is a stand-in of `mathjs-unit-oracle-internals.mjs`, and
 * every other export of the module is the compat export of the same name.
 */
export const INTERNAL_REDIRECTS = {
  '/src/utils/factory.js': ['isFactory', 'sortFactories'],
  '/src/utils/object.js': ['hasOwnProperty'],
  '/src/type/unit/physicalConstants.js': ['createJosephson'],
  // #1786: the scope helpers of the expression tests and the embedded docs of `help`.
  '/src/utils/map.js': ['createMap', 'toObject', 'ObjectWrappingMap', 'PartitionedMap', 'assign'],
  '/src/expression/embeddedDocs/embeddedDocs.js': ['embeddedDocs'],
};

/**
 * The module that stands in for a module of {@link INTERNAL_REDIRECTS}: compat, with the
 * internal names taken from the stand-ins. A `data:` module may import absolute URLs.
 *
 * @param {string[]} internalNames
 * @returns {string} A `data:` URL of the module source.
 */
function compatWithInternals(internalNames) {
  const source =
    `export * from ${JSON.stringify(compatUrl)};\n` +
    `export { ${internalNames.join(', ')} } from ${JSON.stringify(internalsUrl)};\n`;
  return `data:text/javascript,${encodeURIComponent(source)}`;
}

/**
 * Node resolve hook: replace every mathjs `src/` module with compat, and refuse the rest.
 *
 * @param {string} specifier
 * @param {import('node:module').ResolveHookContext} context
 * @param {import('node:module').ResolveHook} nextResolve
 */
export async function resolve(specifier, context, nextResolve) {
  const res = await nextResolve(specifier, context);
  if (!res.url.startsWith(mathjsSrcUrl)) return res;
  const path = `/src/${res.url.slice(mathjsSrcUrl.length)}`;
  if (COMPAT_REDIRECTS.includes(path)) {
    return { url: compatUrl, shortCircuit: true };
  }
  if (Object.hasOwn(INTERNAL_REDIRECTS, path)) {
    return { url: compatWithInternals(INTERNAL_REDIRECTS[path]), shortCircuit: true };
  }
  throw new Error(
    `[mathjs unit oracle] ${context.parentURL ?? 'the entry'} imports the mathjs source module ` +
      `${path}, which is not redirected to compat. The oracle must not execute mathjs code: ` +
      'add the module to COMPAT_REDIRECTS (public compat exports only) or INTERNAL_REDIRECTS ' +
      '(it also exports a mathjs-internal name) in compat/scripts/mathjs-unit-oracle-loader.mjs.'
  );
}
