import * as compat from '@danielsimonjr/mathts-compat';
import { isMatrix as isBoxedMatrix } from '@danielsimonjr/mathts-core/internal';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const data = [
  [1, 0],
  [0, 2],
];

function checkOwner(value: unknown, constructor: object) {
  expect(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(value), 'constructor')).toEqual({
    value: constructor,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  expect(value).toBeInstanceOf(constructor);
}

it('gives constructors, factories, clones, and addition the matrix class of their API', () => {
  for (const api of [
    compat,
    compat.default,
    compat.create(compat.all),
    mathjs,
    mathjs.create(mathjs.all),
  ]) {
    for (const [name, factory] of [
      ['DenseMatrix', 'matrix'],
      ['SparseMatrix', 'sparse'],
    ] as const) {
      const constructor = Reflect.get(api, name);
      for (const matrix of [
        Reflect.construct(constructor, [data]),
        Reflect.apply(api[factory], api, [data]),
      ]) {
        checkOwner(matrix, constructor);
        checkOwner(matrix.clone(), constructor);
        checkOwner(Reflect.apply(api.add, api, [matrix, matrix]), constructor);
      }
    }
  }
});

it('copies into the calling scope and follows the relevant operand when adding matrices', () => {
  const check = (p: object, q: object) => {
    const make = (api: object, name: string) => Reflect.apply(Reflect.get(api, name), api, [data]);
    const pDense = make(p, 'matrix');
    const qDense = make(q, 'matrix');
    const pSparse = make(p, 'sparse');
    const qSparse = make(q, 'sparse');
    const qAdd = (a: unknown, b: unknown) => Reflect.apply(Reflect.get(q, 'add'), q, [a, b]);
    const copied = Reflect.apply(Reflect.get(q, 'matrix'), q, [pDense]);

    expect(copied).not.toBe(pDense);
    checkOwner(pDense, Reflect.get(p, 'DenseMatrix'));
    checkOwner(copied, Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(pDense, qDense), Reflect.get(p, 'DenseMatrix'));
    checkOwner(qAdd(qDense, pDense), Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(pSparse, qSparse), Reflect.get(p, 'SparseMatrix'));
    checkOwner(qAdd(pSparse, qDense), Reflect.get(q, 'DenseMatrix'));
    checkOwner(qAdd(qDense, pSparse), Reflect.get(q, 'DenseMatrix'));
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});

it('preserves subclass identity through construction', () => {
  const api = compat.create(compat.all);
  for (const name of ['DenseMatrix', 'SparseMatrix']) {
    class CustomMatrix extends Reflect.get(api, name) {}
    const matrix = Reflect.construct(CustomMatrix, [data]);
    expect(matrix.constructor).toBe(CustomMatrix);
    expect(matrix).toBeInstanceOf(CustomMatrix);
    expect(matrix).toBeInstanceOf(Reflect.get(api, name));
  }
});

function constructorOf(value: unknown): new (...args: unknown[]) => {
  toArray(): unknown;
  constructor: unknown;
} {
  if (typeof value !== 'function') throw new TypeError('constructor');
  return value as new (...args: unknown[]) => { toArray(): unknown; constructor: unknown };
}

it('keeps native matrices on the native classes and mathjs data on the named class', () => {
  class CustomDenseMatrix extends constructorOf(compat.DenseMatrix) {}
  class CustomSparseMatrix extends constructorOf(compat.SparseMatrix) {}
  expect(() => new compat.DenseMatrix(2, 2)).toThrow(/Invalid datatype/);
  const shaped = new NativeDenseMatrix(2, 2, Float64Array.of(1, 0, 0, 2));
  const sparse = NativeSparseMatrix.fromDense(shaped);
  const custom = new CustomDenseMatrix([
    [1, 0],
    [0, 2],
  ]);
  expect(shaped.constructor).toBe(NativeDenseMatrix);
  expect(sparse.constructor).toBe(NativeSparseMatrix);
  expect(custom.constructor).toBe(CustomDenseMatrix);
  expect(Object.getPrototypeOf(custom)).toBe(CustomDenseMatrix.prototype);
  expect(Object.getOwnPropertyDescriptor(CustomDenseMatrix.prototype, 'isMatrix')).toBeUndefined();
  const customSparse = new CustomSparseMatrix([
    [1, 0],
    [0, 2],
  ]);
  expect(customSparse.constructor).toBe(CustomSparseMatrix);
  expect(Object.getPrototypeOf(customSparse)).toBe(CustomSparseMatrix.prototype);
  expect(customSparse).toBeInstanceOf(compat.SparseMatrix);
  expect(isBoxedMatrix(customSparse)).toBe(true);
  expect(customSparse.toArray()).toEqual(data);
  for (const matrix of [shaped]) {
    expect(matrix).toBeInstanceOf(NativeDenseMatrix);
    expect(isBoxedMatrix(matrix)).toBe(false);
  }
  expect(sparse).toBeInstanceOf(NativeSparseMatrix);
  expect(sparse).toBeInstanceOf(compat.SparseMatrix);
  expect(isBoxedMatrix(sparse)).toBe(false);
  expect(shaped.toJSON().mathts).toBe('DenseMatrix');
  expect(sparse.toJSON().mathts).toBe('SparseMatrix');
  expect(isBoxedMatrix({ isMatrix: true })).toBe(false);
});

it('selects the instance or operand class for logical and matrix transformations', () => {
  const check = (p: object, q: object) => {
    const call = (api: object, name: string, ...args: unknown[]) =>
      Reflect.apply(Reflect.get(api, name), api, args);
    const dense = call(p, 'matrix', [1, 0, 2]);
    const square = call(p, 'matrix', data);
    const sparse = call(p, 'sparse', data);
    const boolean = [true, false, true];
    const owner = (api: object, kind = 'DenseMatrix') => Reflect.get(api, kind);
    checkOwner(call(q, 'and', boolean, dense), owner(q));
    checkOwner(call(q, 'and', dense, boolean), owner(p));
    const right = call(p, 'sparse', [
      [0, 0],
      [0, 0],
    ]);
    for (const name of ['larger', 'equal', 'compare']) {
      const comparison = call(q, name, sparse, right);
      const constructor = owner(name === 'compare' ? p : q, 'SparseMatrix');
      checkOwner(comparison, constructor);
      expect(Object.getPrototypeOf(comparison)).toBe(Reflect.get(constructor, 'prototype'));
    }
    checkOwner(sparse, owner(p, 'SparseMatrix'));
    checkOwner(call(q, 'diag', dense), owner(q));
    checkOwner(call(q, 'diag', square), owner(p));
    checkOwner(call(q, 'diag', sparse), owner(p, 'SparseMatrix'));
    checkOwner(call(q, 'diff', dense), owner(q));
    checkOwner(call(q, 'diff', sparse), owner(q));
    checkOwner(call(q, 'sort', dense), owner(q));
    const vector = call(p, 'matrix', [call(p, 'bignumber', 1), call(p, 'bignumber', 2)]);
    checkOwner(call(q, 'rotate', vector, call(p, 'bignumber', '1.2')), owner(q));
    const sparseVector = call(p, 'sparse', [4, 5]);
    checkOwner(
      call(q, 'rotate', sparseVector, call(q, 'unit', '-90deg')),
      owner(p, 'SparseMatrix')
    );
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});

it('maps rounding over named matrices from named and instance entry points', () => {
  for (const [candidate, reference] of [
    [compat, mathjs],
    [compat.default, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const kind of ['matrix', 'sparse'] as const) {
      const input = compat[kind]([
        [-2.75, 0],
        [0, 1.25],
      ]);
      expect(isBoxedMatrix(input)).toBe(true);
      const expectedInput = mathjs[kind]([
        [-2.75, 0],
        [0, 1.25],
      ]);
      for (const name of ['fix', 'round', 'ceil', 'floor'] as const) {
        const result = Reflect.apply(candidate[name], candidate, [input, 0]) as {
          storage(): string;
          valueOf(): unknown;
        };
        const expected = Reflect.apply(reference[name], reference, [expectedInput, 0]);
        expect(result.storage()).toBe(expected.storage());
        expect(result.valueOf()).toEqual(expected.valueOf());
      }
    }
  }
});

it('uses compat storage for matrix constructors reached through named factory dependencies', () => {
  const sum = compat.add(compat.sparse([[0, 1]]), 1) as { valueOf(): unknown };
  checkOwner(sum, compat.DenseMatrix);
  expect(sum.valueOf()).toEqual([[1, 2]]);
  const coefficients = compat.xgcd(65, 40);
  checkOwner(coefficients, compat.DenseMatrix);
  expect(coefficients.valueOf()).toEqual([5, -3, 5]);
});

it('uses the calling scope for empty subsets and caller-owned linear algebra results', () => {
  const check = (p: object, q: object) => {
    const call = (api: object, name: string, ...args: unknown[]) =>
      Reflect.apply(Reflect.get(api, name), api, args);
    const matrix = call(p, 'matrix', [
      [4, 1],
      [1, 3],
    ]);
    const sparse = call(p, 'sparse', [
      [4, 1],
      [1, 3],
    ]);
    const index = call(q, 'index', call(q, 'range', 0, 0));
    checkOwner(call(q, 'subset', matrix, index), Reflect.get(q, 'DenseMatrix'));
    checkOwner(call(q, 'inv', matrix), Reflect.get(q, 'DenseMatrix'));
    checkOwner(call(q, 'inv', sparse), Reflect.get(q, 'SparseMatrix'));
    const qr = call(q, 'qr', matrix) as { Q: unknown; R: unknown };
    checkOwner(qr.Q, Reflect.get(q, 'DenseMatrix'));
    checkOwner(qr.R, Reflect.get(p, 'DenseMatrix'));
    const schur = call(q, 'schur', matrix) as { U: unknown; T: unknown };
    checkOwner(schur.U, Reflect.get(q, 'DenseMatrix'));
    checkOwner(schur.T, Reflect.get(p, 'DenseMatrix'));
    checkOwner(call(q, 'transpose', matrix), Reflect.get(p, 'DenseMatrix'));
    checkOwner(call(q, 'expm', sparse), Reflect.get(p, 'SparseMatrix'));
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(compat.default, compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});

it('revives static matrix JSON through the class of the receiving instance', () => {
  const check = (p: object, q: object) => {
    for (const [name, factory] of [
      ['DenseMatrix', 'matrix'],
      ['SparseMatrix', 'sparse'],
    ] as const) {
      const source = Reflect.apply(Reflect.get(p, factory), p, [data]) as {
        toJSON(): unknown;
      };
      const constructor = Reflect.get(q, name);
      const fromJSON = Reflect.get(constructor, 'fromJSON');
      const revived = fromJSON(source.toJSON());
      expect(revived).not.toBe(source);
      expect(revived.toJSON()).toEqual(source.toJSON());
      checkOwner(revived, constructor);
      checkOwner(revived.clone(), constructor);
      const instanceRevived = JSON.parse(JSON.stringify(source), Reflect.get(q, 'reviver'));
      expect(instanceRevived.toJSON()).toEqual(source.toJSON());
      checkOwner(instanceRevived, constructor);
    }
  };
  check(compat.create(compat.all), compat.create(compat.all));
  check(mathjs.create(mathjs.all), mathjs.create(mathjs.all));
});

it('keeps native numeric JSON revival independent from the compatibility instances', () => {
  const dense = NativeDenseMatrix.fromArray(data);
  const sparse = NativeSparseMatrix.fromDense(dense);
  for (const [matrix, owner, named] of [
    [dense, NativeDenseMatrix, compat.DenseMatrix],
    [sparse, NativeSparseMatrix, compat.SparseMatrix],
  ] as const) {
    const json = matrix.toJSON();
    const revived = Reflect.apply(Reflect.get(named, 'fromJSON'), named, [json]) as {
      constructor: object;
      toJSON(): unknown;
    };
    expect(revived.constructor).toBe(owner);
    expect(revived.toJSON()).toEqual(json);
  }
});

it('reports the product prototype on scoped and factory DenseMatrix and SparseMatrix classes', () => {
  for (const api of [compat, mathjs]) {
    const full = Reflect.apply(api.create, api, [api.all]) as object;
    const selected = Reflect.apply(api.create, api, [
      {
        DenseMatrixDependencies: Reflect.get(api, 'DenseMatrixDependencies'),
        SparseMatrixDependencies: Reflect.get(api, 'SparseMatrixDependencies'),
      },
    ]);
    for (const name of ['DenseMatrix', 'SparseMatrix'] as const) {
      const direct = Reflect.apply(Reflect.get(api, 'create' + name + 'Class'), api, [full]);
      for (const Ctor of [Reflect.get(full, name), Reflect.get(selected, name), direct]) {
        const matrix = Reflect.construct(Ctor, [data]) as {
          clone(): object;
          create(values: number[][]): object;
          toJSON(): unknown;
        };
        class Derived extends Ctor {}
        const derived = Reflect.construct(Derived, [data]);
        expect(Object.getPrototypeOf(derived)).toBe(Derived.prototype);
        for (const value of [
          matrix,
          matrix.clone(),
          matrix.create(data),
          Ctor.fromJSON(matrix.toJSON()),
          Ctor.diagonal([2, 2], 1),
        ]) {
          expect(Object.getPrototypeOf(value)).toBe(Ctor.prototype);
          expect(value.constructor).toBe(Ctor);
        }
      }
    }
  }
});

function rowList(matrix: object): { toArray(): unknown }[] {
  const own = Reflect.get(matrix, 'rows');
  const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(matrix), 'rows');
  const method =
    typeof own === 'function'
      ? own
      : typeof descriptor?.value === 'function'
        ? descriptor.value
        : own;
  return Reflect.apply(method, matrix, []) as { toArray(): unknown }[];
}

it('uses the injected Matrix instance as the public factory prototype', () => {
  for (const kind of ['DenseMatrix', 'SparseMatrix']) {
    const inspect = (api: object) => {
      let calls = 0;
      class Matrix {
        injected = ++calls;
        owner() {
          return this.injected;
        }
      }
      const factory = Reflect.get(api, 'create' + kind + 'Class');
      const Class = factory({ ...api, Matrix });
      const prototype = Class.prototype;
      const x = new Class(data);
      const properties = Reflect.ownKeys(prototype).map((key) => {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, key)!;
        return [
          key,
          typeof descriptor.value,
          descriptor.writable,
          descriptor.configurable,
          descriptor.enumerable,
        ];
      });
      return {
        calls,
        parent: Object.getPrototypeOf(prototype) === Matrix.prototype,
        properties,
        inherited: x.owner(),
        direct: Object.getPrototypeOf(x) === prototype,
        clone: Object.getPrototypeOf(x.clone()) === prototype,
        revived: Object.getPrototypeOf(Class.fromJSON(x.toJSON())) === prototype,
        entries: [...x],
        at: x.get([1, 1]),
        rows:
          kind === 'DenseMatrix'
            ? rowList(x).map((row: { toArray(): unknown }) => row.toArray())
            : undefined,
      };
    };
    expect(inspect(compat)).toEqual(inspect(mathjs));
  }
});

it('recognizes only matrices owned by the named export or its native storage overload', () => {
  for (const [api, instance] of [
    [compat, compat.create(compat.all)],
    [mathjs, mathjs.create(mathjs.all)],
  ] as const) {
    for (const name of ['DenseMatrix', 'SparseMatrix']) {
      const Named = Reflect.get(api, name);
      const Factory = Reflect.get(api, 'create' + name + 'Class')(api);
      const Foreign = Reflect.get(instance, name);
      const local = new Named(data);
      expect(local.clone()).toBeInstanceOf(Named);
      expect(Object.create(local)).toBeInstanceOf(Named);
      expect(new Factory(data)).not.toBeInstanceOf(Named);
      expect(new Foreign(data)).not.toBeInstanceOf(Named);
      expect({ constructor: Named }).not.toBeInstanceOf(Named);
    }
  }
});

it('recognizes Matrix subclasses through their own prototype chain', () => {
  for (const api of [compat, mathjs]) {
    const Matrix = Reflect.get(api, 'Matrix');
    class Derived extends Matrix {}
    class Descendant extends Derived {}
    for (const value of [new Matrix(), api.matrix([[1]]), api.sparse([[1]])]) {
      expect(value).toBeInstanceOf(Matrix);
      expect(value).not.toBeInstanceOf(Derived);
    }
    for (const value of [new Derived(), new Descendant()]) {
      expect(value).toBeInstanceOf(Matrix);
      expect(value).toBeInstanceOf(Derived);
    }
  }
  const Matrix = compat.Matrix;
  class Derived extends Matrix {}
  const native = new NativeDenseMatrix(1, 1);
  for (const value of [native, NativeSparseMatrix.fromDense(native)]) {
    expect(value).toBeInstanceOf(Matrix);
    expect(value).not.toBeInstanceOf(Derived);
  }
  expect(compat.create(compat.all).matrix([[1]])).not.toBeInstanceOf(Matrix);
  expect(Object.hasOwn(Matrix, Symbol.hasInstance)).toBe(true);
});
