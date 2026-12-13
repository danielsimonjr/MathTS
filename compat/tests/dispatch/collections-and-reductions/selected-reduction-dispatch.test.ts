import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each(['sum', 'prod'] as const)('matches selected %s reduction dispatch', (name) => {
  const bundle = `${name}Dependencies` as const;
  const actual = compat.create({ [bundle]: compat[bundle] })[name];
  const expected = oracle.create({ [bundle]: oracle[bundle] })[name];

  expect(Object.keys(Reflect.get(actual, 'signatures'))).toEqual(
    Object.keys(Reflect.get(expected, 'signatures'))
  );
  for (const args of [[true], [false], ['2'], [true, true], [[2, 3, 4]]]) {
    expect(Reflect.apply(actual, undefined, args)).toEqual(
      Reflect.apply(expected, undefined, args)
    );
  }

  const dimensionArgs = [
    [
      [2, 3],
      [4, 5],
    ],
    0,
  ];
  if (name === 'prod') {
    for (const fn of [actual, expected]) {
      expect(() => Reflect.apply(fn, undefined, dimensionArgs)).toThrow(
        'prod(A, dim) is not yet supported'
      );
    }
  } else {
    expect(Reflect.apply(actual, undefined, dimensionArgs)).toEqual(
      Reflect.apply(expected, undefined, dimensionArgs)
    );
  }
});
