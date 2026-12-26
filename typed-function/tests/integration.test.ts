import { expect, it } from 'vitest';
import {
  TypeRegistry,
  convertToNumber,
  createTypedIntegration,
  initTypedWasm,
  isDenseMatrix,
  isMatrix,
  isNumberTypedArray,
  isSparseMatrix,
  isTypedWasmAvailable,
  isUnaryCollectionCallback,
  isUnit,
  unaryCollectionCallback,
} from '../src/internal.js';

// A separate set of constructors per host makes accidental global bindings observable.
function host() {
  class Complex {
    constructor(readonly real: number) {}
    static parse = (s: string) => new Complex(Number(s));
    static fromNumber = (n: number) => new Complex(n);
  }
  class Fraction {
    constructor(
      readonly numerator: bigint,
      readonly denominator: bigint
    ) {}
    static parse = (s: string) => new Fraction(BigInt(s), 1n);
    // This host only represents halves, so a quarter exercises the precision guard.
    static fromNumber = (n: number) => new Fraction(BigInt(Math.trunc(n * 2)), 2n);
    toNumber() {
      return Number(this.numerator) / Number(this.denominator);
    }
    valueOf() {
      return this.toNumber();
    }
    trunc() {
      return { numerator: this.numerator / this.denominator };
    }
  }
  class BigNumber {
    constructor(readonly value: number) {}
    static parse = (s: string) => new BigNumber(Number(s));
    static fromNumber = (n: number) => new BigNumber(n);
    static fromBigInt = (n: bigint) => new BigNumber(Number(n));
    static fromFraction = (f: Fraction) => new BigNumber(f.toNumber());
    valueOf() {
      return this.value;
    }
    toBigInt() {
      return BigInt(Math.trunc(this.value));
    }
  }
  const integration = createTypedIntegration({
    Complex,
    Fraction,
    BigNumber,
    isComplex: (x: unknown) => x instanceof Complex,
    isFraction: (x: unknown) => x instanceof Fraction,
    isBigNumber: (x: unknown) => x instanceof BigNumber,
    isDual: (x: unknown) => x === 'dual',
    digits: (n: number) => String(n).length,
  });
  return { Complex, Fraction, BigNumber, ...integration };
}

it('isolates dispatch and prototype registration across numeric hosts', () => {
  const a = host();
  const b = host();
  a.registerNativeTypes();
  a.registerNativeTypes();
  expect(b.Complex.prototype).not.toHaveProperty('type');
  b.registerNativeTypes();
  for (const h of [a, b]) {
    for (const name of ['Complex', 'Fraction', 'BigNumber'] as const) {
      expect(h[name].prototype).toHaveProperty('type', name);
      expect(h.mathTyped.convert('2', name)).toBeInstanceOf(h[name]);
    }
    const fresh = h.createMathTSTyped();
    expect(fresh).not.toBe(h.mathTyped);
    expect(fresh.convert(2, 'Complex')).toBeInstanceOf(h.Complex);
  }
  const accepts = a.mathTyped._findType('Complex').test;
  expect(accepts(new a.Complex(2))).toBe(true);
  expect(accepts(new b.Complex(2))).toBe(false);
  expect(a.mathTyped._findType('Dual').test('dual')).toBe(true);
});

it('uses host conversions and refuses precision loss before dispatch', () => {
  const { mathTyped, createTypedFunction, Fraction, BigNumber, Complex } = host();
  const convert = mathTyped.convert;
  const half = new Fraction(1n, 2n);
  const decimal = new BigNumber(0.5);
  expect(convert(0.5, 'Fraction')).toEqual(half);
  expect(convert(0.5, 'BigNumber')).toEqual(decimal);
  expect(convert(2n, 'Fraction')).toEqual(new Fraction(2n, 1n));
  expect(convert(2n, 'BigNumber')).toEqual(new BigNumber(2));
  expect(convert(half, 'BigNumber')).toEqual(decimal);
  for (const value of [half, decimal]) {
    expect(convert(value, 'Complex')).toEqual(new Complex(0.5));
    expect(convert(value, 'number')).toBe(0.5);
    expect(convert(value, 'bigint')).toBe(0n);
  }
  expect(convert(-2.5, 'bigint')).toBe(-2n);
  expect(convert('42', 'bigint')).toBe(42n);
  expect(() => convert(0.25, 'Fraction')).toThrow(/precision/);
  expect(() => convert(1e15, 'BigNumber')).toThrow(/15 significant digits/);
  const choose = createTypedFunction('choose', {
    number: () => 'number',
    Complex: () => 'complex',
    BigNumber: () => 'decimal',
  });
  expect(choose('2')).toBe('number');
  expect(choose(decimal)).toBe('decimal');
});

