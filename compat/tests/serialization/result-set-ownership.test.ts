import * as mathjs from 'mathjs';
import { ResultSet as NativeResultSet } from '@danielsimonjr/mathts-expression';
import { expect, it } from 'vitest';
import * as compat from '../../src/index.js';

const oracle = mathjs.create(mathjs.all);
const oracleClass = oracle.evaluate('1;2').constructor;
const full = compat.create(compat.all);
const sibling = compat.create(compat.all);

it('owns a separate ResultSet prototype for each compatibility instance', () => {
  const constructors = [
    compat.ResultSet,
    compat.default.ResultSet,
    full.ResultSet,
    sibling.ResultSet,
  ];
  expect(new Set(constructors.map((ctor) => ctor.prototype)).size).toBe(constructors.length);
  for (const C of constructors) {
    expect(C.prototype.constructor).toBe(C);
    expect(Object.keys(C)).toEqual(Object.keys(oracleClass));
    expect(Object.keys(C.prototype)).toEqual(Object.keys(oracleClass.prototype));
    expect(Object.getPrototypeOf(C.prototype)).toBe(Object.prototype);
    expect(() => Reflect.apply(C, undefined, [])).toThrow(
      'Constructor must be called with the new operator'
    );
    const target = Object.create(C.prototype);
    const entries = [1, 2];
    Reflect.apply(C, target, [entries]);
    expect(target.entries).toBe(entries);
    class Derived extends C {}
    const derived = new Derived(entries);
    expect(derived.constructor).toBe(Derived);
    expect(derived.valueOf()).toBe(entries);
    expect(derived.toJSON().entries).toBe(entries);
    expect(Derived.fromJSON(derived.toJSON()).constructor).toBe(C);
    for (const other of constructors) expect(derived instanceof other).toBe(C === other);
  }
});

it.each([
  ['named', compat],
  ['default', compat.default],
  ['full', full],
  ['sibling', sibling],
] as const)(
  'uses the %s ResultSet for evaluation, compilation, parsing and JSON revival',
  (_name, api) => {
    const expr = '1;2';
    const expected = oracle.evaluate(expr);
    for (const value of [
      api.evaluate(expr),
      api.compile(expr).evaluate(),
      api.parse(expr).evaluate(),
      JSON.parse(JSON.stringify(expected), api.reviver),
    ]) {
      expect(value.constructor).toBe(api.ResultSet);
      expect(Object.getPrototypeOf(value)).toBe(api.ResultSet.prototype);
      expect(value.valueOf()).toEqual(expected.valueOf());
      expect(value.toString()).toBe(expected.toString());
      expect(value.toJSON()).toEqual(expected.toJSON());
    }
  }
);

it('uses the constructor supplied to a selected BlockNode factory', () => {
  class Injected extends full.ResultSet {}
  const BlockNode = compat.createBlockNode({ Node: full.Node, ResultSet: Injected });
  const block = new BlockNode([{ node: full.parse('2'), visible: true }]);
  expect(block.evaluate()).toBeInstanceOf(Injected);
  expect(new NativeResultSet([2]).toJSON()).toEqual({ mathts: 'ResultSet', entries: [2] });
});
