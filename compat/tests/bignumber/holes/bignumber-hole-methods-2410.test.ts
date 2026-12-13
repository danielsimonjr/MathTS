import { describe, expect, it } from 'vitest';
import { all, create } from 'mathjs';
import compatDefault, { bignumber as namedBignumber } from '../../../dist/index.js';

const mathjs = create(all);

type ProbeValue = number | string;

interface HoleBigNumber {
  d: number[] | null;
  valueOf(): string;
  toString(): string;
  toJSON(): unknown;
  toNumber(): number;
  toFixed(places?: number, mode?: number): string;
  toExponential(places?: number, mode?: number): string;
  toPrecision(digits?: number, mode?: number): string;
  abs(): HoleBigNumber;
  absoluteValue(): HoleBigNumber;
  neg(): HoleBigNumber;
  negated(): HoleBigNumber;
  mod(n: number): HoleBigNumber;
  modulo(n: number): HoleBigNumber;
  toDP(places?: number, mode?: number): HoleBigNumber;
  toDecimalPlaces(places?: number, mode?: number): HoleBigNumber;
  toSD(digits?: number, mode?: number): HoleBigNumber;
  toSignificantDigits(digits?: number, mode?: number): HoleBigNumber;
  toNearest(n: number): HoleBigNumber;
  divToInt(n: number): HoleBigNumber;
  dividedToIntegerBy(n: number): HoleBigNumber;
  sqrt(): HoleBigNumber;
  squareRoot(): HoleBigNumber;
  ceil(): HoleBigNumber;
  floor(): HoleBigNumber;
  round(): HoleBigNumber;
  trunc(): HoleBigNumber;
  cmp(n: number): number;
  comparedTo(n: number): number;
  eq(n: number): boolean;
  equals(n: number): boolean;
  lt(n: number): boolean;
  lessThan(n: number): boolean;
  lte(n: number): boolean;
  lessThanOrEqualTo(n: number): boolean;
  gt(n: number): boolean;
  greaterThan(n: number): boolean;
  gte(n: number): boolean;
  greaterThanOrEqualTo(n: number): boolean;
  isInteger(): boolean;
  isNeg(): boolean;
  isPos(): boolean;
  isZero(): boolean;
  isFinite(): boolean;
  isNaN(): boolean;
  exp(): HoleBigNumber;
  naturalExponential(): HoleBigNumber;
  ln(): HoleBigNumber;
  naturalLogarithm(): HoleBigNumber;
  log(base?: number): HoleBigNumber;
  logarithm(base?: number): HoleBigNumber;
  pow(n: number): HoleBigNumber;
  toPower(n: number): HoleBigNumber;
  toFraction(): HoleBigNumber[];
}

function isHoleBigNumber(value: unknown): value is HoleBigNumber {
  return (
    typeof value === 'object' &&
    value !== null &&
    'd' in value &&
    typeof Reflect.get(value, 'toNumber') === 'function'
  );
}

function makeHoled(factory: (value: ProbeValue) => unknown, value: ProbeValue): HoleBigNumber {
  const instance = factory(value);
  if (!isHoleBigNumber(instance)) {
    throw new Error('Expected BigNumber instance with coefficient array');
  }
  if (Array.isArray(instance.d)) {
    delete instance.d[0];
  }
  return instance;
}

function observe(fn: () => unknown): string {
  try {
    const result = fn();
    if (result === undefined) return 'undefined';
    if (result === null) return 'null';
    if (typeof result === 'number')
      return `number:${Object.is(result, -0) ? '-0' : String(result)}`;
    if (typeof result === 'boolean') return `boolean:${String(result)}`;
    if (typeof result === 'string') return `string:${result}`;
    if (Array.isArray(result)) return `array:[${result.map((item) => String(item)).join(',')}]`;
    if (typeof result === 'object' && 'mathjs' in result) {
      return `json:${JSON.stringify(result)}`;
    }
    if (typeof result === 'object' && 'valueOf' in result && typeof result.valueOf === 'function') {
      return `decimal:${String(result.valueOf())}`;
    }
    return `other:${JSON.stringify(result)}`;
  } catch (error) {
    const name = error instanceof Error ? error.constructor.name : typeof error;
    const message = error instanceof Error ? error.message : String(error);
    return `error:${name}:${message}`;
  }
}

const PROBE_VALUES: readonly ProbeValue[] = [2, -2, '123456789012345678901234', -5, '1e30', 0, -0];

interface MethodProbe {
  label: string;
  run: (x: HoleBigNumber) => unknown;
}