it('round-trips nested arrays through matrix access and preserves a vector’s own shape', () => {
  const { mathTyped } = host();
  const rows = [
    [1, 2],
    [3, 4],
  ];
  const matrix = mathTyped.convert(rows, 'Matrix');
  expect(isMatrix(matrix)).toBe(true);
  expect(isDenseMatrix(matrix)).toBe(true);
  expect(isSparseMatrix(matrix)).toBe(false);
  expect(mathTyped.convert(matrix, 'Array')).toEqual(rows);
  const vector = { type: 'SparseMatrix', rows: 2, cols: 0, get: () => 0, toArray: () => [1, 2] };
  expect(isSparseMatrix(vector)).toBe(true);
  expect(mathTyped.convert(vector, 'Array')).toEqual([1, 2]);
});

it('distinguishes number views and widens a numeric view for dispatch', () => {
  const { createTypedFunction } = host();
  const widen = createTypedFunction('widen', { Float64Array: (x: Float64Array) => x });
  expect(widen(new Int16Array([-2, 3]))).toEqual(new Float64Array([-2, 3]));
  for (const x of [new BigInt64Array(1), new BigUint64Array(1), new DataView(new ArrayBuffer(1))]) {
    expect(isNumberTypedArray(x)).toBe(false);
  }
});

it('checks scalar input before coercion', () => {
  expect(convertToNumber(2)).toBe(2);
  expect(convertToNumber('2e3')).toBe(2000);
  expect(convertToNumber(true)).toBe(1);
  expect(convertToNumber(false)).toBe(0);
  expect(convertToNumber(3n)).toBe(3);
  expect(convertToNumber([1])).toBeUndefined();
  expect(() => convertToNumber('3abc')).toThrow(/Cannot convert/);
  expect(() => convertToNumber(2n ** 53n)).toThrow(/max safe/);
  expect(() => convertToNumber(-(2n ** 53n))).toThrow(/min safe/);
});

it('recognizes native and legacy unit shapes', () => {
  expect(isUnit({ type: 'Unit', value: 1, dimensions: [] })).toBe(true);
  expect(isUnit({ type: 'Legacy', value: 1, unit: 'm' })).toBe(true);
  expect(isUnit({ type: 'Unit', value: 1 })).toBe(false);
  expect(isUnit({})).toBe(false);
  expect(isUnit(null)).toBe(false);
});

it('marks only the registered unary callback', () => {
  const callback = () => 1;
  expect(isUnaryCollectionCallback(callback)).toBe(false);
  expect(unaryCollectionCallback(callback)).toBe(callback);
  expect(isUnaryCollectionCallback(callback)).toBe(true);
});

it('rebuilds a cached registry after conversion changes and clears its types', () => {
  class Box {}
  const registry = new TypeRegistry();
  registry.registerType('Box', (x): x is Box => x instanceof Box);
  expect(registry.hasType('Box')).toBe(true);
  expect(registry.getTypeNames()).toEqual(['Box']);
  const first = registry.build();
  expect(registry.build()).toBe(first);
  registry.registerConversion('number', 'Box', () => new Box());
  expect(registry.hasConversion('number', 'Box')).toBe(true);
  expect(registry.build()).not.toBe(first);
  expect(registry.build().convert(1, 'Box')).toBeInstanceOf(Box);
  registry.clear();
  expect(registry.hasType('Box')).toBe(false);
  expect(registry.hasConversion('number', 'Box')).toBe(false);
});

it('reports consistent backend state on repeated initialization', async () => {
  const active = await initTypedWasm({ preferWasm: false });
  expect(isTypedWasmAvailable()).toBe(active);
  expect(await initTypedWasm()).toBe(active);
});
