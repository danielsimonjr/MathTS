/**
 * The dependency object injected into the relocated mathjs `Unit` factory
 * (`Unit.ts`), assembled ENTIRELY from core's own primitives — this is the
 * "deep integration" half of the Unit merge (Phase 1.2). Where the functions
 * package used typed-function dispatch and its own util layer to satisfy the
 * factory's 19 dependencies, core wires them from:
 *
 *   - `core/src/scalar-arithmetic/scalar.ts` — the polymorphic scalar ops
 *   - core `Complex` / `BigNumber` / `Fraction` and an adapter for `Complex.I`
 *   - core `format` (number-only) wrapped to also render boxed numeric values
 *   - core `DEFAULT_CONFIG` for the `{ number, predictable }` surface
 *
 * The one genuinely polymorphic dependency is `subtractScalar`: the Unit's
 * `splitUnit` subtracts two Units, so the injected op is Unit-aware (same-base
 * subtraction of SI-normalized values) and otherwise delegates to the scalar op.
 */
import { assertConstructor } from '../../factory-substrate/runtime/constructor.js';
import { DEFAULT_CONFIG } from '../../config/config.js';
import { isUnit } from '../../type-guards/is.js';
import { format, type FormatOptions } from '../../numeric/number.js';
import { BigNumber, isBigNumber } from '../bignumber/bignumber.js';
import type { Complex } from '../complex/complex.js';
import { Fraction, isFraction } from '../fraction/fraction.js';
import type {
  Numeric,
  ScalarBinaryOp,
  ScalarUnaryOp,
  SubtractScalar,
  UnitConfig,
  UnitDependencies,
  UnitInstance,
} from './unit-types.js';

type UnitScalars = typeof import('../../scalar-arithmetic/scalar.js') &
  Pick<typeof import('../complex/complex.js'), 'Complex' | 'I' | 'isComplex'>;
let defaults: UnitDependencies | undefined;

/** Supply the same default dependencies to the public Unit and custom unit factories. */
export function defaultUnitDependencies(ops: UnitScalars): UnitDependencies {
  if (defaults) return defaults;
  const {
    addScalar: scalarAdd,
    subtractScalar: scalarSubtract,
    multiplyScalar: scalarMultiply,
    divideScalar: scalarDivide,
    pow: scalarPow,
    abs: scalarAbs,
    fix: scalarFix,
    round: scalarRound,
    equal: scalarEqual,
    isNumeric: scalarIsNumeric,
    number: scalarNumber,
    Complex,
    I: ComplexI,
    isComplex,
  } = ops;
  /**
   * Core scalar ops take `NumericScalar` (`number | bigint | Complex | Fraction |
   * BigNumber`). Unit `Numeric` is that set plus boolean; the adapters cast at
   * the factory boundary.
   */
  const asBinary = (op: (a: never, b: never) => unknown): ScalarBinaryOp =>
    ((a: Numeric, b: Numeric) => op(a as never, b as never) as Numeric) as ScalarBinaryOp;
  const asUnary = (op: (x: never) => unknown): ScalarUnaryOp =>
    ((x: Numeric) => op(x as never) as Numeric) as ScalarUnaryOp;

  function isUnitOperand(value: unknown): value is UnitInstance {
    return isUnit(value) && 'equalBase' in value && 'clone' in value;
  }

  /** `subtractScalar`, made Unit-aware for `splitUnit`. */
  const subtractScalar: SubtractScalar = ((a: unknown, b: unknown) => {
    if (isUnitOperand(a) && isUnitOperand(b)) {
      if (!a.equalBase(b)) {
        throw new Error('Units do not match');
      }
      const res = a.clone();
      res.value = scalarSubtract(a.value as never, b.value as never) as Numeric;
      res.fixPrefix = false;
      return res;
    }
    return scalarSubtract(a as never, b as never) as Numeric;
  }) as SubtractScalar;

  /**
   * The Unit renders its (SI-denormalized) value through this. Core `format` is
   * number-only, so boxed numeric values fall back to their own `toString`.
   */
  function formatValue(value: unknown, options?: unknown): string {
    if (typeof value === 'number') {
      return format(value, options as FormatOptions);
    }
    // A Fraction value prints as the ratio (`1/8 S`), as mathjs does; its toString is the decimal.
    // The brand tests also match a value of a second copy of core (#1033).
    if (isFraction(value)) {
      if ((options as { fraction?: string } | undefined)?.fraction === 'decimal')
        return value.toString();
      return value.denominator === 1n
        ? `${value.numerator}`
        : `${value.numerator}/${value.denominator}`;
    }
    if (isBigNumber(value) || isComplex(value)) {
      return value.toString();
    }
    return String(value);
  }

  /** `Complex` adapter carrying the static `.I` the factory reads. */
  const ComplexCtor = Object.assign(
    function (this: Complex, re: number, im?: number): Complex {
      return new Complex(re, im ?? 0);
    },
    { I: ComplexI }
  );

  assertConstructor(ComplexCtor);

  const config: UnitConfig = {
    number: DEFAULT_CONFIG.number,
    predictable: false,
  };

  /** The full dependency bundle for `createUnitClass`. */
  defaults = {
    on: undefined,
    config,
    addScalar: asBinary(scalarAdd as (a: never, b: never) => unknown),
    subtractScalar,
    multiplyScalar: asBinary(scalarMultiply as (a: never, b: never) => unknown),
    divideScalar: asBinary(scalarDivide as (a: never, b: never) => unknown),
    pow: asBinary(scalarPow as (a: never, b: never) => unknown),
    abs: asUnary(scalarAbs as (x: never) => unknown),
    fix: asUnary(scalarFix as (x: never) => unknown),
    round: asUnary(scalarRound as (x: never) => unknown),
    equal: (a: unknown, b: unknown) => scalarEqual(a as never, b as never),
    isNumeric: (x: unknown) => scalarIsNumeric(x),
    format: formatValue,
    number: (x: unknown) => scalarNumber(x as never),
    Complex: ComplexCtor,
    BigNumber,
    Fraction,
  };

  return defaults;
}
