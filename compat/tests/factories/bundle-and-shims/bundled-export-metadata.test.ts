import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS name and arity descriptors on the built named function exports', () => {
  const functions = Object.entries(mathjs).filter(
    ([name, value]) => /^[a-z]/.test(name) && typeof value === 'function'
  );
  expect(functions).toHaveLength(662);
  for (const [name, reference] of functions) {
    const actual = Reflect.get(compat, name);
    for (const property of ['name', 'length']) {
      expect(Object.getOwnPropertyDescriptor(actual, property), name).toEqual(
        Object.getOwnPropertyDescriptor(reference, property)
      );
    }
  }
});

it('allows assigning a typed signature table without changing the function dispatch', () => {
  for (const [api, configured, other] of [
    [compat, compat.create(compat.all), compat.create(compat.all)],
    [mathjs, mathjs.create(mathjs.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const fn of [api.add, configured.add]) {
      const previous = Reflect.get(fn, 'signatures');
      const replacement = {};
      try {
        expect(Reflect.set(fn, 'signatures', replacement)).toBe(true);
        expect(Reflect.get(fn, 'signatures')).toBe(replacement);
        expect(Reflect.get(other.add, 'signatures')).not.toBe(replacement);
        expect(fn(2, 3)).toBe(5);
      } finally {
        Reflect.set(fn, 'signatures', previous);
      }
    }
  }
});

it('matches the public typed signature keys and their order on every entry point', () => {
  const configured = compat.create(compat.all);
  const upstream = mathjs.create(mathjs.all);
  const surfaces = [
    ['named exports', compat, mathjs],
    ['default instance', compat.default, upstream],
    ['configured instance', configured, upstream],
  ] as const;
  for (const [surface, actual, reference] of surfaces) {
    let compared = 0;
    for (const [name, member] of Object.entries(reference)) {
      if (typeof member !== 'function' || !('signatures' in member)) continue;
      const signatureKeys = Object.keys(Reflect.get(member, 'signatures'));
      const candidate = Reflect.get(actual, name);
      expect(Object.keys(candidate?.signatures ?? {}), `${surface}.${name}`).toEqual(signatureKeys);
      compared++;
    }
    expect(compared, surface).toBe(240);
  }
});

it('clones matrices through the direct typed signature on full instances', () => {
  const left = compat.create(compat.all);
  const right = mathjs.create(mathjs.all);
  type Signatures = Record<string, (data: unknown) => { toJSON(): unknown }>;
  const actual = Reflect.get(left.clone, 'signatures') as Signatures;
  const expected = Reflect.get(right.clone, 'signatures') as Signatures;
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  const source = left.sparse([[0, 2]]);
  const result = actual.any(source);
  expect(result).not.toBe(source);
  expect(result.toJSON()).toEqual(expected.any(right.sparse([[0, 2]])).toJSON());
  expect(result).toBeInstanceOf(left.SparseMatrix);
});

it('matches MathJS constructor names and lengths on named exports and instances', () => {
  const constructors = Object.entries(mathjs).filter(
    ([name, value]) => /^[A-Z]/.test(name) && typeof value === 'function'
  );
  expect(constructors).toHaveLength(35);
  const compatInstance = compat.create(compat.all);
  const mathjsInstance = mathjs.create(mathjs.all);
  for (const [name, reference] of constructors) {
    const expectedInstance = Reflect.get(mathjsInstance, name);
    const candidate = Reflect.get(compat, name);
    const candidateInstance = Reflect.get(compatInstance, name);
    expect([candidate.name, candidate.length], name).toEqual([reference.name, reference.length]);
    expect([candidateInstance.name, candidateInstance.length], name).toEqual([
      expectedInstance.name,
      expectedInstance.length,
    ]);
  }
});

it('names the compatibility instance wrappers that forward anonymous functions', () => {
  const compatInstance = compat.create(compat.all);
  const mathjsInstance = mathjs.create(mathjs.all);
  for (const name of [
    'atan2',
    'clone',
    'diag',
    'identity',
    'matrixFromFunction',
    'numeric',
    'reshape',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(compatInstance[name], 'name'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjsInstance[name], 'name')
    );
  }
});

it('matches all name and arity descriptors on a complete MathJS instance', () => {
  const compatInstance = compat.create(compat.all);
  const mathjsInstance = mathjs.create(mathjs.all);
  const functions = Object.entries(mathjsInstance).filter(
    ([, value]) => typeof value === 'function'
  );
  expect(functions).toHaveLength(331);
  for (const [name, reference] of functions) {
    const candidate = Reflect.get(compatInstance, name);
    for (const property of ['name', 'length']) {
      expect(Object.getOwnPropertyDescriptor(candidate, property), name).toEqual(
        Object.getOwnPropertyDescriptor(reference, property)
      );
    }
  }
});

it('matches named expression, unit, and BigNumber function arity', () => {
  for (const name of [
    'compile',
    'evaluate',
    'parse',
    'parser',
    'unit',
    'createUnit',
    'bignumber',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'length')
    );
  }
});

it('exposes the text comparison signatures from the instance kernel', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of ['compareText', 'equalText'] as const) {
    expect(Object.keys(Reflect.get(actual[name], 'signatures'))).toEqual(
      Object.keys(Reflect.get(expected[name], 'signatures'))
    );
  }
  const compare = Reflect.get(actual.compareText, 'signatures');
  const oracleCompare = Reflect.get(expected.compareText, 'signatures');
  expect(compare['any,DenseMatrix']('b', actual.matrix(['a', 'b'])).toJSON()).toEqual(
    oracleCompare['any,DenseMatrix']('b', expected.matrix(['a', 'b'])).toJSON()
  );
  const equal = Reflect.get(actual.equalText, 'signatures');
  const oracleEqual = Reflect.get(expected.equalText, 'signatures');
  expect(equal['any,any']('b', ['a', 'b'])).toEqual(oracleEqual['any,any']('b', ['a', 'b']));
});

