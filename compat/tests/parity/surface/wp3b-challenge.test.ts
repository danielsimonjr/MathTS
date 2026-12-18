import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';

function isConstructor(value: unknown): value is new (...args: unknown[]) => object {
  return typeof value === 'function';
}

function extend(base: new (...args: unknown[]) => object): new (...args: unknown[]) => object {
  return class Sub extends base {};
}

function asFunction(value: unknown, label: string): Function {
  if (typeof value !== 'function') throw new TypeError(`${label} is not a function`);
  return value;
}

function asObject(value: unknown, label: string): object {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    throw new TypeError(label);
  }
  return value;
}

function construct(api: object, name: string, args: unknown[]): object {
  const ctor = Reflect.get(api, name);
  if (!isConstructor(ctor)) throw new TypeError(`${name} is not a constructor`);
  return Reflect.construct(ctor, args);
}

function call(api: object, name: string, args: unknown[]): unknown {
  const fn = Reflect.get(api, name);
  if (typeof fn !== 'function') throw new TypeError(`${name} is not a function`);
  return Reflect.apply(fn, api, args);
}

function flags(owner: object, key: string): { e: boolean; w: boolean | 'acc'; c: boolean } | null {
  const descriptor = Object.getOwnPropertyDescriptor(owner, key);
  if (!descriptor) return null;
  return {
    e: descriptor.enumerable === true,
    w: 'writable' in descriptor ? descriptor.writable === true : 'acc',
    c: descriptor.configurable === true,
  };
}

const namedPair: [object, object] = [compat, mathjs];
const createdPair: [object, object] = [compat.create(compat.all), mathjs.create(mathjs.all)];
const surfaces: [object, object][] = [namedPair, [compat.default, mathjs], createdPair];

