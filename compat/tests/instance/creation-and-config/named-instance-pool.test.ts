import { requireMembers, runtimeRecord } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { DomainError, NumericError, ParseError } from '@danielsimonjr/mathts-core/internal';
import { expect, it } from 'vitest';
import {
  describeValue,
  OPERANDS,
  type SweepLib,
} from '../../parity/oracle-harness/arithmetic-bitwise-sweep.js';
import arithBinaryWitnesses from '../../parity/overload-witnesses/named-arith-binary-overload-witnesses.json' with { type: 'json' };
import arithmeticWitnesses from '../../parity/overload-witnesses/named-arithmetic-overload-witnesses.json' with { type: 'json' };
import combinatoricsSpecialWitnesses from '../../parity/overload-witnesses/named-combinatorics-special-overload-witnesses.json' with { type: 'json' };
import conversionsUnitsWitnesses from '../../parity/overload-witnesses/named-conversions-units-overload-witnesses.json' with { type: 'json' };
import expLogPowerWitnesses from '../../parity/overload-witnesses/named-exp-log-power-overload-witnesses.json' with { type: 'json' };
import gcdLcmUnaryWitnesses from '../../parity/overload-witnesses/named-gcd-lcm-unary-overload-witnesses.json' with { type: 'json' };
import linsolveDecompWitnesses from '../../parity/overload-witnesses/named-linsolve-decomp-overload-witnesses.json' with { type: 'json' };
import logicalTrigWitnesses from '../../parity/overload-witnesses/named-logical-trig-overload-witnesses.json' with { type: 'json' };
import matrixConstructWitnesses from '../../parity/overload-witnesses/named-matrix-construct-overload-witnesses.json' with { type: 'json' };
import matrixOpsGeometryWitnesses from '../../parity/overload-witnesses/named-matrix-ops-geometry-overload-witnesses.json' with { type: 'json' };
import witnesses from '../../parity/overload-witnesses/named-overload-witnesses.json' with { type: 'json' };
import predicatesComplexWitnesses from '../../parity/overload-witnesses/named-predicates-complex-overload-witnesses.json' with { type: 'json' };
import relationalWitnesses from '../../parity/overload-witnesses/named-relational-overload-witnesses.json' with { type: 'json' };
import statisticsWitnesses from '../../parity/overload-witnesses/named-statistics-overload-witnesses.json' with { type: 'json' };
import { show, type HarnessInstance } from '../../parity/oracle-harness/oracle.js';
import { oracleSignature } from '../../parity/oracle-harness/oracle-signature.js';
import { buildPool, sweepPool } from '../../parity/oracle-harness/sweep.js';
import { ALL_GAPS } from '../../parity/known-gaps/index.js';

it('matches the default instance across the shared named function surface', () => {
  const escaped = new Set<string>();
  const recordError = (surface: string, name: string, error: unknown) => {
    if (
      error instanceof DomainError ||
      error instanceof NumericError ||
      error instanceof ParseError
    ) {
      escaped.add(`${surface}.${name}: ${error.name}`);
    }
  };
  const { arities, labels } = sweepPool({
    named: 'instance',
    onCompatError: (name, error) => recordError('named', name, error),
    onReferenceError: (name, error) => recordError('instance', name, error),
  });
  expect([...escaped].sort()).toEqual([]);
  expect(arities.size).toBeGreaterThanOrEqual(338);
  expect([...labels].sort()).toEqual([]);
}, 600_000);

it('matches the MathJS named functions over the argument pool', () => {
  const { arities, labels } = sweepPool({ named: 'mathjs' });
  expect(arities.size).toBeGreaterThanOrEqual(275);
  expect([...labels].filter((label) => !ALL_GAPS.has(label)).sort()).toEqual([]);
}, 600_000);

