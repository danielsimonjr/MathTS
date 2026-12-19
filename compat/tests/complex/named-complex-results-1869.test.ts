import { requireMembers } from '../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { Complex as NativeComplex } from '@danielsimonjr/mathts-core';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import * as native from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import * as compat from '../../src/index.js';

const prototype = Object.getPrototypeOf(compat.complex(0));
const promotions = [
  ['asin', 2, internalFactories.factory_asin],
  ['acos', 2, internalFactories.factory_acos],
  ['asec', 0.5, internalFactories.factory_asec],
  ['acsc', 0.5, internalFactories.factory_acsc],
  ['acosh', 0.5, internalFactories.factory_acosh],
  ['atanh', 2, internalFactories.factory_atanh],
  ['asech', 2, native.asech],
  ['acoth', 0.5, native.acoth],
] as const;

it.each(promotions)(
  'returns a compatibility Complex from the named %s promotion',
  (name, x, base) => {
    const fn = compat[name];
    const actual = fn(x) as NativeComplex;
    const expected = mathjs[name](x) as mathjs.Complex;
    expect(Object.getPrototypeOf(actual)).toBe(prototype);
    expect([actual.re, actual.im]).toEqual([expected.re, expected.im]);
    expect(fn.name).toBe(base.name);
    expect(fn.length).toBe(mathjs[name].length);
    expect(Object.keys(fn.signatures)).toEqual(Object.keys(base.signatures));
  }
);

it('preserves the gamma components on native and compatibility Complex arguments', () => {
  for (const input of [compat.complex(1, 2), new NativeComplex(1, 2)]) {
    const actual = compat.gamma(input) as NativeComplex;
    const expected = mathjs.gamma(mathjs.complex(1, 2));
    expect(Object.getPrototypeOf(actual)).toBe(prototype);
    // #2669: compat runs the mathjs Lanczos, so the components equal mathjs exactly.
    expect([actual.re, actual.im]).toEqual([expected.re, expected.im]);
  }
  expect(compat.gamma(5)).toBe(24);
});

it('returns compatibility-owned roots for scalar and Complex inputs through named and instance calls', () => {
  const math = compat.create(compat.all);
  for (const input of [1, compat.complex(1, 2)]) {
    const oracleInput = typeof input === 'number' ? input : mathjs.complex(input.re, input.im);
    const expected = mathjs.nthRoots(oracleInput, 2) as mathjs.Complex[];
    for (const roots of [compat.nthRoots(input, 2), math.nthRoots(input, 2)] as NativeComplex[][]) {
      expect(roots.map((z) => Object.getPrototypeOf(z))).toEqual(expected.map(() => prototype));
      expect(roots.map((z) => [z.re, z.im])).toEqual(expected.map((z) => [z.re, z.im]));
    }
  }
  expect(compat.nthRoots.name).toBe(mathjs.nthRoots.name);
  expect(compat.nthRoots.length).toBe(mathjs.nthRoots.length);
  expect(Object.keys(compat.nthRoots.signatures)).toEqual(
    Object.keys(requireMembers<typeof compat.nthRoots>(mathjs.nthRoots, 'signatures').signatures)
  );
});

it('serializes named results with their owning class alongside native results', () => {
  const saved = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const named = [
      compat.acos(2),
      compat.gamma(compat.complex(1, 2)),
      ...(compat.nthRoots(1, 2) as NativeComplex[]),
    ];
    for (const z of named as NativeComplex[]) {
      expect(JSON.parse(JSON.stringify(z))).toEqual({ mathjs: 'Complex', re: z.re, im: z.im });
    }
    expect((internalFactories.factory_acos(2) as NativeComplex).toJSON()).toHaveProperty(
      'mathts',
      'Complex'
    );
  } finally {
    setJsonTypeKey(saved);
  }
});

it.each([
  ['erf', 'bignumber', '0.5'],
  ['erf', 'fraction', '1/3'],
  ['gamma', 'bignumber', '0.5'],
  ['gamma', 'fraction', '1/3'],
] as const)('matches the named and instance %s oracle error for %s(%s)', (name, kind, input) => {
  const instance = compat.create(compat.all);
  const outcome = (op: () => unknown): [string, string] => {
    try {
      op();
    } catch (error) {
      if (error instanceof Error) return [error.name, error.message];
      throw error;
    }
    throw new Error('Expected an exact-number input rejection');
  };
  const oracleCall = mathjs[name] as (value: unknown) => unknown;
  const oracleInput = kind === 'bignumber' ? mathjs.bignumber(input) : mathjs.fraction(1, 3);
  const expected = outcome(() => oracleCall(oracleInput));
  expect(outcome(() => compat[name](compat[kind](input) as never))).toEqual(expected);
  const call = instance[name] as (...args: unknown[]) => unknown;
  expect(outcome(() => call(instance[kind](input)))).toEqual(expected);
});

it('matches natural ordering of NaN on named and instance calls', () => {
  const instance = compat.create(compat.all);
  const compare = instance.compareNatural as (left: number, right: number) => number;
  for (const [left, right] of [
    [NaN, 0],
    [0, NaN],
    [NaN, NaN],
  ]) {
    const expected = mathjs.compareNatural(left, right);
    expect(compat.compareNatural(left, right)).toBe(expected);
    expect(compare(left, right)).toBe(expected);
  }
});
