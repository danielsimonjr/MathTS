import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';

function isConstructor(value: unknown): value is new (...args: unknown[]) => object {
  return typeof value === 'function';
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

function instanceOf(value: object, api: object, name: string): boolean {
  const ctor = Reflect.get(api, name);
  if (typeof ctor !== 'function') throw new TypeError(`${name} is not a constructor`);
  return value instanceof ctor;
}

const pairs: [object, object][] = [
  [compat, mathjs],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
];

const denseData = [
  [1, 2],
  [3, 4],
];

describe('constructor and prototype reflection (#2432)', () => {
  it('named DenseMatrix instances use DenseMatrix.prototype', () => {
    for (const [actual, expected] of pairs) {
      const built = construct(actual, 'DenseMatrix', [[[1]], 'number']);
      const ctor = Reflect.get(actual, 'DenseMatrix');
      expect(Object.getPrototypeOf(built)).toBe(Reflect.get(ctor, 'prototype'));
      const oracleBuilt = construct(expected, 'DenseMatrix', [[[1]], 'number']);
      const oracleCtor = Reflect.get(expected, 'DenseMatrix');
      expect(Object.getPrototypeOf(oracleBuilt)).toBe(Reflect.get(oracleCtor, 'prototype'));

      const left = construct(actual, 'DenseMatrix', [denseData]);
      const right = construct(expected, 'DenseMatrix', [denseData]);
      expect(callMethod(left, 'toArray', [])).toEqual(callMethod(right, 'toArray', []));
      const sumLeft = call(actual, 'add', [left, left]);
      const sumRight = call(expected, 'add', [right, right]);
      if (typeof sumLeft !== 'object' || sumLeft === null) throw new TypeError('dense sum');
      if (typeof sumRight !== 'object' || sumRight === null) throw new TypeError('dense sum');
      expect(callMethod(sumLeft, 'toArray', [])).toEqual(callMethod(sumRight, 'toArray', []));
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
      expect(JSON.parse(JSON.stringify(callMethod(left, 'toJSON', [])))).toEqual(
        callMethod(left, 'toJSON', [])
      );
    }
  });

  it('SparseMatrix own keys match mathjs, including isZero and isZero_Full', () => {
    for (const [actual, expected] of pairs) {
      const left = construct(actual, 'SparseMatrix', [[[1]]]);
      const right = construct(expected, 'SparseMatrix', [[[1]]]);
      expect(Object.keys(left)).toEqual(Object.keys(right));
      expect(Object.keys(left)).toEqual([
        '_values',
        '_index',
        '_ptr',
        '_datatype',
        'zero',
        'isZero',
        '_size',
        'isZero_Full',
      ]);
      expect(callMethod(left, 'toArray', [])).toEqual(callMethod(right, 'toArray', []));
      const leftClone = callMethod(left, 'clone', []);
      const rightClone = callMethod(right, 'clone', []);
      if (typeof leftClone !== 'object' || leftClone === null) throw new TypeError('clone');
      if (typeof rightClone !== 'object' || rightClone === null) throw new TypeError('clone');
      expect(callMethod(leftClone, 'toArray', [])).toEqual(callMethod(rightClone, 'toArray', []));
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
    }
  });

  it('unit own names omit cycles and _exactSI', () => {
    for (const [actual, expected] of pairs) {
      const left = call(actual, 'unit', ['5 cm']);
      const right = call(expected, 'unit', ['5 cm']);
      if (typeof left !== 'object' || left === null) throw new TypeError('unit');
      if (typeof right !== 'object' || right === null) throw new TypeError('unit');
      expect(Object.getOwnPropertyNames(left)).toEqual(Object.getOwnPropertyNames(right));
      expect(Object.getOwnPropertyNames(left)).not.toContain('cycles');
      expect(Object.getOwnPropertyNames(left)).not.toContain('_exactSI');
      const extraLeft = call(actual, 'unit', ['2 cm']);
      const extraRight = call(expected, 'unit', ['2 cm']);
      const sumLeft = call(actual, 'add', [left, extraLeft]);
      const sumRight = call(expected, 'add', [right, extraRight]);
      expect(callMethod(left, 'toNumeric', ['m'])).toEqual(callMethod(right, 'toNumeric', ['m']));
      if (typeof sumLeft !== 'object' || sumLeft === null) throw new TypeError('unit sum');
      if (typeof sumRight !== 'object' || sumRight === null) throw new TypeError('unit sum');
      expect(callMethod(sumLeft, 'toString', [])).toBe(callMethod(sumRight, 'toString', []));
      expect(callMethod(sumLeft, 'toNumeric', ['m'])).toEqual(
        callMethod(sumRight, 'toNumeric', ['m'])
      );
      expect(JSON.parse(JSON.stringify(left))).toEqual(JSON.parse(JSON.stringify(right)));
      expect(Object.getOwnPropertyNames(sumLeft)).toEqual(Object.getOwnPropertyNames(sumRight));
    }
  });

  it('DenseMatrix and SparseMatrix prototypes inherit Matrix.prototype', () => {
    const surfaces: [object, object][] = [
      [compat, mathjs],
      [compat.default, mathjs],
      [compat.create(compat.all), mathjs.create(mathjs.all)],
    ];
    for (const [actual, expected] of surfaces) {
      for (const name of ['DenseMatrix', 'SparseMatrix']) {
        const left = Reflect.get(actual, name);
        const right = Reflect.get(expected, name);
        const leftMatrix = Reflect.get(actual, 'Matrix');
        const rightMatrix = Reflect.get(expected, 'Matrix');
        expect(Object.getPrototypeOf(Reflect.get(left, 'prototype'))).toBe(
          Reflect.get(leftMatrix, 'prototype')
        );
        expect(Object.getPrototypeOf(Reflect.get(right, 'prototype'))).toBe(
          Reflect.get(rightMatrix, 'prototype')
        );
        expect(Object.getOwnPropertyNames(Reflect.get(left, 'prototype'))).toEqual(
          Object.getOwnPropertyNames(Reflect.get(right, 'prototype'))
        );
      }
    }
  });

  it('a matrix from one factory is not an instance of another factory Matrix', () => {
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
    const sparse = construct(left, 'SparseMatrix', [
      [
        [1, 0],
        [0, 2],
      ],
    ]);
    const oracleDense = construct(mathLeft, 'DenseMatrix', [
      [
        [1, 2],
        [3, 4],
      ],
    ]);
    const oracleSparse = construct(mathLeft, 'SparseMatrix', [
      [
        [1, 0],
        [0, 2],
      ],
    ]);
    expect(instanceOf(dense, left, 'Matrix')).toBe(instanceOf(oracleDense, mathLeft, 'Matrix'));
    expect(instanceOf(dense, right, 'Matrix')).toBe(instanceOf(oracleDense, mathRight, 'Matrix'));
    expect(instanceOf(dense, right, 'DenseMatrix')).toBe(
      instanceOf(oracleDense, mathRight, 'DenseMatrix')
    );
    expect(instanceOf(sparse, right, 'Matrix')).toBe(instanceOf(oracleSparse, mathRight, 'Matrix'));
    expect(instanceOf(sparse, right, 'SparseMatrix')).toBe(
      instanceOf(oracleSparse, mathRight, 'SparseMatrix')
    );
    const built = call(left, 'matrix', [[[1]]]);
    const oracleBuilt = call(mathLeft, 'matrix', [[[1]]]);
    if (typeof built !== 'object' || built === null) throw new TypeError('matrix');
    if (typeof oracleBuilt !== 'object' || oracleBuilt === null) throw new TypeError('matrix');
    expect(instanceOf(built, right, 'Matrix')).toBe(instanceOf(oracleBuilt, mathRight, 'Matrix'));
    expect(instanceOf(dense, left, 'DenseMatrix')).toBe(true);
    expect(callMethod(dense, 'toArray', [])).toEqual(callMethod(oracleDense, 'toArray', []));
  });

  it('ConstantNode and Complex already match mathjs', () => {
    for (const [actual, expected] of pairs) {
      const node = construct(actual, 'ConstantNode', [2]);
      expect(Reflect.get(node, 'constructor')).toBe(Reflect.get(actual, 'ConstantNode'));
      const oracleNode = construct(expected, 'ConstantNode', [2]);
      expect(Reflect.get(oracleNode, 'constructor')).toBe(Reflect.get(expected, 'ConstantNode'));
      expect(Object.keys(construct(actual, 'Complex', [2, -3]))).toEqual(
        Object.keys(construct(expected, 'Complex', [2, -3]))
      );
    }
  });
});