describe('WP3b challenge vs mathjs 15.3.0', () => {
  it('DenseMatrix.prototype and SparseMatrix.prototype inherit Matrix.prototype', () => {
    for (const [actual, expected] of surfaces) {
      for (const name of ['DenseMatrix', 'SparseMatrix']) {
        const left = asFunction(Reflect.get(actual, name), name);
        const right = asFunction(Reflect.get(expected, name), name);
        const leftMatrix = asFunction(Reflect.get(actual, 'Matrix'), 'Matrix');
        const rightMatrix = asFunction(Reflect.get(expected, 'Matrix'), 'Matrix');
        expect(Object.getPrototypeOf(left.prototype)).toBe(leftMatrix.prototype);
        expect(Object.getPrototypeOf(right.prototype)).toBe(rightMatrix.prototype);
        expect(Object.getOwnPropertyNames(left.prototype)).toEqual(
          Object.getOwnPropertyNames(right.prototype)
        );
      }
    }
  });

  it('a matrix from one create(all) is not instanceof another factory Matrix', () => {
    const left = compat.create(compat.all);
    const right = compat.create(compat.all);
    const mathLeft = mathjs.create(mathjs.all);
    const mathRight = mathjs.create(mathjs.all);
    const dense = construct(left, 'DenseMatrix', [
      [
        [1, 2],
        [3, 4],
      ],
    ]);
    const oracle = construct(mathLeft, 'DenseMatrix', [
      [
        [1, 2],
        [3, 4],
      ],
    ]);
    const denseCtor = asFunction(Reflect.get(left, 'DenseMatrix'), 'DenseMatrix');
    const foreignDense = asFunction(Reflect.get(right, 'DenseMatrix'), 'DenseMatrix');
    const foreignMatrix = asFunction(Reflect.get(right, 'Matrix'), 'Matrix');
    const oracleForeignDense = asFunction(Reflect.get(mathRight, 'DenseMatrix'), 'DenseMatrix');
    const oracleForeignMatrix = asFunction(Reflect.get(mathRight, 'Matrix'), 'Matrix');
    expect(dense instanceof denseCtor).toBe(true);
    expect(dense instanceof foreignDense).toBe(oracle instanceof oracleForeignDense);
    expect(dense instanceof foreignMatrix).toBe(oracle instanceof oracleForeignMatrix);
    expect(oracle instanceof oracleForeignMatrix).toBe(false);
  });

  it('create(all) DenseMatrix and SparseMatrix own static names match mathjs', () => {
    const actual = createdPair[0];
    const expected = createdPair[1];
    expect(
      Object.getOwnPropertyNames(asFunction(Reflect.get(actual, 'DenseMatrix'), 'Dense'))
    ).toEqual(
      Object.getOwnPropertyNames(asFunction(Reflect.get(expected, 'DenseMatrix'), 'Dense'))
    );
    expect(
      Object.getOwnPropertyNames(asFunction(Reflect.get(actual, 'SparseMatrix'), 'Sparse'))
    ).toEqual(
      Object.getOwnPropertyNames(asFunction(Reflect.get(expected, 'SparseMatrix'), 'Sparse'))
    );
    for (const name of ['diagonal', 'fromJSON', '_swapRows']) {
      expect(flags(asFunction(Reflect.get(actual, 'DenseMatrix'), 'Dense'), name)).toEqual(
        flags(asFunction(Reflect.get(expected, 'DenseMatrix'), 'Dense'), name)
      );
    }
    for (const name of ['diagonal', 'fromJSON', '_swapRows', '_forEachRow']) {
      expect(flags(asFunction(Reflect.get(actual, 'SparseMatrix'), 'Sparse'), name)).toEqual(
        flags(asFunction(Reflect.get(expected, 'SparseMatrix'), 'Sparse'), name)
      );
    }
  });

  it('subclassed BigNumber instances keep the Decimal constructor like mathjs', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const Ctor = asFunction(Reflect.get(actual, 'BigNumber'), 'BigNumber');
      const Oracle = asFunction(Reflect.get(expected, 'BigNumber'), 'BigNumber');
      if (!isConstructor(Ctor) || !isConstructor(Oracle)) {
        throw new TypeError('BigNumber is not a constructor');
      }
      const Sub = extend(Ctor);
      const OracleSub = extend(Oracle);
      const left = Reflect.construct(Sub, [2]);
      const right = Reflect.construct(OracleSub, [2]);
      expect(Object.getPrototypeOf(left)).toBe(Sub.prototype);
      expect(Object.getPrototypeOf(right)).toBe(OracleSub.prototype);
      expect(left instanceof Sub).toBe(true);
      expect(right instanceof OracleSub).toBe(true);
      expect(Reflect.get(left, 'constructor')).toBe(Ctor);
      expect(Reflect.get(right, 'constructor')).toBe(Oracle);
      expect(Object.hasOwn(left, 'constructor')).toBe(true);
      expect(Object.hasOwn(right, 'constructor')).toBe(true);
      const plus = Reflect.get(left, 'plus');
      const oraclePlus = Reflect.get(right, 'plus');
      if (typeof plus !== 'function' || typeof oraclePlus !== 'function') {
        throw new TypeError('plus is not a function');
      }
      const sum = asObject(Reflect.apply(plus, left, [3]), 'plus');
      const oracleSum = asObject(Reflect.apply(oraclePlus, right, [3]), 'plus');
      expect(sum instanceof Sub).toBe(oracleSum instanceof OracleSub);
      expect(Reflect.get(sum, 'constructor')).toBe(Ctor);
      expect(Reflect.get(oracleSum, 'constructor')).toBe(Oracle);
    }
  });

  it('BigNumber static own names, writable prototype, and JSON match mathjs', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const Ctor = asFunction(Reflect.get(actual, 'BigNumber'), 'BigNumber');
      const Oracle = asFunction(Reflect.get(expected, 'BigNumber'), 'BigNumber');
      expect(Object.getOwnPropertyNames(Ctor)).toEqual(Object.getOwnPropertyNames(Oracle));
      expect(Object.getOwnPropertyDescriptor(Ctor, 'prototype')?.writable).toBe(
        Object.getOwnPropertyDescriptor(Oracle, 'prototype')?.writable
      );
      expect(Object.hasOwn(Ctor, 'atan2')).toBe(true);
      const left = construct(actual, 'BigNumber', [2]);
      const right = construct(expected, 'BigNumber', [2]);
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
      const revived = JSON.parse(
        JSON.stringify(left),
        Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown
      );
      const oracleRevived = JSON.parse(
        JSON.stringify(right),
        Reflect.get(expected, 'reviver') as (k: string, v: unknown) => unknown
      );
      expect(revived instanceof Ctor).toBe(true);
      expect(oracleRevived instanceof Oracle).toBe(true);
    }
  });

  it('Fraction prototype own names match mathjs and JSON round-trips', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const Ctor = asFunction(Reflect.get(actual, 'Fraction'), 'Fraction');
      const Oracle = asFunction(Reflect.get(expected, 'Fraction'), 'Fraction');
      expect(Object.getOwnPropertyNames(Ctor.prototype)).toEqual(
        Object.getOwnPropertyNames(Oracle.prototype)
      );
      expect(Object.getOwnPropertyNames(Ctor)).toEqual(Object.getOwnPropertyNames(Oracle));
      const left = construct(actual, 'Fraction', [1, 2]);
      const right = construct(expected, 'Fraction', [1, 2]);
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
    }
  });

  it('cloned BigNumber JSON is a string like mathjs', () => {
    const actualCtor = asFunction(Reflect.get(createdPair[0], 'BigNumber'), 'BigNumber');
    const expectedCtor = asFunction(Reflect.get(createdPair[1], 'BigNumber'), 'BigNumber');
    const cloneFn = Reflect.get(actualCtor, 'clone');
    const oracleCloneFn = Reflect.get(expectedCtor, 'clone');
    if (typeof cloneFn !== 'function' || typeof oracleCloneFn !== 'function') {
      throw new TypeError('BigNumber.clone is not a function');
    }
    const Clone = asFunction(Reflect.apply(cloneFn, actualCtor, []), 'clone');
    const OracleClone = asFunction(Reflect.apply(oracleCloneFn, expectedCtor, []), 'clone');
    const left = Reflect.construct(Clone, [2]);
    const right = Reflect.construct(OracleClone, [2]);
    const leftJson = Reflect.apply(asFunction(Reflect.get(left, 'toJSON'), 'toJSON'), left, []);
    const rightJson = Reflect.apply(asFunction(Reflect.get(right, 'toJSON'), 'toJSON'), right, []);
    expect(leftJson).toBe(rightJson);
    expect(leftJson).toBe('2');
  });

  it('same-factory matrix JSON reviver keeps constructor identity', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const dense = construct(actual, 'DenseMatrix', [
        [
          [1, 2],
          [3, 4],
        ],
      ]);
      const oracle = construct(expected, 'DenseMatrix', [
        [
          [1, 2],
          [3, 4],
        ],
      ]);
      const Ctor = asFunction(Reflect.get(actual, 'DenseMatrix'), 'DenseMatrix');
      const Oracle = asFunction(Reflect.get(expected, 'DenseMatrix'), 'DenseMatrix');
      const revived = asObject(
        JSON.parse(
          JSON.stringify(dense),
          Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown
        ),
        'reviver'
      );
      const oracleRevived = asObject(
        JSON.parse(
          JSON.stringify(oracle),
          Reflect.get(expected, 'reviver') as (k: string, v: unknown) => unknown
        ),
        'reviver'
      );
      expect(Object.getPrototypeOf(revived)).toBe(Ctor.prototype);
      expect(Object.getPrototypeOf(oracleRevived)).toBe(Oracle.prototype);
      expect(call(actual, 'add', [revived, revived])).toBeTruthy();
    }
  });

  it('BigNumber [[Prototype]] is Function.prototype, like mathjs', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const Ctor = asFunction(Reflect.get(actual, 'BigNumber'), 'BigNumber');
      const Oracle = asFunction(Reflect.get(expected, 'BigNumber'), 'BigNumber');
      expect(Object.getPrototypeOf(Ctor)).toBe(Function.prototype);
      expect(Object.getPrototypeOf(Oracle)).toBe(Function.prototype);
      expect(Reflect.get(Ctor, 'fromNumber')).toBeUndefined();
      expect(Reflect.get(Oracle, 'fromNumber')).toBeUndefined();
    }
  });

  it('named DenseMatrix and SparseMatrix own static names match mathjs', () => {
    for (const name of ['DenseMatrix', 'SparseMatrix']) {
      const left = asFunction(Reflect.get(namedPair[0], name), name);
      const right = asFunction(Reflect.get(namedPair[1], name), name);
      expect(Object.getOwnPropertyNames(left)).toEqual(Object.getOwnPropertyNames(right));
      expect(Object.getPrototypeOf(left)).toBe(Function.prototype);
      expect(Object.getPrototypeOf(right)).toBe(Function.prototype);
      for (const key of Object.getOwnPropertyNames(right)) {
        expect(flags(left, key)).toEqual(flags(right, key));
      }
    }
  });

  it('create(all) matrix prototype is writable like mathjs', () => {
    for (const name of ['DenseMatrix', 'SparseMatrix', 'Matrix']) {
      const left = asFunction(Reflect.get(createdPair[0], name), name);
      const right = asFunction(Reflect.get(createdPair[1], name), name);
      expect(Object.getOwnPropertyDescriptor(left, 'prototype')?.writable).toBe(true);
      expect(flags(left, 'prototype')).toEqual(flags(right, 'prototype'));
      expect(Object.getPrototypeOf(left)).toBe(Function.prototype);
    }
  });

  it('acoth of a BigNumber matches mathjs (new Decimal(1) uses the implementation class)', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const left = call(actual, 'acoth', [call(actual, 'bignumber', [2])]);
      const right = call(expected, 'acoth', [call(expected, 'bignumber', [2])]);
      expect(String(left)).toBe(String(right));
    }
  });

  it('bitwise BigNumber results keep the published Decimal constructor', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const left = asObject(
        call(actual, 'bitAnd', [call(actual, 'bignumber', [5]), true]),
        'bitAnd'
      );
      const right = asObject(
        call(expected, 'bitAnd', [call(expected, 'bignumber', [5]), true]),
        'bitAnd'
      );
      expect(Reflect.get(left, 'constructor')).toBe(Reflect.get(actual, 'BigNumber'));
      expect(Reflect.get(right, 'constructor')).toBe(Reflect.get(expected, 'BigNumber'));
    }
  });

  it('Fraction public prototype own names match mathjs (kernel aliases are inherited)', () => {
    for (const [actual, expected] of [namedPair, createdPair]) {
      const Ctor = asFunction(Reflect.get(actual, 'Fraction'), 'Fraction');
      const Oracle = asFunction(Reflect.get(expected, 'Fraction'), 'Fraction');
      expect(Object.getOwnPropertyNames(Ctor.prototype)).toEqual(
        Object.getOwnPropertyNames(Oracle.prototype)
      );
      expect(Object.getPrototypeOf(Ctor.prototype)).toBe(Object.prototype);
      expect(Object.getPrototypeOf(Oracle.prototype)).toBe(Object.prototype);
      const left = construct(actual, 'Fraction', [1, 2]);
      const right = construct(expected, 'Fraction', [1, 2]);
      expect(Reflect.get(left, 'numerator')).toBeUndefined();
      expect(Reflect.get(right, 'numerator')).toBeUndefined();
      expect(Reflect.get(left, 'n')).toBe(Reflect.get(right, 'n'));
      expect(Reflect.get(left, 'd')).toBe(Reflect.get(right, 'd'));
    }
  });
});
