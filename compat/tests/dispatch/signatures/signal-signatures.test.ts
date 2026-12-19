import { members } from '../../parity/runtime.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

type Signal = ((...args: unknown[]) => unknown) & {
  signatures: Record<string, (...args: unknown[]) => unknown>;
};
type TestInstance = {
  freqz: Signal;
  zpk2tf: Signal;
  matrix(data: unknown[]): unknown;
  bignumber(value: number): unknown;
  fraction(numerator: number, denominator: number): unknown;
};

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value !== 'object' || value === null) return value;
  if (
    'storage' in value &&
    typeof value.storage === 'function' &&
    'toArray' in value &&
    typeof value.toArray === 'function'
  ) {
    return { storage: value.storage(), data: normalize(value.toArray()) };
  }
  if ('re' in value && 'im' in value) return { re: value.re, im: value.im };
  return Object.entries(value).map(([key, item]) => [key, normalize(item)]);
}

function compareSignatures(shim: TestInstance, upstream: TestInstance): void {
  for (const name of ['freqz', 'zpk2tf'] as const) {
    expect(shim[name].name).toBe(name);
    expect(shim[name].length).toBe(upstream[name].length);
    expect(Object.keys(shim[name].signatures)).toEqual(Object.keys(upstream[name].signatures));
    for (const [key, signature] of Object.entries(upstream[name].signatures)) {
      const args = (math: TestInstance) =>
        key.split(',').map((type, index) => {
          if (type === 'number') return 8;
          const values = [
            [1, 2],
            [1, -0.5],
            [0, Math.PI / 2],
          ][index];
          return type === 'Matrix' ? math.matrix(values) : values;
        });
      const result = shim[name].signatures[key](...args(shim));
      const reference = signature(...args(upstream));
      expect(normalize(result), key).toEqual(normalize(reference));
      if (name === 'freqz') {
        const samples = (result as { h: { valueOf(): object[] } }).h.valueOf();
        const sample = (reference as { h: { valueOf(): object[] } }).h.valueOf()[0];
        expect(
          samples.every((value) => value.constructor === compat.Complex),
          key
        ).toBe(true);
        expect(Object.keys(samples[0]), key).toEqual(Object.keys(sample));
      }
    }
  }
}

it('matches the MathJS freqz and zpk2tf signatures and results on named exports', () => {
  compareSignatures(
    compat as TestInstance,
    members(mathjs, 'freqz', 'zpk2tf', 'matrix') as TestInstance
  );
});

it('matches the MathJS freqz and zpk2tf signatures and results on configured instances', () => {
  const config = { number: 'BigNumber', precision: 18 } as const;
  compareSignatures(
    compat.create(compat.all, config) as TestInstance,
    members(mathjs.create(mathjs.all, config), 'freqz', 'zpk2tf', 'matrix') as TestInstance
  );
});

it('matches freqz result containers for mixed matrix and array arguments', () => {
  const shim = compat as TestInstance;
  const upstream = members(mathjs, 'freqz', 'zpk2tf', 'matrix') as TestInstance;
  for (const kinds of [
    [false, true],
    [true, false],
    [false, false, true],
    [true, false, true],
    [true, true, false],
  ]) {
    const args = (math: TestInstance) =>
      kinds.map((matrix, index) => {
        const data = [
          [1, 2],
          [1, -0.5],
          [0, Math.PI / 2],
        ][index];
        return matrix ? math.matrix(data) : data;
      });
    expect(normalize(shim.freqz(...args(shim)))).toEqual(
      normalize(upstream.freqz(...args(upstream)))
    );
  }
});

it('matches zpk2tf exact root handling and gain errors', () => {
  const shim = compat as TestInstance;
  const upstream = members(mathjs, 'freqz', 'zpk2tf', 'matrix') as TestInstance;
  for (const roots of [
    (math: TestInstance) => [math.bignumber(2), math.fraction(1, 3)],
    (math: TestInstance) => [2n, math.fraction(1, 3)],
  ]) {
    const result = (math: TestInstance) =>
      math.zpk2tf.signatures['Matrix,Matrix,number'](math.matrix(roots(math)), math.matrix([1]), 2);
    expect(normalize(result(shim))).toEqual(normalize(result(upstream)));
  }
  for (const gain of [null, undefined, 9007199254740993n]) {
    const run = (math: TestInstance) => () => math.zpk2tf([1], [1], gain);
    let expected: unknown;
    try {
      run(upstream)();
    } catch (error) {
      expected = error;
    }
    expect(expected).toBeInstanceOf(TypeError);
    expect(run(shim)).toThrow((expected as Error).message);
  }
});
