import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches built-in predicate names on bare and selected instance siblings', () => {
  const bare = compat.create();
  const expectedBare = mathjs.create({});
  const selected = compat.create({ addDependencies: compat.addDependencies });
  const expectedSelected = mathjs.create({ addDependencies: mathjs.addDependencies });
  for (const [actual, expected] of [
    [bare, expectedBare],
    [bare.create(), expectedBare.create({})],
    [selected, expectedSelected],
    [selected.create(), expectedSelected.create({})],
  ] as const) {
    for (const [name, fn] of Object.entries(expected)) {
      if (!name.startsWith('is') || typeof fn !== 'function') continue;
      expect(Reflect.get(actual, name).name, name).toBe(fn.name);
    }
  }
  expect(bare.isComplex).toBe(bare.create().isComplex);
  expect(selected.create().add(2, 3)).toBe(5);
});

it('retains lazy import errors for colliding predicate factories', () => {
  const custom = () => true;
  const actual = compat.create([compat.factory('isComplex', [], () => custom)]);
  const expected = mathjs.create({ isComplex: mathjs.factory('isComplex', [], () => custom) });
  expect(() => expected.isComplex).toThrow('Cannot import "isComplex": already exists');
  expect(() => actual.isComplex).toThrow('Cannot import "isComplex": already exists');
  expect(() => actual.create().isComplex).toThrow('Cannot import "isComplex": already exists');
});
