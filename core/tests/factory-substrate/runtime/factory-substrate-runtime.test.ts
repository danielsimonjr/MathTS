import { assertConstructor } from '../../../src/factory-substrate/runtime/constructor.js';
import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction } from '../../../src/index.js';
import { factory, DEFAULT_CONFIG, type ConfigOptions } from '../../../src/internal.js';
import {
  bindFactoryCreator,
  createTyped,
  createResultSet,
  promoteLogarithm,
  createChainClass,
  createChain,
  createTypeOf,
  createIsBounded,
  createIsInteger,
  createIsNegative,
  createIsPositive,
  createIsZero,
  createIsNaN,
  createClone,
  createParseNumberWithConfig,
  configView,
  liveAbsTol,
  liveRelTol,
  pushConfigOverlay,
  popConfigOverlay,
  type ChainInstance,
  sumDecimal,
  bitAndBigNumber,
  bitOrBigNumber,
  bitNotBigNumber,
  bitXor,
  leftShiftBigNumber,
  rightArithShiftBigNumber,
} from '../../../src/factory-substrate.js';

function withOverlay<T>(overlay: Partial<ConfigOptions>, fn: () => T) {
  pushConfigOverlay(overlay as ConfigOptions);
  try {
    return fn();
  } finally {
    popConfigOverlay();
  }
}

function attachEvents<T extends object>(target: T) {
  const listeners = new Map<string, ((...args: unknown[]) => void)[]>();
  return Object.assign(target, {
    on(name: string, fn: (...args: unknown[]) => void) {
      listeners.set(name, [...(listeners.get(name) ?? []), fn]);
    },
    emit(name: string, ...args: unknown[]) {
      for (const fn of listeners.get(name) ?? []) fn(...args);
    },
  });
}

describe('factory host boundary', () => {
  it('scopes lazy creation and later invocation independently per instance', () => {
    const create = bindFactoryCreator(attachEvents, withOverlay);
    const snapshot = factory('snapshot', [], () => configView.precision, {
      recreateOnConfigChange: true,
    });
    const read = factory('read', [], () => () => configView.precision);
    const host = create({ snapshot, read }, { precision: 16 });
    const other = create({ snapshot, read }, { precision: 37 });
    expect(host.snapshot).toBe(16);
    expect(other.snapshot).toBe(37);
    const get = host.read as () => number;
    expect(get()).toBe(16);
    host.config({ precision: 20 });
    expect(host.snapshot).toBe(20);
    expect(get()).toBe(20);
    expect(other.config().precision).toBe(37);
    expect(configView.precision).toBe(DEFAULT_CONFIG.precision);
    expect(host.expression.mathWithTransform.read).toBe(host.read);
    expect(host.factory).toBe(factory);
  });
  it('uses process defaults for omitted keys and restores the caller on an exception', () => {
    withOverlay({ absTol: 0.01 }, () => {
      expect(liveAbsTol()).toBe(0.01);
      expect(() =>
        withOverlay({ relTol: 0.001 }, () => {
          expect(liveAbsTol()).toBe(DEFAULT_CONFIG.absTol);
          expect(liveRelTol()).toBe(0.001);
          configView.absTol = 0.02;
          expect(liveAbsTol()).toBe(0.02);
          throw new Error('unwind');
        })
      ).toThrow('unwind');
      expect(liveAbsTol()).toBe(0.01);
    });
    expect(liveAbsTol()).toBe(DEFAULT_CONFIG.absTol);
  });
  it('converts inputs using only the constructors supplied to this registry', () => {
    const typed = createTyped({ Complex, BigNumber, Fraction });
    const real = typed('real', { number: (x: number) => x });
    const exact = typed('exact', { bigint: (x: bigint) => x });
    const fraction = typed('ratio', { Fraction: (x: Fraction) => x });
    const decimal = typed('decimal', { BigNumber: (x: BigNumber) => x });
    const complex = typed('complex', { Complex: (x: Complex) => x });
    expect(real('2')).toBe(2);
    expect(real(true)).toBe(1);
    expect(real(3n)).toBe(3);
    expect(real(new Fraction(1n, 2n))).toBe(0.5);
    expect(exact('123')).toBe(123n);
    expect(() => exact('1.5')).toThrow('BigInt');
    expect(() => real('bad')).toThrow('number');
    expect(fraction(0.5)).toEqual(new Fraction(1n, 2n));
    expect(fraction(3n)).toEqual(new Fraction(3n));
    expect(decimal('42')).toEqual(new BigNumber(42));
    expect(decimal(2)).toEqual(new BigNumber(2));
    expect(() => decimal(new Fraction(1n, 3n))).toThrow('implicitly');
    expect(complex(2)).toEqual(new Complex(2, 0));
    expect(complex(new Fraction(1n, 2n))).toEqual(new Complex(0.5, 0));
    const bare = createTyped({});
    expect(() => bare('complex', { Complex: () => 0 })(1)).toThrow('Complex');
  });
  it('dispatches scalar tests and maps nested collections without changing the input', () => {
    const typed = createTyped({ Complex, BigNumber, Fraction });
    const deps = { typed, config: DEFAULT_CONFIG, equal: Object.is, equalScalar: Object.is };
    const values = [-2, [0, 1.5]];
    expect(createIsNegative(deps)(values)).toEqual([true, [false, false]]);
    expect(createIsPositive(deps)(values)).toEqual([false, [false, true]]);
    expect(createIsZero(deps)(values)).toEqual([false, [true, false]]);
    expect(createIsInteger(deps)(values)).toEqual([true, [true, false]]);
    expect(createIsNaN(deps)([NaN, 2])).toEqual([true, false]);
    expect(createIsBounded(deps)([1, [2, Infinity]])).toBe(false);
    expect(createTypeOf(deps)(values)).toBe('Array');
    const clone = createClone(deps)(values);
    expect(clone).toEqual([-2, [0, 1.5]]);
    expect(clone).not.toBe(values);
  });
  it('preserves the mathjs error for a nonpositive bigint without toNumber', () => {
    const log = promoteLogarithm(Math.log(16), Math.log, {}, Number);
    expect(() => log(-1n)).toThrow('b.toNumber is not a function');
    expect(() => log(0n)).toThrow(TypeError);
    const message =
      'Bun' in globalThis
        ? "b.toNumber is not a function. (In 'b.toNumber()', 'b.toNumber' is undefined)"
        : 'b.toNumber is not a function';
    expect(() => log(-1n)).toThrow(new TypeError(message));
  });
  it('rejects a function without a constructor prototype', () => {
    expect(() => assertConstructor(() => {})).toThrow('Expected a function constructor');
  });
  it('keeps the constructor error and the ResultSet JSON round trip', () => {
    const ResultSet = createResultSet({});
    const Chain = createChainClass({ typed: createTyped({}), math: {} });
    for (const ctor of [ResultSet, Chain]) {
      expect(() => Reflect.apply(ctor, undefined, [])).toThrow(SyntaxError);
    }
    const values = new ResultSet([1, 2]);
    expect(ResultSet.fromJSON(values.toJSON()).valueOf()).toEqual([1, 2]);
  });
  it('provides lazy proxies, pipe and serialization on a chain', () => {
    const typed = createTyped({});
    const Chain = createChainClass({ typed, math: { double: (x: number) => 2 * x } });
    Chain.pendingProxies = () => ({ plus: (x: number, y: number) => x + y });
    const chain = createChain({ typed, Chain });
    const value = chain(3) as ChainInstance & {
      double(): ChainInstance;
      plus(y: number): ChainInstance;
    };
    expect(value.double().done()).toBe(6);
    expect(value.plus(4).done()).toBe(7);
    expect(value.pipe((x) => Number(x) ** 2).done()).toBe(9);
    expect(Chain.fromJSON(value.toJSON()).valueOf()).toBe(3);
    expect(value.toString()).toBe('3');
  });
  it('parses integral text exactly with decimal fallback and reports missing factories', () => {
    const parse = createParseNumberWithConfig({ config: { number: 'bigint' } });
    expect(parse('9007199254740993')).toBe(9007199254740993n);
    expect(parse('3.25')).toBe(3.25);
    expect(() => parse('oops')).toThrow(SyntaxError);
    for (const number of ['BigNumber', 'Fraction']) {
      expect(() => createParseNumberWithConfig({ config: { number } })('1')).toThrow(
        number + ' not available'
      );
    }
  });
});

