/**
 * Stand-ins for the mathjs-internal names that the pinned unit tests import by source path
 * and that are NOT on the mathjs public API, so compat (a drop-in for that public API) does
 * not export them. {@link ./mathjs-unit-oracle-loader.mjs} maps them here so that the mathjs
 * source module does not load. Everything public resolves to compat itself.
 *
 * Keep this file to helpers that are not behaviour under test. A test that imports another
 * internal name fails to link, which is intended: decide then whether the name belongs to
 * compat or to this file.
 */

import { pathToFileURL } from 'node:url';

/**
 * `hasOwnProperty` of `src/utils/object.js`. The tests use it only to walk the keys of an
 * object under test (`Unit.UNITS`).
 *
 * @param {object} object
 * @param {PropertyKey} property
 * @returns {boolean} Whether `object` has `property` as an own property.
 */
export function hasOwnProperty(object, property) {
  return object != null && Object.prototype.hasOwnProperty.call(object, property);
}

/**
 * `createJosephson` of `src/type/unit/physicalConstants.js`. mathjs 15.3.0 defines the
 * factory in that file but does not export it from the package (there is no `josephson`
 * constant on `create(all)`), and `physicalConstants.test.js` calls it directly. This is the
 * body of the mathjs `unitFactory` for that one constant: the value and the unit string are
 * those of mathjs, and the `Unit` and `BigNumber` under test are the compat classes that the
 * test passes in.
 *
 * @param {{ config: { number: string }, Unit: new (value: unknown, unit: string) => object, BigNumber: new (value: string) => object }} dependencies
 * @returns {object} The Josephson constant as a compat `Unit`.
 */
export function createJosephson({ config, Unit, BigNumber }) {
  const valueStr = '4.835978484169836e14 Hz V';
  const value = config.number === 'BigNumber' ? new BigNumber(valueStr) : parseFloat(valueStr);
  const unit = new Unit(value, 'Hz V^-1');
  unit.fixPrefix = true;
  return unit;
}

/**
 * The scope helpers of `src/utils/map.js` (#1786). The expression tests use them to build a
 * scope (`createMap`), to read one back (`toObject`), and to pass a scope of a given kind to
 * compat (`ObjectWrappingMap`, `PartitionedMap`). They are the MathTS classes of
 * `@danielsimonjr/mathts-core`, the ones that compat itself creates and that its
 * `isObjectWrappingMap` / `isPartitionedMap` recognise; no mathjs code runs.
 */
export {
  createMap,
  toObject,
  ObjectWrappingMap,
  PartitionedMap,
} from '@danielsimonjr/mathts-core/internal';

/** Internal imports that must link in mixed suites. The selected public tests never call them. */
function unusedInternal() {
  throw new Error('An upstream public API test called an unmapped internal helper.');
}

export const isFactory = unusedInternal;
export const sortFactories = unusedInternal;
export const assign = unusedInternal;

/**
 * `embeddedDocs` of `src/expression/embeddedDocs/embeddedDocs.js` (#1786): the docs of the
 * compat build under test (`docs`, which mathjs also exposes as `math.docs`). The help tests
 * compare `help(name).doc` with it, so both sides are compat.
 */
const compatModule = await import(pathToFileURL(process.env.MATHTS_COMPAT_DIST ?? '').href);
export const embeddedDocs = compatModule.docs;
