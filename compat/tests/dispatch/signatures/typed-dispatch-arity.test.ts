import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Typed = (
  name: string,
  signatures: Record<string, (value: number) => number>
) => (value: number) => number;

const lengthOf = (value: unknown) => Object.getOwnPropertyDescriptor(value, 'length');

it('matches the arity of factory products and dispatchers built by compat registries', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  const registries: Array<[unknown, unknown]> = [
    [compat.typed, mathjs.typed],
    [actual.typed, expected.typed],
    [compat.createTyped(actual as never), Reflect.get(mathjs, 'createTyped')(expected)],
  ];
  for (const [candidate, oracle] of registries) {
    const signatures = { number: (value: number) => value * 2 };
    const actualDispatch = (candidate as Typed)('double', signatures);
    const expectedDispatch = (oracle as Typed)('double', signatures);
    expect(lengthOf(actualDispatch)).toEqual(lengthOf(expectedDispatch));
    expect(actualDispatch(3)).toBe(expectedDispatch(3));
  }

  const selected = compat.create(compat.absDependencies);
  const oracleSelected = mathjs.create(Reflect.get(mathjs, 'absDependencies'));
  expect(lengthOf(selected.abs)).toEqual(lengthOf(oracleSelected.abs));
  for (const name of ['createAbs', 'createParserClass'] as const) {
    const actualProduct = Reflect.apply(compat[name], undefined, [actual]);
    const expectedProduct = Reflect.apply(Reflect.get(mathjs, name), undefined, [expected]);
    expect(lengthOf(actualProduct), name).toEqual(lengthOf(expectedProduct));
  }
});

it('leaves the arity set by a caller-supplied typed registry intact', () => {
  const dispatch = (value: number) => value;
  const factory = Reflect.get(compat, 'createCos');
  const scope = compat.create(compat.all);
  const typed = Object.assign(() => dispatch, scope.typed);
  const dependencies = Object.assign(Object.create(scope), { typed });
  expect(factory(dependencies)).toBe(dispatch);
  expect(dispatch.length).toBe(1);
});

it('keeps dispatcher arity and registry isolation through successive typed.create calls', () => {
  const actual = compat.typed.create();
  const expected = Reflect.get(mathjs.typed, 'create')();
  const signatures = { number: (value: number) => value * 2 };
  const dispatch = (typed: unknown) => (typed as Typed)('double', signatures);
  for (const [candidate, reference] of [
    [actual, expected],
    [actual.create(), expected.create()],
  ]) {
    expect(candidate).not.toBe(compat.typed);
    expect(lengthOf(dispatch(candidate))).toEqual(lengthOf(dispatch(reference)));
    expect(dispatch(candidate)(3)).toBe(dispatch(reference)(3));
  }
  const type = { name: 'TestCustomNumber', test: (value: unknown) => value === 3 };
  for (const [parent, child] of [
    [compat.typed, actual],
    [mathjs.typed, expected],
  ]) {
    Reflect.get(child, 'addType')(type);
    const signature = { TestCustomNumber: (value: number) => value };
    expect((child as unknown as Typed)('custom', signature)(3)).toBe(3);
    expect(() => (parent as unknown as Typed)('custom', signature)).toThrow('TestCustomNumber');
  }
});
