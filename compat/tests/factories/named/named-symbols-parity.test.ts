import { members } from '../../parity/runtime.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';

describe('named MathJS symbols', () => {
  it.each(['Complex', 'Range', 'ResultSet', 'Unit'] as const)(
    'exposes the MathJS constructor length descriptor for %s',
    (name) => {
      const actual = compat.create(compat.all);
      const reference = oracle.create(oracle.all);
      expect(Object.getOwnPropertyDescriptor(compat[name], 'length')).toEqual(
        Object.getOwnPropertyDescriptor(Reflect.get(oracle, name), 'length')
      );
      expect(Object.getOwnPropertyDescriptor(actual[name], 'length')).toEqual(
        Object.getOwnPropertyDescriptor(Reflect.get(reference, name), 'length')
      );
    }
  );

  it.each(['atan2', 'diag', 'erf', 'identity', 'numeric', 'reshape'] as const)(
    'exposes the MathJS name and descriptor on %s',
    (name) => {
      expect(compat[name].name).toBe(oracle[name].name);
      expect(Object.getOwnPropertyDescriptor(compat[name], 'name')).toEqual(
        Object.getOwnPropertyDescriptor(oracle[name], 'name')
      );
    }
  );

  it('exposes the expected type predicates and constructors for units and syntax trees', () => {
    const math = compat.create(compat.all);
    const unit = new compat.Unit(2, 'm');
    const symbol = new compat.SymbolNode('x');
    expect(compat.isUnit(unit)).toBe(oracle.isUnit(new oracle.Unit(2, 'm')));
    expect(compat.isUnit(math.unit('2 m'))).toBe(true);
    expect(compat.isSymbolNode(symbol)).toBe(oracle.isSymbolNode(new oracle.SymbolNode('x')));
    expect(compat.isOperatorNode(math.parse('1+2'))).toBe(true);
    expect(compat.isCollection(math.matrix([1, 2]))).toBe(true);
  });

  it('exports the MathJS documentation catalog and fraction help', () => {
    const upstreamDocs = Reflect.get(oracle, 'docs') as typeof compat.docs;
    expect(Object.keys(oracle).filter((name) => !Object.hasOwn(compat, name))).toEqual([]);
    expect(Object.keys(compat.docs).sort()).toEqual(Object.keys(upstreamDocs).sort());
    const math = compat.create(compat.all);
    for (const name of ['num', 'den'] as const) {
      const doc = compat.docs[name] as { name: string };
      const upstream = upstreamDocs[name] as { name: string };
      expect(doc.name).toBe(upstream.name);
      expect(compat.help(name).toJSON().name).toBe(name);
      const call = `${name}(fraction(-2, 3))`;
      expect(math.evaluate(call)).toBe(oracle.evaluate(call));
    }
    expect(Object.hasOwn(compat.create(compat.all), 'docs')).toBe(
      Object.hasOwn(oracle.create(oracle.all), 'docs')
    );
  });

  it('projects dependencies and preserves optional dependencies and factory metadata', () => {
    const math = compat.create(compat.all);
    const metadata = { isClass: true };
    // The oracle declarations omit runtime metadata and restrict dependency names.
    const oracleFactory = oracle.factory as typeof compat.factory;
    const reference = oracleFactory(
      'example',
      ['required', '?optional'],
      (values) => values,
      metadata
    );
    const referenceWithoutMetadata = oracleFactory('plain', [], () => 42);

    for (const factory of [compat.factory, compat.default.factory, math.factory]) {
      const actual = factory('example', ['required', '?optional'], (values) => values, metadata);
      const actualWithoutMetadata = factory('plain', [], () => 42);
      expect(actual.meta).toEqual(reference.meta);
      expect(actualWithoutMetadata.meta).toBe(referenceWithoutMetadata.meta);
      expect(actual.fn).toBe(reference.fn);
      expect(actual.dependencies).toEqual(reference.dependencies);
      for (const scope of [
        { required: 1, optional: 2, ignored: 3 },
        { required: 1, ignored: 3 },
      ]) {
        expect(actual(scope)).toStrictEqual(reference(scope));
      }
    }
  });

  it('can construct a dependency factory from a named import', () => {
    const fixture = compat.factory('answer', [], () => 42);
    const math = members(compat.create({ fixture }), 'answer');
    expect(math.answer).toBe(42);
  });
});