const METHOD_PROBES: readonly MethodProbe[] = [
  { label: 'valueOf()', run: (x) => x.valueOf() },
  { label: 'toString()', run: (x) => x.toString() },
  { label: 'toJSON()', run: (x) => x.toJSON() },
  { label: 'toNumber()', run: (x) => x.toNumber() },
  { label: 'Number(x)', run: (x) => Number(x) },
  { label: '+x', run: (x) => +x },
  { label: 'toFixed()', run: (x) => x.toFixed() },
  { label: 'toFixed(2)', run: (x) => x.toFixed(2) },
  { label: 'toExponential()', run: (x) => x.toExponential() },
  { label: 'toExponential(2)', run: (x) => x.toExponential(2) },
  { label: 'toPrecision()', run: (x) => x.toPrecision() },
  { label: 'toPrecision(2)', run: (x) => x.toPrecision(2) },
  { label: 'abs()', run: (x) => x.abs() },
  { label: 'absoluteValue()', run: (x) => x.absoluteValue() },
  { label: 'neg()', run: (x) => x.neg() },
  { label: 'negated()', run: (x) => x.negated() },
  { label: 'mod(3)', run: (x) => x.mod(3) },
  { label: 'modulo(3)', run: (x) => x.modulo(3) },
  { label: 'toDP()', run: (x) => x.toDP() },
  { label: 'toDP(2)', run: (x) => x.toDP(2) },
  { label: 'toDecimalPlaces(2)', run: (x) => x.toDecimalPlaces(2) },
  { label: 'toSD()', run: (x) => x.toSD() },
  { label: 'toSD(2)', run: (x) => x.toSD(2) },
  { label: 'toSignificantDigits(2)', run: (x) => x.toSignificantDigits(2) },
  { label: 'toNearest(3)', run: (x) => x.toNearest(3) },
  { label: 'divToInt(3)', run: (x) => x.divToInt(3) },
  { label: 'dividedToIntegerBy(3)', run: (x) => x.dividedToIntegerBy(3) },
  { label: 'sqrt()', run: (x) => x.sqrt() },
  { label: 'squareRoot()', run: (x) => x.squareRoot() },
  { label: 'ceil()', run: (x) => x.ceil() },
  { label: 'floor()', run: (x) => x.floor() },
  { label: 'round()', run: (x) => x.round() },
  { label: 'trunc()', run: (x) => x.trunc() },
  { label: 'cmp(1)', run: (x) => x.cmp(1) },
  { label: 'comparedTo(1)', run: (x) => x.comparedTo(1) },
  { label: 'cmp(0)', run: (x) => x.cmp(0) },
  { label: 'cmp(-1)', run: (x) => x.cmp(-1) },
  { label: 'eq(0)', run: (x) => x.eq(0) },
  { label: 'equals(0)', run: (x) => x.equals(0) },
  { label: 'eq(1)', run: (x) => x.eq(1) },
  { label: 'lt(1)', run: (x) => x.lt(1) },
  { label: 'lessThan(1)', run: (x) => x.lessThan(1) },
  { label: 'lte(0)', run: (x) => x.lte(0) },
  { label: 'lessThanOrEqualTo(0)', run: (x) => x.lessThanOrEqualTo(0) },
  { label: 'gt(-1)', run: (x) => x.gt(-1) },
  { label: 'greaterThan(-1)', run: (x) => x.greaterThan(-1) },
  { label: 'gte(0)', run: (x) => x.gte(0) },
  { label: 'greaterThanOrEqualTo(0)', run: (x) => x.greaterThanOrEqualTo(0) },
  { label: 'isInteger()', run: (x) => x.isInteger() },
  { label: 'isNeg()', run: (x) => x.isNeg() },
  { label: 'isPos()', run: (x) => x.isPos() },
  { label: 'isZero()', run: (x) => x.isZero() },
  { label: 'isFinite()', run: (x) => x.isFinite() },
  { label: 'isNaN()', run: (x) => x.isNaN() },
  { label: 'exp()', run: (x) => x.exp() },
  { label: 'naturalExponential()', run: (x) => x.naturalExponential() },
  { label: 'ln()', run: (x) => x.ln() },
  { label: 'naturalLogarithm()', run: (x) => x.naturalLogarithm() },
  { label: 'log(10)', run: (x) => x.log(10) },
  { label: 'logarithm(10)', run: (x) => x.logarithm(10) },
  { label: 'pow(2)', run: (x) => x.pow(2) },
  { label: 'toPower(2)', run: (x) => x.toPower(2) },
  {
    label: 'toFraction()',
    run: (x) => {
      try {
        return x.toFraction();
      } finally {
        // decimal.js leaves its module-level `external` flag false when toFraction throws.
        mathjs.bignumber(1).toFraction();
      }
    },
  },
];

describe('BigNumber leading-hole method parity (#2410)', () => {
  for (const probe of METHOD_PROBES) {
    it(`matches mathjs 15.3.0 for ${probe.label}`, () => {
      for (const value of PROBE_VALUES) {
        const expected = observe(() => probe.run(makeHoled((v) => mathjs.bignumber(v), value)));
        const actualDefault = observe(() =>
          probe.run(makeHoled((v) => compatDefault.bignumber(v), value))
        );
        const actualNamed = observe(() => probe.run(makeHoled((v) => namedBignumber(v), value)));
        expect(actualDefault, `default ${probe.label} on ${String(value)}`).toBe(expected);
        expect(actualNamed, `named ${probe.label} on ${String(value)}`).toBe(expected);
      }
    });
  }
});