it('returns MathJS values for pinned named overload witnesses through both compat bindings', () => {
  const surfaces = [mathjs, compat, compat.default].map((value) =>
    requireMembers<HarnessInstance>(value, 'typeOf', 'format')
  );
  const pools = surfaces.map(buildPool);
  expect(Object.values(witnesses.pool).flatMap(Object.keys)).toHaveLength(332);
  // One successful operand tuple from the existing sweep per unambiguous oracle
  // overload. Resolve the pinned key again so a reordered pool cannot silently
  // replace an overload with a different, still-successful call.
  for (const [name, overloads] of Object.entries(witnesses.pool)) {
    for (const [key, indices] of Object.entries(overloads)) {
      const label = `${name}(${key})`;
      const values = surfaces.map((surface, i) => {
        const args = indices.map((index) => pools[i][index]);
        const fn = surface[name];
        if (typeof fn !== 'function') throw new Error(`Missing function ${name}`);
        if (i === 0) expect(oracleSignature(fn, args), label).toBe(key);
        return show(surface, Reflect.apply(fn, surface, args));
      });
      expect(values.slice(1), label).toEqual([values[0], values[0]]);
    }
  }
});

type OperandWitnessTable = Record<string, Record<string, number[]>>;

function mergeOperandWitnesses(...tables: OperandWitnessTable[]): OperandWitnessTable {
  const merged: OperandWitnessTable = {};
  for (const table of tables) {
    for (const [name, overloads] of Object.entries(table)) {
      const target = (merged[name] ??= {});
      for (const [key, indices] of Object.entries(overloads)) {
        if (Object.hasOwn(target, key)) {
          throw new Error(`Duplicate operand witness key: ${name}(${key})`);
        }
        target[key] = indices;
      }
    }
  }
  return merged;
}

const operandWitnesses = mergeOperandWitnesses(
  arithBinaryWitnesses,
  arithmeticWitnesses,
  combinatoricsSpecialWitnesses,
  conversionsUnitsWitnesses,
  expLogPowerWitnesses,
  predicatesComplexWitnesses,
  relationalWitnesses,
  gcdLcmUnaryWitnesses,
  linsolveDecompWitnesses,
  logicalTrigWitnesses,
  matrixConstructWitnesses,
  matrixOpsGeometryWitnesses,
  statisticsWitnesses
);

