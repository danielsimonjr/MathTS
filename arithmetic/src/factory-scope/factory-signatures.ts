/**
 * Signatures that a public typed function takes from the mathjs-derived factory of the same name.
 *
 * The public typed functions (`arithmetic.ts` and the others) keep their own signatures: the
 * Float64Array overloads, the number fast paths and the parallel and WASM dispatch. The factories
 * (`arithmetic/src/arith-factories/<concern>/*.ts`, built in `activate.ts`) also accept forms that
 * a public function lacks: a decimal count with a collection, a valueless unit, a collection of
 * roots. {@link factorySignatures} gives a public function those forms, each one served by the
 * factory's implementation of the same signature key.
 *
 * The factory layer imports the typed modules, so a typed module cannot read a factory when it is
 * defined. Each signature resolves the factory implementation on its first call, from
 * `factoryScope`, which the host extends with other domains. A factory implementation that
 * refers to itself (`typed.referToSelf`) or to other signatures (`typed.referTo`) is resolved
 * against the PUBLIC function, as typed-function does when it merges two typed functions: an
 * element of a collection, or the number inside a unit, goes back through the public function and
 * takes its native signature. So the factory supplies only the structure of a form (the matrix
 * algorithm, the unit conversion), and the scalar values come from the native rows.
 *
 * A key that the public function already has keeps its native implementation, and typed-function
 * refuses a key that is given twice, so this cannot replace an existing signature.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import type { ReferToSelf, TypedFunction } from '@danielsimonjr/mathts-core';
import { factoryScope } from './scope.js';
import {
  matrixWithNumber,
  nativeRoundingResult,
} from '../arith-dispatch/rounding-matrix-result.js';
import { adaptSparse, boxedOfNative } from '@danielsimonjr/mathts-matrix/internal';

/** An implementation of one signature, called with the arguments of the public function. */
type Implementation = (...args: unknown[]) => unknown;

/** The marks typed-function keeps on a resolved implementation, so a merge can resolve it again. */
interface ReferenceMarks {
  referToSelf?: { callback: (self: TypedFunction) => Implementation };
  referTo?: { references: string[]; callback: (...fns: Implementation[]) => Implementation };
}

/** True when `value` is a typed function (it carries a signature table). */
function isTypedFunction(value: unknown): value is TypedFunction {
  return (
    typeof value === 'function' &&
    typeof (value as { signatures?: unknown }).signatures === 'object'
  );
}

/**
 * The implementation of the factory `name` for the signature `key`, resolved against `self`.
 *
 * @param name - The factory name in `factoryScope` (the public name, for example `ceil`).
 * @param key - The canonical signature key of the factory, for example `Array,number`.
 * @param self - The public typed function that the implementation refers to.
 * @returns The implementation.
 * @throws Error when the factory layer has not defined the factory, or the factory has no such key.
 */
export function factoryImplementation(
  name: string,
  key: string,
  self: TypedFunction
): Implementation {
  const factory = factoryScope[name];
  if (!isTypedFunction(factory)) {
    throw new Error(
      `${name}: the factory is not defined; ` +
        'import the package entry, which loads the arithmetic factories'
    );
  }
  const raw = factory.signatures[key] as (Implementation & ReferenceMarks) | undefined;
  if (raw === undefined) {
    throw new Error(`${name}: the factory has no signature '${key}'`);
  }
  if (raw.referToSelf !== undefined) return raw.referToSelf.callback(self);
  if (raw.referTo !== undefined) {
    const references = raw.referTo.references.map(
      (reference) => mathTyped.find(self, reference) as Implementation
    );
    return raw.referTo.callback(...references);
  }
  return raw;
}

/**
 * Signatures for a public typed function, each served by the factory `name` with the same key.
 * Spread the result into the signature object of the public function.
 *
 * @param name - The factory name in `factoryScope`.
 * @param keys - Canonical signature keys of the factory (`'Unit,number,Unit'`) that the public
 *   function does not define itself.
 * @returns A signature object with one `referToSelf` entry for each key.
 */
export function factorySignatures<const Keys extends readonly string[]>(
  name: string,
  keys: Keys
): Record<Keys[number], ReferToSelf> {
  const signatures: Partial<Record<Keys[number], ReferToSelf>> = {};
  for (const key of keys as readonly Keys[number][]) {
    signatures[key] = mathTyped.referToSelf((self) => {
      let implementation: Implementation | undefined;
      // A factory implementation reads the boxed matrix layout, so a matrix-package argument is
      // boxed first (#1878: `fix(DenseMatrix, 2)` overflowed the stack). The class of the result
      // follows the section 'Return class of a matrix result' of the functions package README.
      // A collection of roots needs the same input and output conversions as a full factory.
      if (name === 'nthRoot') {
        return (...args: never[]): unknown =>
          (implementation ??= adaptSparse(factoryImplementation(name, key, self), name))(...args);
      }
      return (...args: never[]): unknown => {
        const result = (implementation ??= factoryImplementation(name, key, self))(
          ...args.map(boxedOfNative)
        );
        // The two-argument matrix and number signatures here round to a decimal precision.
        const operand = args.length === 2 ? matrixWithNumber(args[0], args[1]) : undefined;
        return operand ? nativeRoundingResult(result, operand) : result;
      };
    });
  }
  return signatures as Record<Keys[number], ReferToSelf>;
}
