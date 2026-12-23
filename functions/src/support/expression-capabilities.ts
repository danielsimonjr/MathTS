/**
 * What the namespace of a sandboxed expression leaves out, decided by what a binding can do.
 *
 * `evaluate` resolves names in one namespace, merged from every layer of this package. The
 * denylist (`EXPRESSION_SCOPE_OMIT`) names the functions that build or run other expressions.
 * A list of names cannot see a second name for such a function, an object whose members a
 * property read reaches, or a function that it was never told about. The rules here look at the
 * value, so they also hold for a binding that a later change adds:
 *
 * - another name for a function that the denylist holds back (`factory_createUnit`);
 * - an object that holds functions: a namespace (`math`, the `typed*` groups), not a math value;
 * - a function that changes the state of the process, which every later call reads;
 * - an asynchronous function, whose result an expression can neither wait for nor return.
 *
 * @packageDocumentation
 */

import {
  getComputePool,
  initializePool,
  initializeSignal,
  initializeStatistics,
  newUnitSystem,
  removeUnit,
  removeUnitSystem,
  resetExchangeRates,
  seedProbabilityRng,
  setExchangeRates,
  setRandomGeneratorState,
  setUnitSystem,
  terminatePool,
  terminateSignal,
  terminateStatistics,
} from '../typed/expression-eval-barrel.js';

type AnyFunction = (...args: unknown[]) => unknown;

/**
 * The functions that change what later calls of the process read: the unit registry, the unit
 * system, the exchange rates, the random generators and the worker pools. The host sets these up.
 * They are held by identity, so an alias is held back too.
 */
const HOST_STATE_FUNCTIONS: ReadonlySet<unknown> = /* @__PURE__ */ new Set<unknown>([
  ...[setExchangeRates, resetExchangeRates],
  ...[setUnitSystem, newUnitSystem, removeUnitSystem, removeUnit],
  ...[setRandomGeneratorState, seedProbabilityRng],
  ...[getComputePool, initializePool, terminatePool],
  ...[initializeSignal, terminateSignal, initializeStatistics, terminateStatistics],
]);

/** The prefix of the internal exports that repeat a function under a second name. */
const INTERNAL_ALIAS_PREFIX = 'factory_';

/**
 * Whether a value is a plain object that holds a function, itself or in a nested plain object.
 * A math value (Unit, Complex, a matrix, ...) is an instance of its class, and a list is data.
 */
export function isNamespaceObject(value: unknown, seen: Set<unknown> = new Set()): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  if ((proto !== Object.prototype && proto !== null) || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some(
    (member) => typeof member === 'function' || isNamespaceObject(member, seen)
  );
}

const AsyncFunction = /* @__PURE__ */ (() => (async () => undefined).constructor)();

const isAsyncFunction = (value: unknown): boolean =>
  typeof value === 'function' && value instanceof AsyncFunction;

/** Whether a call can give a promise: an async function, or a typed one with an async signature. */
function mayBeAsync(fn: AnyFunction): boolean {
  if (isAsyncFunction(fn)) return true;
  const { signatures } = fn as { signatures?: unknown };
  return (
    typeof signatures === 'object' &&
    signatures !== null &&
    Object.values(signatures).some(isAsyncFunction)
  );
}

function refuseAsync(name: string): never {
  throw new TypeError(
    `The function "${name}" is asynchronous, and an expression cannot wait for its result. ` +
      'Call it from the host.'
  );
}

/**
 * The form of an asynchronous function in the sandbox. An async function is refused before it
 * starts. A typed function with synchronous signatures as well keeps those; when a call gives a
 * promise, the promise is dropped here, so its rejection is handled here: an unhandled one ends
 * the process, where the caller of `evaluate` cannot catch it.
 */
function synchronousOnly(name: string, fn: AnyFunction): AnyFunction {
  const guarded: AnyFunction = isAsyncFunction(fn)
    ? () => refuseAsync(name)
    : (...args) => {
        const result = fn(...args);
        if (!(result instanceof Promise)) return result;
        result.catch(() => undefined);
        return refuseAsync(name);
      };
  return Object.defineProperty(guarded, 'name', { value: name, configurable: true });
}

/**
 * The bindings of a namespace that a sandboxed expression may use.
 *
 * @param scope - The merged namespace, without the names of the denylist
 * @param denied - The values that the denylist holds back, under whatever name
 * @returns A copy without the capabilities, with each asynchronous function in its guarded form
 */
export function expressionBindings(
  scope: Record<string, unknown>,
  denied: ReadonlySet<unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(scope)) {
    if (name.startsWith(INTERNAL_ALIAS_PREFIX) || denied.has(value)) continue;
    if (HOST_STATE_FUNCTIONS.has(value) || isNamespaceObject(value)) continue;
    const asynchronous = typeof value === 'function' && mayBeAsync(value as AnyFunction);
    out[name] = asynchronous ? synchronousOnly(name, value as AnyFunction) : value;
  }
  return out;
}