const WITNESS_OPERANDS: ReadonlyArray<(L: SweepLib) => unknown> = [
  ...OPERANDS.map((operand) => operand.make),
  (L) => L.unit('cm'),
  (L) => [L.unit(5.2, 'cm'), L.unit(3.7, 'cm')],
  (L) => L.matrix([L.unit(5.2, 'cm'), L.unit(3.7, 'cm')]),
  (L) => L.matrix(['a', 'b']),
  () => ['a', 'b'],
  (L) =>
    L.matrix(
      [
        [6, 4],
        [2, 8],
      ],
      'sparse'
    ),
  () => [],
  (L) => L.matrix([]),
  (L) => L.matrix([], 'sparse'),
  (L) => L.matrix([6, 4]),
  () => undefined,
  (L) => L.unit(1, 'rad'),
  () => 'mm',
  () => ({ n: 1, d: 3 }),
  () => ({ re: 1, im: 2 }),
  () => ['cm', 'mm'],
  (L) => L.matrix(['cm', 'mm']),
  () => ({ offset: 1.5 }),
  () => ({ precision: 4 }),
  () => (value: unknown) => String(value),
  () => 'val=$a',
  () => ({ a: 2 }),
  () => '$0+$1',
  () => ({ override: true }),
  () => ({ w4cu1: { definition: '2 cm' } }),
  () => ({ w4cu2: { definition: '2 cm' } }),
  () => 'w4cu3',
  () => 'w4cu4',
  () => 'w4cu5',
  () => 'w4cu6',
  () => 'w4cu7',
  () => ({ definition: '2 cm' }),
  () => '2 cm',
  (L) => L.parse('x + 1'),
  () => '0:4',
  () => 2,
  () => 1,
  () => 2n,
  () => 1n,
  (L) => L.bignumber(2),
  (L) => L.bignumber(1),
  (L) => L.fraction(1, 2),
  (L) => L.unit(1, 'cm'),
  (L) => L.unit(2, 'cm'),
  () => 'dense',
  () => 'sparse',
  () => 'number',
  () => [2, 2],
  (L) => L.matrix([2, 2]),
  (L) => L.index(0),
  (L) => L.index('a'),
  () => [1, 4],
  () => () => 1,
  (L) => L.index(0, 1),
  () => 'ab',
  () => [1, 0, 0],
  () => [0, 1, 0],
  () => [0, 0, 1],
  (L) => L.matrix([1, 0, 0]),
  (L) => L.matrix([0, 1, 0]),
  (L) => L.matrix([0, 0, 1]),
  (L) => L.matrix([[6], [4]], 'sparse'),
  () => 'fro',
  () => [[[1]]],
  (L) => L.matrix([[[1]]]),
  () => [0, 0],
  () => [1, 0],
  () => [0, 1],
  () => [1, 1],
  (L) => L.matrix([0, 0]),
  (L) => L.matrix([1, 0]),
  (L) => L.matrix([0, 1]),
  (L) => L.matrix([1, 1]),
  () => [0, 0, 0],
  () => [1, 1, 1],
  () => [0, 0, 1, 1],
  (L) => L.matrix([0, 0, 0]),
  (L) => L.matrix([1, 1, 1]),
  (L) => L.matrix([0, 0, 1, 1]),
  () => ({ pointOneX: 0, pointOneY: 0 }),
  () => ({ pointTwoX: 3, pointTwoY: 4 }),
  () => ({ pointX: 0, pointY: 0 }),
  () => ({ lineOnePtX: 1, lineOnePtY: 0 }),
  () => ({ lineTwoPtX: 0, lineTwoPtY: 1 }),
  () => 0,
  (L) => L.bignumber(0),
  () => [0.25, 0.75],
  (L) => L.matrix([0.25, 0.75]),
  () => 'unbiased',
  () => [
    [6, 0],
    [1, 3],
  ],
  (L) =>
    L.matrix([
      [6, 0],
      [1, 3],
    ]),
  () => [
    [6, 4],
    [0, 3],
  ],
  (L) =>
    L.matrix([
      [6, 4],
      [0, 3],
    ]),
  (L) =>
    L.matrix(
      [
        [6, 4],
        [0, 3],
      ],
      'sparse'
    ),
  (L) =>
    L.lup([
      [6, 4],
      [1, 3],
    ]),
  () => 0.01,
  () => [
    [2, 0],
    [0, 3],
  ],
  (L) =>
    L.matrix([
      [2, 0],
      [0, 3],
    ]),
  () => [
    [1, 0],
    [0, 4],
  ],
  (L) =>
    L.matrix([
      [1, 0],
      [0, 4],
    ]),
  () => [
    [6, 0],
    [0, 14],
  ],
  (L) =>
    L.matrix([
      [6, 0],
      [0, 14],
    ]),
  () => 1e-6,
  (L) => L.bignumber('1e-6'),
  () => ({ precision: 1e-6 }),
  (L) => L.complex(1, 1),
];