it('matches the arity of named formatters', () => {
  for (const name of ['bin', 'oct', 'hex', 'format', 'string', 'print'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'length')
    );
  }
});

it('matches the arity of named argument, fraction, help, size, and zeta adapters', () => {
  for (const name of ['arg', 'fraction', 'help', 'size', 'zeta'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjs[name], 'length')
    );
  }
});

it('matches named combinatorics function arity and results', () => {
  for (const name of ['bellNumbers', 'catalan', 'stirlingS2'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjs[name], 'length')
    );
  }
  expect(compat.bellNumbers(5)).toBe(mathjs.bellNumbers(5));
  expect(compat.catalan(6)).toBe(mathjs.catalan(6));
  expect(compat.stirlingS2(5, 2)).toBe(mathjs.stirlingS2(5, 2));
});

it('matches named collection arity and forwards collection callbacks', () => {
  for (const name of [
    'diff',
    'filter',
    'forEach',
    'map',
    'mapSlices',
    'sort',
    'squeeze',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'length')
    );
  }
  const twice = (value: number) => value * 2;
  expect(compat.map([[1, 2]], twice)).toEqual(mathjs.map([[1, 2]], twice));
  const visited: unknown[] = [];
  const expected: unknown[] = [];
  compat.forEach([1, 2], (value: unknown, index: unknown) => visited.push([value, index]));
  mathjs.forEach([1, 2], (value: unknown, index: unknown) => expected.push([value, index]));
  expect(visited).toEqual(expected);
});

it('matches named matrix and factorial adapter arity', () => {
  for (const name of [
    'column',
    'factorial',
    'matrixFromColumns',
    'matrixFromFunction',
    'matrixFromRows',
    'multinomial',
    'row',
    'subset',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'length')
    );
  }
});

it('shares the instance random seed across direct signatures and guarded calls', () => {
  const config = { randomSeed: 'instance-random-signature' };
  const actual = compat.create(compat.all, config);
  const expected = mathjs.create(mathjs.all, config);
  const signatures = Reflect.get(actual.random, 'signatures');
  const oracle = Reflect.get(expected.random, 'signatures');
  for (const key of ['signatures', '_typedFunctionData']) {
    const { value, ...flags } = Object.getOwnPropertyDescriptor(expected.random, key)!;
    expect(value).toBe(Reflect.get(expected.random, key));
    expect(Object.getOwnPropertyDescriptor(actual.random, key)).toEqual({
      ...flags,
      value: Reflect.get(actual.random, key),
    });
  }
  expect(Object.keys(signatures)).toEqual(Object.keys(oracle));
  expect(signatures.number(4)).toBe(oracle.number(4));
  expect(actual.random()).toBe(expected.random());
  expect(signatures['Array,number,number']([2], 1, 3)).toEqual(
    oracle['Array,number,number']([2], 1, 3)
  );
  expect(() => Reflect.apply(actual.random, undefined, [actual.bignumber(1)])).toThrow(
    /actual: BigNumber/
  );
  expect(() => Reflect.apply(actual.random, undefined, [1, 2, 3])).toThrow(/Too many arguments/);
});

it('matches named set arity before and after dispatch', () => {
  const names = [
    'setCartesian',
    'setDifference',
    'setDistinct',
    'setIntersect',
    'setIsSubset',
    'setMultiplicity',
    'setPowerset',
    'setSize',
    'setSymDifference',
    'setUnion',
  ] as const;
  for (const name of names) {
    expect(compat[name].length, name).toBe(mathjs[name].length);
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjs[name], 'length')
    );
  }
  expect(compat.setUnion([1, 2], [2, 3])).toEqual(mathjs.setUnion([1, 2], [2, 3]));
  expect(compat.setUnion.length).toBe(mathjs.setUnion.length);
});

it('matches the arity and fraction behavior of named numeric predicates', () => {
  for (const name of ['isPositive', 'isNegative', 'isInteger', 'isPrime', 'isZero'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjs[name], 'length')
    );
  }
  expect(compat.isNegative(compat.fraction(-1, 2))).toBe(mathjs.isNegative(mathjs.fraction(-1, 2)));
  expect(compat.isZero([0, 1, 2])).toEqual(mathjs.isZero([0, 1, 2]));
});

