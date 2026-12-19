/**
 * mathjs 15.3.0–matching adapters for zeta, symbolicEqual, and range (#1585).
 * Native implementations in `@danielsimonjr/mathts-functions` stay more accurate;
 * compat instances call these instead.
 */

import { isConstantNode, parse as nativeParse } from '@danielsimonjr/mathts-functions';
import { copyDispatchProperties } from '../function-metadata.js';
import { adoptCompatMatrix } from '../matrix/compat-matrix-model.js';
import { compatMatrixConstructors } from '../instance/instance-symbols.js';

interface ParityConfig {
  relTol?: number;
  number?: string;
}

type NumericValue =
  number | ({ constructor: new (v: number) => unknown } & Record<string, unknown>);

type CompatTyped = { (...args: unknown[]): unknown };

type ZetaOp = (...args: never[]) => unknown;
type NumericOp = (...args: NumericValue[]) => NumericValue;

interface ZetaDeps {
  typed: CompatTyped;
  config: () => ParityConfig;
  multiply: ZetaOp;
  pow: ZetaOp;
  divide: ZetaOp;
  factorial: ZetaOp;
  equal: (a: unknown, b: unknown) => boolean;
  smallerEq: (a: unknown, b: unknown) => boolean;
  isBounded: (x: unknown) => boolean;
  isNegative: (x: unknown) => boolean;
  gamma: ZetaOp;
  sin: ZetaOp;
  subtract: ZetaOp;
  add: ZetaOp;
  Complex: new (re: number, im?: number) => { re: number; im: number };
  BigNumber: new (value: number | string) => unknown;
  pi: number | unknown;
}

/** Riemann zeta as implemented in mathjs 15.3.0 (`function/special/zeta.js`). */
export function createMathjsZeta(deps: ZetaDeps): CompatTyped {
  const { typed, config, equal, smallerEq, isBounded, isNegative, Complex, BigNumber, pi } = deps;
  const multiply = deps.multiply as unknown as NumericOp;
  const pow = deps.pow as unknown as NumericOp;
  const divide = deps.divide as unknown as NumericOp;
  const factorial = deps.factorial as unknown as NumericOp;
  const gamma = deps.gamma as unknown as NumericOp;
  const sin = deps.sin as unknown as NumericOp;
  const subtract = deps.subtract as unknown as NumericOp;
  const add = deps.add as unknown as NumericOp;

  function d(k: NumericValue, n: NumericValue): NumericValue {
    let S = k;
    for (let j = k; smallerEq(j, n); j = add(j, 1) as NumericValue) {
      const factor = divide(
        multiply(factorial(add(n, subtract(j, 1) as NumericValue) as NumericValue), pow(4, j)),
        multiply(
          factorial(subtract(n, j) as NumericValue),
          factorial(multiply(2, j) as NumericValue)
        )
      );
      S = add(S, factor) as NumericValue;
    }
    return multiply(n, S) as NumericValue;
  }

  function f(
    s: NumericValue,
    n: NumericValue,
    createValue: (v: number) => NumericValue
  ): NumericValue {
    const c = divide(
      1,
      multiply(d(createValue(0), n), subtract(1, pow(2, subtract(1, s) as NumericValue)))
    );
    let S = createValue(0);
    for (let k = createValue(1); smallerEq(k, n); k = add(k, 1) as NumericValue) {
      const term = divide(multiply(Math.pow(-1, (k as number) - 1), d(k, n)), pow(k, s));
      S = add(S, term) as NumericValue;
    }
    return multiply(c, S) as NumericValue;
  }

  function zetaCore(
    s: NumericValue,
    createValue: (v: number) => NumericValue,
    determineDigits: (v: NumericValue) => number,
    getRe: (v: NumericValue) => number
  ): NumericValue {
    const n = determineDigits(s);
    if (getRe(s) > -(n - 1) / 2) {
      return f(s, createValue(n), createValue);
    }
    // In BigNumber mode the reflection coefficient inherits the type of pi.
    const reflectionPi =
      typeof s === 'number' && config().number === 'BigNumber'
        ? (new BigNumber(piNumber) as NumericValue)
        : createValue(piNumber);
    const c = multiply(
      multiply(
        multiply(pow(2, s), pow(reflectionPi, subtract(s, 1) as NumericValue)),
        sin(multiply(divide(reflectionPi, 2), s))
      ),
      gamma(subtract(1, s) as NumericValue)
    );
    return multiply(
      c,
      zetaCore(subtract(1, s) as NumericValue, createValue, determineDigits, getRe)
    ) as NumericValue;
  }

  function zetaNumeric(
    s: NumericValue,
    createValue: (v: number) => NumericValue,
    determineDigits: () => number
  ): NumericValue {
    if (equal(s, 0)) return createValue(-0.5);
    if (equal(s, 1)) return createValue(NaN);
    if (!isBounded(s)) return isNegative(s) ? createValue(NaN) : createValue(1);
    return zetaCore(
      s,
      createValue,
      () => determineDigits(),
      (v) => v as number
    );
  }

  function zetaComplex(s: { re: number; im: number }): { re: number; im: number } {
    if (Number.isNaN(s.re) || Number.isNaN(s.im)) return new Complex(NaN, NaN);
    if (s.re === 0 && s.im === 0) return new Complex(-0.5);
    if (s.re === 1) return new Complex(NaN, NaN);
    if (s.re === Infinity && s.im === 0) return new Complex(1);
    if (s.im === Infinity || s.re === -Infinity) return new Complex(NaN, NaN);
    const createValue = (value: number) => new Complex(value) as unknown as NumericValue;
    return zetaCore(
      s as unknown as NumericValue,
      createValue,
      () => Math.round(1.3 * 15 + 0.9 * Math.abs(s.im)),
      () => s.re
    ) as unknown as { re: number; im: number };
  }

  const piNumber = typeof pi === 'number' ? pi : Math.PI;

  const zetaFn = typed('zeta', {
    number: (s: number) =>
      zetaNumeric(
        s,
        (v) => v,
        () => 20
      ),
    BigNumber: (s: NumericValue) =>
      zetaNumeric(
        s,
        (v) => new BigNumber(v) as NumericValue,
        () => Math.abs(Math.log10((config().relTol as number) ?? 1e-12))
      ),
    Complex: zetaComplex,
  }) as CompatTyped;
  function zeta(value: unknown, _options: unknown) {
    if (typeof value === 'bigint') {
      arguments[0] = Number(value);
    }
    return zetaFn(...arguments);
  }
  copyDispatchProperties(zeta, zetaFn);
  return zeta;
}