it.each([
  ['ceil', 30],
  ['floor', 30],
  ['fix', 31],
  ['round', 35],
  ['bitAnd', 13],
  ['bitOr', 13],
  ['bitXor', 13],
  ['bitNot', 5],
  ['leftShift', 19],
  ['rightArithShift', 19],
  ['rightLogShift', 18],
  ['mod', 14],
  ['invmod', 6],
  ['gcd', 37],
  ['lcm', 35],
  ['xgcd', 2],
  ['abs', 8],
  ['sign', 8],
  ['unaryMinus', 8],
  ['unaryPlus', 10],
  ['exp', 3],
  ['expm1', 3],
  ['log', 4],
  ['log10', 6],
  ['log2', 6],
  ['log1p', 5],
  ['nthRoot', 23],
  ['sqrt', 4],
  ['cbrt', 5],
  ['pow', 5],
  ['square', 6],
  ['cube', 6],
  ['dotPow', 14],
  ['nthRoots', 1],
  ['compare', 15],
  ['compareText', 8],
  ['equal', 16],
  ['unequal', 12],
  ['larger', 17],
  ['largerEq', 15],
  ['smaller', 17],
  ['smallerEq', 15],
  ['add', 15],
  ['subtract', 14],
  ['multiply', 17],
  ['divide', 15],
  ['dotDivide', 21],
  ['dotMultiply', 21],
  ['divideScalar', 9],
  ['multiplyScalar', 9],
  ['addScalar', 2],
  ['subtractScalar', 2],
  ['equalScalar', 3],
  ['hypot', 2],
  ['and', 14],
  ['or', 14],
  ['xor', 14],
  ['not', 9],
  ['atan2', 18],
  ['sin', 4],
  ['cos', 4],
  ['tan', 4],
  ['sec', 4],
  ['csc', 4],
  ['cot', 4],
  ['asin', 3],
  ['acos', 3],
  ['atan', 3],
  ['asec', 3],
  ['acsc', 3],
  ['acot', 3],
  ['sinh', 3],
  ['cosh', 3],
  ['tanh', 3],
  ['sech', 3],
  ['csch', 3],
  ['coth', 3],
  ['asinh', 3],
  ['acosh', 3],
  ['atanh', 3],
  ['asech', 3],
  ['acsch', 3],
  ['acoth', 3],
  ['number', 12],
  ['fraction', 11],
  ['bigint', 10],
  ['bignumber', 10],
  ['complex', 9],
  ['boolean', 8],
  ['string', 8],
  ['unit', 15],
  ['createUnit', 9],
  ['splitUnit', 1],
  ['to', 9],
  ['toBest', 5],
  ['format', 4],
  ['print', 6],
  ['hex', 4],
  ['oct', 4],
  ['bin', 4],
  ['isNumeric', 13],
  ['isNaN', 8],
  ['isZero', 8],
  ['isNegative', 7],
  ['isPositive', 7],
  ['isInteger', 6],
  ['isBounded', 10],
  ['isFinite', 3],
  ['isPrime', 5],
  ['hasNumericValue', 3],
  ['nullish', 10],
  ['typeOf', 1],
  ['re', 6],
  ['im', 6],
  ['conj', 7],
  ['arg', 5],
  ['den', 4],
  ['num', 4],
  ['clone', 1],
  ['range', 30],
  ['identity', 16],
  ['diag', 10],
  ['matrix', 9],
  ['sparse', 6],
  ['ones', 5],
  ['zeros', 5],
  ['size', 9],
  ['subset', 11],
  ['reshape', 2],
  ['squeeze', 3],
  ['flatten', 2],
  ['concat', 1],
  ['transpose', 3],
  ['ctranspose', 1],
  ['matrixFromFunction', 10],
  ['matrixFromColumns', 2],
  ['matrixFromRows', 2],
  ['getMatrixDataType', 2],
  ['rotationMatrix', 26],
  ['rotate', 22],
  ['kron', 4],
  ['cross', 4],
  ['dot', 5],
  ['trace', 4],
  ['det', 3],
  ['inv', 3],
  ['pinv', 3],
  ['norm', 10],
  ['distance', 5],
  ['intersect', 4],
  ['diff', 4],
  ['cumsum', 4],
  ['quantileSeq', 30],
  ['std', 10],
  ['variance', 10],
  ['median', 2],
  ['prod', 2],
  ['mean', 4],
  ['max', 4],
  ['min', 4],
  ['sum', 4],
  ['mad', 2],
  ['mode', 2],
  ['corr', 2],
  ['count', 3],
  ['kldivergence', 4],
  ['lusolve', 10],
  ['lsolve', 6],
  ['lsolveAll', 6],
  ['usolve', 6],
  ['usolveAll', 6],
  ['sylvester', 8],
  ['lyap', 4],
  ['eigs', 7],
  ['lup', 3],
  ['qr', 2],
  ['slu', 1],
  ['schur', 2],
  ['sqrtm', 2],
  ['expm', 1],
  ['factorial', 4],
  ['gamma', 3],
  ['lgamma', 2],
  ['erf', 3],
  ['zeta', 3],
  ['bernoulli', 4],
  ['stirlingS2', 6],
  ['bellNumbers', 2],
  ['catalan', 3],
  ['composition', 2],
  ['multinomial', 2],
  ['permutations', 2],
  ['setMultiplicity', 8],
] as const)('matches pinned %s overloads through named and default bindings', (name, count) => {
  const cases = Object.entries(operandWitnesses[name] ?? {});
  expect(cases).toHaveLength(count);
  for (const [key, indices] of cases) {
    const label = `${name}(${key})`;
    // Each tuple selects one successful call from the #1787 arithmetic sweep.
    // Rebuild its operands on each surface so matrices and numeric objects have the right owner.
    const result = (surface: typeof mathjs | typeof compat | typeof compat.default) => {
      const lib = requireMembers<SweepLib>(surface, 'typeOf', 'format');
      const args = indices.map((index) => WITNESS_OPERANDS[index](lib));
      const fn: unknown = name in surface ? Reflect.get(surface, name) : undefined;
      if (typeof fn !== 'function') throw new Error(`Missing function ${name}`);
      if (surface === mathjs) expect(oracleSignature(fn, args), label).toBe(key);
      return describeValue(lib, Reflect.apply(fn, surface, args));
    };
    const expected = result(mathjs);
    expect(result(compat), label).toBe(expected);
    expect(result(compat.default), label).toBe(expected);
  }
});