describe('BigNumber factory helpers', () => {
  it('sums exact coefficients before rounding and handles cancellation, bounds and infinities', () => {
    class Bounded extends BigNumber {
      static override get precision() {
        return 4;
      }
      static rounding = 4;
      static minE = -10;
      static maxE = 10;
    }
    expect(sumDecimal(Bounded, ['1e8', '0.125', '-1e8'])).toBe('125e-3');
    expect(sumDecimal(Bounded, ['1.234', '0.0005'])).toBe('1235e-3');
    expect(sumDecimal(Bounded, ['0xff', '0b1'])).toBe('256e0');
    expect(sumDecimal(Bounded, [1, -1])).toBe(0);
    expect(sumDecimal(Bounded, ['1e-11', 0])).toBe(0);
    expect(sumDecimal(Bounded, ['1e11', 0])).toBe('Infinity');
    expect(sumDecimal(Bounded, [Infinity, -Infinity])).toBe('NaN');
  });
  it('rejects a decimal with an invalid constructor before allocating a bitwise result', () => {
    const value = new BigNumber(1);
    Object.defineProperty(value, 'constructor', { value: Object });
    expect(() => bitNotBigNumber(value)).toThrow('Expected a decimal constructor');
  });

  it('matches unbounded two’s complement operations beyond the safe integer range', () => {
    const big = (n: bigint | number) => new BigNumber(n);
    for (const x of [0n, 1n, -1n, 2n ** 68n + 3n, -(2n ** 71n) + 1n]) {
      const a = big(x);
      expect(bitNotBigNumber(a).toBigInt()).toBe(~x);
      for (const y of [-1n, 0n, 5n, -42n]) {
        const b = big(y);
        expect(bitAndBigNumber(a, b).toBigInt()).toBe(x & y);
        expect(bitOrBigNumber(a, b).toBigInt()).toBe(x | y);
        expect(bitXor(a, b).toBigInt()).toBe(x ^ y);
      }
      expect(leftShiftBigNumber(a, big(3)).toBigInt()).toBe(x << 3n);
      expect(rightArithShiftBigNumber(a, big(3)).toBigInt()).toBe(x >> 3n);
    }
    expect(() => bitAndBigNumber(big(1.5), big(2))).toThrow('Integers');
  });
});