it('matches named matrix and geometry function arity', () => {
  for (const name of ['distance', 'intersect', 'matrix', 'sparse'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(mathjs[name], 'length')
    );
  }
  expect(
    compat
      .matrix([
        [1, 2],
        [3, 4],
      ])
      .toArray()
  ).toEqual(
    mathjs
      .matrix([
        [1, 2],
        [3, 4],
      ])
      .toArray()
  );
  expect(compat.distance([0, 0], [3, 4])).toBe(mathjs.distance([0, 0], [3, 4]));
});

it('preserves unit parsing and registration through the instance typed signatures', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  const signatures = (fn: object) => Reflect.get(fn, 'signatures');
  const unit = signatures(actual.unit);
  const oracleUnit = signatures(expected.unit);
  const register = signatures(actual.createUnit);
  const oracleRegister = signatures(expected.createUnit);
  expect(Object.keys(unit)).toEqual(Object.keys(oracleUnit));
  expect(Object.keys(register)).toEqual(Object.keys(oracleRegister));
  register['string,string']('signatureunit', '2 m');
  oracleRegister['string,string']('signatureunit', '2 m');
  expect(unit['number,string'](3, 'signatureunit').toNumeric('m')).toBe(
    oracleUnit['number,string'](3, 'signatureunit').toNumeric('m')
  );
  expect(unit['number,string'](Infinity, 'm').toString()).toBe(
    oracleUnit['number,string'](Infinity, 'm').toString()
  );
  expect(signatures(compat.unit)['number,string'](Infinity, 'm').toString()).toBe(
    signatures(mathjs.unit)['number,string'](Infinity, 'm').toString()
  );
  expect(Object.keys(signatures(compat.createUnit))).toEqual(
    Object.keys(signatures(mathjs.createUnit))
  );
  expect(compat.create(compat.all).Unit.isValuelessUnit('signatureunit')).toBe(false);
});

it('matches named unit conversion and zero-pole-gain function arity', () => {
  for (const name of ['to', 'zpk2tf'] as const) {
    expect(Object.getOwnPropertyDescriptor(compat[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'length')
    );
  }
});

it('exposes typed BigNumber conversion signatures in the named export and instances', () => {
  const actual = compat.create(compat.all, { precision: 7 });
  const reference = mathjs.create(mathjs.all, { precision: 7 });
  for (const [converter, oracle, Constructor] of [
    [compat.bignumber, mathjs.bignumber, compat.BigNumber],
    [actual.bignumber, reference.bignumber, actual.BigNumber],
  ] as const) {
    const signatures = Reflect.get(converter, 'signatures');
    const expected = Reflect.get(oracle, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(expected));
    expect(compat.typed.isTypedFunction(converter)).toBe(true);
    const value = signatures.string('1.25');
    expect(value.valueOf()).toBe(expected.string('1.25').valueOf());
    expect(value).toBeInstanceOf(Constructor);
  }
  actual.config({ precision: 11 });
  expect(actual.bignumber('1.23456').constructor).toBe(actual.BigNumber);
  expect(actual.BigNumber.precision).toBe(11);
});

it('resolves named function identities through the direct help signature', () => {
  type HelpSignatures = Record<string, (search: unknown) => { toJSON(): unknown }>;
  const signatures = (fn: object) => Reflect.get(fn, 'signatures') as HelpSignatures;
  const actual = signatures(compat.help);
  const expected = signatures(mathjs.help);
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  expect(actual.any(compat.add).toJSON()).toEqual(expected.any(mathjs.add).toJSON());
});

it('exposes named forwarded signatures as writable data properties', () => {
  for (const name of [
    'add',
    'abs',
    'divideScalar',
    'unit',
    'atan2',
    'quantileSeq',
    'lcm',
  ] as const) {
    const actual = Object.getOwnPropertyDescriptor(compat[name], 'signatures');
    const expected = Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'signatures');
    expect(actual, name).toEqual({ ...expected, value: Reflect.get(compat[name], 'signatures') });
    expect(Object.keys(actual!.value), name).toEqual(Object.keys(expected!.value));
  }
});

it('matches MathJS signatures property descriptors on all named typed exports', () => {
  let compared = 0;
  const mismatches: string[] = [];
  for (const [name, reference] of Object.entries(mathjs)) {
    if (typeof reference !== 'function' || !('signatures' in reference)) continue;
    compared++;
    const actual = Object.getOwnPropertyDescriptor(Reflect.get(compat, name), 'signatures');
    const expected = Object.getOwnPropertyDescriptor(reference, 'signatures');
    if (
      Boolean(actual?.get) !== Boolean(expected?.get) ||
      Boolean(actual?.set) !== Boolean(expected?.set) ||
      actual?.writable !== expected?.writable ||
      actual?.enumerable !== expected?.enumerable ||
      actual?.configurable !== expected?.configurable
    ) {
      mismatches.push(name);
    }
  }
  expect(compared).toBe(240);
  expect(mismatches).toEqual([]);
});