type Factory = ((...args: never[]) => unknown) & {
  fn: string;
  dependencies: string[];
  meta?: unknown;
};

function isFactory(value: unknown): value is Factory {
  if (typeof value !== 'function') return false;
  const factory = value as Partial<Factory>;
  return typeof factory.fn === 'string' && Array.isArray(factory.dependencies);
}

it('exposes every named MathJS factory with its dependency metadata', () => {
  const factories = Object.entries(mathjs).filter((entry): entry is [string, Factory] =>
    isFactory(entry[1])
  );
  expect(factories).toHaveLength(371);
  const compatExports = runtimeRecord(compat);
  for (const [name, reference] of factories) {
    const candidate = compatExports[name];
    if (!isFactory(candidate)) throw new Error(`Missing compatibility factory ${name}`);
    expect([candidate.fn, candidate.dependencies, candidate.meta], name).toEqual([
      reference.fn,
      reference.dependencies,
      reference.meta,
    ]);
  }
});

it('matches the keys and factory metadata throughout exported dependency bundles', () => {
  const compatExports = runtimeRecord(compat);
  const comparedBundles = new WeakMap<object, WeakSet<object>>();

  function compare(candidate: unknown, reference: unknown, path: string): void {
    if (isFactory(reference)) {
      if (!isFactory(candidate)) throw new Error(`Missing factory at ${path}`);
      expect([candidate.fn, candidate.dependencies, candidate.meta], path).toEqual([
        reference.fn,
        reference.dependencies,
        reference.meta,
      ]);
      return;
    }
    if (typeof reference === 'object' && reference !== null) {
      if (typeof candidate !== 'object' || candidate === null) {
        throw new Error(`Missing dependency bundle at ${path}`);
      }
      let candidates = comparedBundles.get(reference);
      if (candidates?.has(candidate)) return;
      if (!candidates) {
        candidates = new WeakSet();
        comparedBundles.set(reference, candidates);
      }
      candidates.add(candidate);
      expect(Object.keys(candidate).sort(), path).toEqual(Object.keys(reference).sort());
      for (const [name, dependency] of Object.entries(reference)) {
        compare(Reflect.get(candidate, name), dependency, `${path}.${name}`);
      }
      return;
    }
    expect(candidate, path).toBe(reference);
  }

  const bundles = Object.entries(mathjs).filter(([name]) => name.endsWith('Dependencies'));
  expect(bundles).toHaveLength(371);
  for (const [name, bundle] of bundles) compare(compatExports[name], bundle, name);
});

it('matches every primitive named MathJS export', () => {
  const compatExports = runtimeRecord(compat);
  const primitives = Object.entries(mathjs).filter(
    ([, value]) => value === null || (typeof value !== 'object' && typeof value !== 'function')
  );
  expect(primitives).toHaveLength(20);
  for (const [name, value] of primitives) expect(compatExports[name], name).toBe(value);
});

it('preserves named error constructor names in the bundled entry point', () => {
  const instance = compat.create(compat.all);
  for (const name of ['ArgumentsError', 'DimensionError', 'IndexError'] as const) {
    const reference = Object.getOwnPropertyDescriptor(Reflect.get(mathjs, name), 'name');
    for (const constructor of [compat[name], instance[name]]) {
      expect(Object.getOwnPropertyDescriptor(constructor, 'name'), name).toEqual(reference);
    }
  }
});

it('preserves the Index constructor name and value type in the bundled entry point', () => {
  const reference = mathjs.index([0, 0], 1);
  for (const source of [compat, compat.create(compat.all)]) {
    const value = source.index([0, 0], 1);
    expect(source.Index.name).toBe(reference.constructor.name);
    expect(source.typeOf(value)).toBe(mathjs.typeOf(reference));
  }
});
