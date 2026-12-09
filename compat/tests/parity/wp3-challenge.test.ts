import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { deepEqual, deepStrictEqual } from 'node:assert/strict';
import { describe, expect, it } from 'vitest';

function isConstructor(value: unknown): value is new (...args: unknown[]) => object {
  return typeof value === 'function';
}

function extend(base: new (...args: unknown[]) => object): new (...args: unknown[]) => object {
  return class Sub extends base {};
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

function callMethod(value: object, name: string, args: unknown[]): unknown {
  const method = Reflect.get(value, name);
  if (typeof method !== 'function') throw new TypeError(`${name} is not a method`);
  return Reflect.apply(method, value, args);
}

function asObject(value: unknown, label: string): object {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    throw new TypeError(label);
  }
  return value;
}

const namedPair: [object, object] = [compat, mathjs];
const createdPair: [object, object] = [compat.create(compat.all), mathjs.create(mathjs.all)];
const pairs: [object, object][] = [namedPair, createdPair];

const denseData = [
  [1, 2],
  [3, 4],
];
const sparseData = [
  [1, 0],
  [0, 2],
];

describe('WP3 challenge vs mathjs 15.3.0', () => {
  it('named SparseMatrix instances use SparseMatrix.prototype (construction, ops, JSON)', () => {
    for (const [actual] of pairs) {
      const Ctor = Reflect.get(actual, 'SparseMatrix');
      const built = construct(actual, 'SparseMatrix', [sparseData]);
      expect(Object.getPrototypeOf(built)).toBe(Reflect.get(Ctor, 'prototype'));
      expect(built instanceof (Ctor as new (...args: never[]) => object)).toBe(true);
      expect(Reflect.get(built, 'constructor')).toBe(Ctor);

      const cloned = asObject(callMethod(built, 'clone', []), 'clone');
      const added = asObject(call(actual, 'add', [built, built]), 'add');
      const json = asObject(callMethod(built, 'toJSON', []), 'toJSON');
      const fromJson = asObject(callMethod(asObject(Ctor, 'ctor'), 'fromJSON', [json]), 'fromJSON');
      const revived = asObject(
        JSON.parse(
          JSON.stringify(built),
          Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown
        ),
        'reviver'
      );
      for (const matrix of [cloned, added, fromJson, revived]) {
        expect(Object.getPrototypeOf(matrix)).toBe(Reflect.get(Ctor, 'prototype'));
      }
    }
  });

  it('SparseMatrix Object.keys order after clone, ops, and fromJSON matches mathjs', () => {
    for (const [actual, expected] of pairs) {
      const left = construct(actual, 'SparseMatrix', [sparseData]);
      const right = construct(expected, 'SparseMatrix', [sparseData]);
      expect(Object.keys(left)).toEqual(Object.keys(right));

      const leftClone = asObject(callMethod(left, 'clone', []), 'clone');
      const rightClone = asObject(callMethod(right, 'clone', []), 'clone');
      expect(Object.keys(leftClone)).toEqual(Object.keys(rightClone));

      const leftAdd = asObject(call(actual, 'add', [left, left]), 'add');
      const rightAdd = asObject(call(expected, 'add', [right, right]), 'add');
      expect(Object.keys(leftAdd)).toEqual(Object.keys(rightAdd));

      const leftMul = asObject(call(actual, 'multiply', [left, left]), 'multiply');
      const rightMul = asObject(call(expected, 'multiply', [right, right]), 'multiply');
      expect(Object.keys(leftMul)).toEqual(Object.keys(rightMul));

      const leftTr = asObject(call(actual, 'transpose', [left]), 'transpose');
      const rightTr = asObject(call(expected, 'transpose', [right]), 'transpose');
      expect(Object.keys(leftTr)).toEqual(Object.keys(rightTr));

      const leftMap = asObject(callMethod(left, 'map', [(x: number) => x]), 'map');
      const rightMap = asObject(callMethod(right, 'map', [(x: number) => x]), 'map');
      expect(Object.keys(leftMap)).toEqual(Object.keys(rightMap));

      const json = callMethod(left, 'toJSON', []);
      const fromLeft = asObject(
        callMethod(asObject(Reflect.get(actual, 'SparseMatrix'), 'ctor'), 'fromJSON', [json]),
        'fromJSON'
      );
      const fromRight = asObject(
        callMethod(asObject(Reflect.get(expected, 'SparseMatrix'), 'ctor'), 'fromJSON', [json]),
        'fromJSON'
      );
      expect(Object.keys(fromLeft)).toEqual(Object.keys(fromRight));

      const reviverLeft = Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown;
      const reviverRight = Reflect.get(expected, 'reviver') as (k: string, v: unknown) => unknown;
      const revivedLeft = asObject(JSON.parse(JSON.stringify(left), reviverLeft), 'reviver');
      const revivedRight = asObject(JSON.parse(JSON.stringify(right), reviverRight), 'reviver');
      expect(Object.keys(revivedLeft)).toEqual(Object.keys(revivedRight));
    }
  });

  it('isZero own props do not leak into JSON and Node deepEqual of clone still holds', () => {
    for (const [actual] of pairs) {
      const built = construct(actual, 'SparseMatrix', [sparseData]);
      const parsed = JSON.parse(JSON.stringify(built)) as Record<string, unknown>;
      expect(Object.hasOwn(parsed, 'isZero')).toBe(false);
      expect(Object.hasOwn(parsed, 'isZero_Full')).toBe(false);
      const cloned = asObject(callMethod(built, 'clone', []), 'clone');
      expect(() => deepEqual(built, cloned)).not.toThrow();
      expect(() => deepStrictEqual(built, cloned)).not.toThrow();
    }
  });

  it('named DenseMatrix prototype identity holds for operation results and JSON round-trip', () => {
    for (const [actual, expected] of pairs) {
      const Ctor = Reflect.get(actual, 'DenseMatrix');
      const Oracle = Reflect.get(expected, 'DenseMatrix');
      const left = construct(actual, 'DenseMatrix', [denseData]);
      const right = construct(expected, 'DenseMatrix', [denseData]);
      expect(Object.getPrototypeOf(left)).toBe(Reflect.get(Ctor, 'prototype'));
      expect(Object.getPrototypeOf(right)).toBe(Reflect.get(Oracle, 'prototype'));
      expect(left instanceof (Ctor as new (...args: never[]) => object)).toBe(true);
      expect(Reflect.get(left, 'constructor')).toBe(Ctor);
      expect(call(actual, 'isDenseMatrix', [left])).toBe(true);

      const ops: object[] = [
        asObject(call(actual, 'add', [left, left]), 'add'),
        asObject(call(actual, 'multiply', [left, left]), 'multiply'),
        asObject(call(actual, 'transpose', [left]), 'transpose'),
        asObject(callMethod(left, 'clone', []), 'clone'),
        asObject(callMethod(left, 'map', [(x: number) => x + 1]), 'map'),
        asObject(call(actual, 'subset', [left, call(actual, 'index', [0, 0]), 9]), 'subset'),
      ];
      for (const matrix of ops) {
        expect(Object.getPrototypeOf(matrix)).toBe(Reflect.get(Ctor, 'prototype'));
        expect(matrix instanceof (Ctor as new (...args: never[]) => object)).toBe(true);
        expect(Reflect.get(matrix, 'constructor')).toBe(Ctor);
        expect(call(actual, 'isDenseMatrix', [matrix])).toBe(true);
      }

      const json = callMethod(left, 'toJSON', []);
      const fromJson = asObject(callMethod(asObject(Ctor, 'ctor'), 'fromJSON', [json]), 'fromJSON');
      expect(Object.getPrototypeOf(fromJson)).toBe(Reflect.get(Ctor, 'prototype'));
      const revived = asObject(
        JSON.parse(
          JSON.stringify(left),
          Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown
        ),
        'reviver'
      );
      expect(Object.getPrototypeOf(revived)).toBe(Reflect.get(Ctor, 'prototype'));
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
    }
  });

  it('named DenseMatrix(2, 2) matches mathjs (no numeric-dimension overload)', () => {
    const namedCtor = Reflect.get(compat, 'DenseMatrix');
    const mathCtor = Reflect.get(mathjs, 'DenseMatrix');
    expect(() =>
      Reflect.construct(mathCtor as new (...args: unknown[]) => object, [2, 2])
    ).toThrow();
    expect(() =>
      Reflect.construct(namedCtor as new (...args: unknown[]) => object, [2, 2])
    ).toThrow();
  });

  it('numeric subclass of named DenseMatrix does not write isMatrix onto the subclass prototype', () => {
    const Dense = Reflect.get(compat, 'DenseMatrix');
    if (!isConstructor(Dense)) throw new TypeError('DenseMatrix');
    const Sub = extend(Dense);
    expect(Object.getOwnPropertyDescriptor(Sub.prototype, 'isMatrix')).toBeUndefined();
    Reflect.construct(Sub, [2, 2]);
    expect(Object.getOwnPropertyDescriptor(Sub.prototype, 'isMatrix')).toBeUndefined();
  });

  it('boxed subclass of named DenseMatrix keeps Sub.prototype as [[Prototype]]', () => {
    const Dense = Reflect.get(compat, 'DenseMatrix');
    if (!isConstructor(Dense)) throw new TypeError('DenseMatrix');
    const Sub = extend(Dense);
    const m = Reflect.construct(Sub, [
      [
        [1, 2],
        [3, 4],
      ],
    ]);
    expect(Object.getPrototypeOf(m)).toBe(Sub.prototype);
    expect(m instanceof Sub).toBe(true);
    const OracleDense = Reflect.get(mathjs, 'DenseMatrix');
    if (!isConstructor(OracleDense)) throw new TypeError('DenseMatrix');
    const OracleSub = extend(OracleDense);
    const o = Reflect.construct(OracleSub, [
      [
        [1, 2],
        [3, 4],
      ],
    ]);
    expect(Object.getPrototypeOf(o)).toBe(OracleSub.prototype);
  });

  it('Unit own names omit cycles and _exactSI after clone, to, arithmetic, parse, and fromJSON', () => {
    for (const [actual, expected] of pairs) {
      const left = asObject(call(actual, 'unit', ['5 cm']), 'unit');
      const right = asObject(call(expected, 'unit', ['5 cm']), 'unit');
      const samples: [object, object][] = [
        [left, right],
        [
          asObject(callMethod(left, 'clone', []), 'clone'),
          asObject(callMethod(right, 'clone', []), 'clone'),
        ],
        [
          asObject(callMethod(left, 'to', ['m']), 'to'),
          asObject(callMethod(right, 'to', ['m']), 'to'),
        ],
        [
          asObject(call(actual, 'add', [left, call(actual, 'unit', ['2 cm'])]), 'add'),
          asObject(call(expected, 'add', [right, call(expected, 'unit', ['2 cm'])]), 'add'),
        ],
        [
          asObject(call(actual, 'multiply', [left, 2]), 'mul'),
          asObject(call(expected, 'multiply', [right, 2]), 'mul'),
        ],
        [
          asObject(call(actual, 'evaluate', ['3 inch']), 'parse'),
          asObject(call(expected, 'evaluate', ['3 inch']), 'parse'),
        ],
      ];
      const json = callMethod(left, 'toJSON', []);
      const Unit = asObject(Reflect.get(actual, 'Unit'), 'Unit');
      const OracleUnit = asObject(Reflect.get(expected, 'Unit'), 'Unit');
      samples.push([
        asObject(callMethod(Unit, 'fromJSON', [json]), 'fromJSON'),
        asObject(callMethod(OracleUnit, 'fromJSON', [json]), 'fromJSON'),
      ]);
      const reviverLeft = Reflect.get(actual, 'reviver') as (k: string, v: unknown) => unknown;
      const reviverRight = Reflect.get(expected, 'reviver') as (k: string, v: unknown) => unknown;
      samples.push([
        asObject(JSON.parse(JSON.stringify(left), reviverLeft), 'reviver'),
        asObject(JSON.parse(JSON.stringify(right), reviverRight), 'reviver'),
      ]);
      for (const [a, e] of samples) {
        expect(Object.getOwnPropertyNames(a)).toEqual(Object.getOwnPropertyNames(e));
        expect(Object.getOwnPropertyNames(a)).not.toContain('cycles');
        expect(Object.getOwnPropertyNames(a)).not.toContain('_exactSI');
      }
    }
  });
});