type SymbolicOperatorNode = new (op: string, fn: string, args: unknown[]) => unknown;

interface SymbolicEqualDeps {
  typed: CompatTyped;
  OperatorNode?: SymbolicOperatorNode;
  /** The `simplify` of the instance: the rule list of mathjs (#1790). */
  simplify: (expr: unknown, scope: Record<string, unknown>, options: unknown) => unknown;
}

/** mathjs 15.3.0 symbolicEqual (simplify-only; no exact polynomial shortcuts). */
export function createMathjsSymbolicEqual(deps: SymbolicEqualDeps): CompatTyped {
  const { typed, simplify } = deps;
  const OperatorNode =
    deps.OperatorNode ??
    (nativeParse('a-b') as unknown as { constructor: SymbolicOperatorNode }).constructor;

  // A string argument arrives as a node: the typed universe of the caller converts it.
  function symbolicEqual(e1: unknown, e2: unknown, options: Record<string, unknown> = {}): boolean {
    const diff = new OperatorNode('-', 'subtract', [e1, e2]);
    const simplified = simplify(diff, {}, options);
    return Boolean(
      isConstantNode(simplified) && !(simplified as unknown as { value: unknown }).value
    );
  }

  return typed('symbolicEqual', {
    'Node, Node': symbolicEqual,
    'Node, Node, Object': symbolicEqual,
  }) as CompatTyped;
}

interface RangeDeps {
  nativeRange: ((...args: unknown[]) => unknown) & { signatures?: Record<string, unknown> };
  config: () => ParityConfig;
  typed: CompatTyped;
}

/**
 * mathjs 15.3.0 BigNumber `range` string parsing ignores `includeEnd`
 * (`_strRange` passes it to `_out`, not `_range`). Mirror that quirk only.
 */
export function createMathjsRange(deps: RangeDeps): (...args: unknown[]) => unknown {
  const { nativeRange, config } = deps;
  return new Proxy(nativeRange, {
    apply(target, thisArg, argArray: unknown[]): unknown {
      // mathjs `_strRange` ignores includeEnd for BigNumber only.
      // Number string ranges honor includeEnd (evaluate appends true).
      if (
        config().number === 'BigNumber' &&
        typeof argArray[0] === 'string' &&
        (argArray.length === 1 || typeof argArray[1] === 'boolean')
      ) {
        argArray = [argArray[0]];
      }
      try {
        return adoptCompatMatrix(target.apply(thisArg, argArray), compatMatrixConstructors);
      } catch (error) {
        if (error instanceof RangeError && error.message.includes('unbounded range'))
          throw new RangeError('Invalid array length');
        throw error;
      }
    },
    getOwnPropertyDescriptor(target, prop) {
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
    has(target, prop) {
      return Reflect.has(target, prop);
    },
    ownKeys(target) {
      return Reflect.ownKeys(target);
    },
  });
}

/**
 * Expression-only wrapper: same includeEnd=true injection as
 * `createRangeTransform`, calling the G18 range proxy so BigNumber string
 * evaluate matches mathjs without replacing instance.range (direct calls).
 */
export function createMathjsRangeEvaluate(
  range: (...args: unknown[]) => unknown,
  typed: CompatTyped
): (...args: unknown[]) => unknown {
  return (
    typed as unknown as (
      name: string,
      sigs: Record<string, (args: unknown[]) => unknown>
    ) => (...args: unknown[]) => unknown
  )('range', {
    '...any': function (this: unknown, args: unknown[]): unknown {
      const callArgs = typeof args[args.length - 1] === 'boolean' ? args : [...args, true];
      return range.apply(this, callArgs);
    },
  });
}
