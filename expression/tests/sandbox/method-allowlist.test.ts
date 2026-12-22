import { describe, it, expect } from 'vitest';
import {
  bignumber,
  complex,
  evaluate,
  fraction,
  matrix,
  parse,
  sparse,
  unit,
} from '@danielsimonjr/mathts-functions';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  EXPRESSION_METHODS,
  MUTATING_LIST_METHODS,
  isSafeMethod,
} from '../../src/sandbox/customs.js';

/**
 * #1874: the methods an expression may call on each kind of value (default policy). Every
 * prototype method of each class is either listed in `EXPRESSION_METHODS` (callable) or in
 * `REFUSED` below (not callable). A method added to one of these classes fails this test until
 * someone decides which list it belongs to, and writes it into docs/expressions/security.md.
 */
const REFUSED: Readonly<Record<string, readonly string[]>> = {
  matrix: [
    // mutators: change the receiver in place
    'resize',
    'reshape',
    'set',
    'subset',
    'swapRows',
    // the storage of the receiver by reference, or a view on it
    'valueOf',
    'toNative',
    'getCSR',
    'toFloat64Array',
    'toFlatFloat64Array',
    'withPackedStorage',
    'allValues',
    // iterators (host objects)
    'entries',
    'values',
    // constructors and internal helpers
    'create',
    'createDenseMatrix',
    'createSparseMatrix',
    'checkBounds',
    'checkDimensionsMatch',
    'checkMultiplyDimensions',
    'isZero',
    'isZero_Full',
    'addSparse',
    'multiplySparse',
    'mapNonZeros',
    'slice',
    'toBSR',
    'toCOO',
    'toCSC',
    'toDIA',
    'toDOK',
    'toDense',
    'toFlatArray',
    'toLIL',
    'toSparse',
  ],
  unit: ['clearExactSI', 'exactScale'],
  complex: [],
  fraction: ['addSub', 'scaledBound', 'truncBound'],
  bignumber: [
    'absoluteRatio',
    'alignExponents',
    'clamp',
    'coefficientWords',
    'decimalPlaces',
    'divideToInteger',
    'ensureBigNumber',
    'euclideanMod',
    'formatFixed',
    'formatNotation',
    'formatPrecision',
    'multiplyAtPrecision',
    'normalize',
    'roundDecimalPlaces',
    'roundExcessDigits',
    'roundSignificant',
    'roundToPrecision',
    'rounded',
    'shouldRound',
    'significantDigits',
    'toFixedHexadecimal',
    'toFixedInternal',
    'toFixedRadix',
    'toFraction',
    'toNearest',
    'toRadixString',
    'toRadixWithRounding',
    'withExponentBounds',
    'withProductSign',
    // Quotient rounding is a native arithmetic configuration detail.
    'remainderWithQuotientRounding',
  ],
  resultSet: [],
  list: ['entries', 'keys', 'values'],
  storage: [
    'copyWithin',
    'entries',
    'fill',
    'keys',
    'reverse',
    'set',
    'sort',
    'subarray',
    'values',
  ],
};

/** The function-valued members of a value's prototype chain (not those of Object/Array). */
function prototypeMethods(value: object): string[] {
  const names = new Set<string>();
  const stop = new Set<unknown>([Object.prototype, Array.prototype]);
  for (let p = Object.getPrototypeOf(value); p && !stop.has(p); p = Object.getPrototypeOf(p)) {
    for (const key of Object.getOwnPropertyNames(p)) {
      const d = Object.getOwnPropertyDescriptor(p, key);
      if (key !== 'constructor' && typeof d?.value === 'function') names.add(key);
    }
  }
  return [...names].sort();
}

function arrayMethods(): string[] {
  return Object.getOwnPropertyNames(Array.prototype)
    .filter((k) => k !== 'constructor' && typeof Reflect.get(Array.prototype, k) === 'function')
    .sort();
}

/**
 * [kind, label, value, extra method names, receiver]. A matrix of `@danielsimonjr/mathts-matrix`
 * is not a sandbox receiver at all (only the matrices of `functions` are): none of its methods
 * is callable, and its names are still listed so a value of that class meets the same list.
 */
const SAMPLES: ReadonlyArray<[string, string, () => object, () => string[], boolean?]> = [
  [
    'matrix',
    'functions DenseMatrix',
    () =>
      matrix([
        [1, 2],
        [3, 4],
      ]) as object,
    () => [],
  ],
  [
    'matrix',
    'functions SparseMatrix',
    () =>
      sparse([
        [1, 0],
        [0, 1],
      ]) as object,
    () => [],
  ],
  [
    'matrix',
    'matrix DenseMatrix',
    () =>
      new DenseMatrix([
        [1, 2],
        [3, 4],
      ]),
    () => [],
    false,
  ],
  [
    'matrix',
    'matrix SparseMatrix',
    () =>
      SparseMatrix.fromDense(
        new DenseMatrix([
          [1, 0],
          [0, 1],
        ])
      ),
    () => [],
    false,
  ],
  ['unit', 'Unit', () => unit('2 cm') as object, () => []],
  ['complex', 'Complex', () => complex(2, 3) as object, () => []],
  ['fraction', 'Fraction', () => fraction(1, 3) as object, () => []],
  ['bignumber', 'BigNumber', () => bignumber(2) as object, () => []],
  ['resultSet', 'ResultSet', () => parse('1\n2').compile().evaluate() as object, () => []],
  ['list', 'Array', () => [3, 1, 2], arrayMethods],
  ['storage', 'Float64Array', () => new Float64Array([3, 1, 2]), () => []],
];

describe('expression method allowlist (#1874)', () => {
  for (const [kind, label, make, extra, receiver = true] of SAMPLES) {
    it(`${label}: every method is listed as callable or refused, and the sandbox agrees`, () => {
      const value = make();
      const allowed = EXPRESSION_METHODS[kind];
      const refused = new Set(REFUSED[kind]);
      const methods = [...new Set([...prototypeMethods(value), ...extra()])];
      const unlisted = methods.filter(
        (m) => !m.startsWith('_') && !allowed.has(m) && !refused.has(m)
      );
      expect(unlisted).toEqual([]);
      for (const m of methods) {
        const expected = receiver && allowed.has(m) && !m.startsWith('_');
        expect([m, isSafeMethod(value, m)]).toEqual([m, expected]);
      }
    });
  }

  it('no name is both callable and refused', () => {
    for (const [kind, names] of Object.entries(REFUSED)) {
      for (const name of names)
        expect([kind, name, EXPRESSION_METHODS[kind].has(name)]).toEqual([kind, name, false]);
    }
  });

  it('a listed matrix method does not change its receiver or hand out its storage', () => {
    const makers = [
      () =>
        matrix([
          [4, 1],
          [2, 3],
        ]),
      () =>
        sparse([
          [4, 0],
          [2, 3],
        ]),
      () =>
        new DenseMatrix([
          [4, 1],
          [2, 3],
        ]),
    ];
    const args: Record<string, unknown[]> = {
      get: [[0, 0]],
      column: [0],
      row: [0],
      scale: [2],
      map: [(x: unknown) => x],
      forEach: [() => undefined],
    };
    const snapshot = (m: { toArray(): unknown }) => JSON.stringify(m.toArray());
    const poke = (r: unknown): void => {
      if (Array.isArray(r)) {
        if (Array.isArray(r[0])) (r[0] as unknown[])[0] = 999;
        else if (r.length > 0) r[0] = 999;
      }
    };
    for (const make of makers) {
      for (const name of EXPRESSION_METHODS.matrix) {
        const m = make();
        const method: unknown = Reflect.get(m, name);
        if (typeof method !== 'function') continue;
        const before = snapshot(m);
        const a = ['add', 'subtract', 'multiply', 'multiplyElementwise', 'equals'].includes(name)
          ? [make()]
          : (args[name] ?? []);
        let result: unknown;
        try {
          result = (method as (...xs: unknown[]) => unknown).apply(m, a);
        } catch {
          continue;
        }
        expect([name, snapshot(m)]).toEqual([name, before]);
        poke(result);
        expect([name, snapshot(m)]).toEqual([name, before]);
      }
    }
  });
});

describe('expression method calls (#1874)', () => {
  const M = () => ({
    M: matrix([
      [1, 2],
      [3, 4],
    ]),
  });

  it('refuses underscore methods of a matrix literal', () => {
    for (const expr of [
      '[1, 2; 3, 4]._fit([3, 3])',
      '[1, 2; 3, 4]._getSubset(index(1, 1))',
      '[1, 2; 3, 4]._setSubset(index(1, 1), 5)',
      'M._fit([3, 3])',
      'M._setSubset(index(1, 1), 5)',
    ]) {
      expect(() => evaluate(expr, M())).toThrow(/No access to method/);
      expect(() => evaluate(expr, M(), { unsafe: true })).toThrow(/No access to method/);
    }
  });

  it('refuses underscore methods of every other receiver', () => {
    expect(() => evaluate('(2 cm)._normalize(1)')).toThrow(/No access to method/);
    expect(() => evaluate('b._sinTaylor()', { b: bignumber(1) })).toThrow(/No access to method/);
    expect(() => evaluate('o._f()', { o: { _f: () => 1 } })).toThrow(/No access to method/);
  });

  it('refuses matrix mutators and storage views', () => {
    for (const expr of [
      'M.resize([3, 3])',
      'M.reshape([4])',
      'M.set([0, 0], 9)',
      'M.subset(index(1, 1), 9)',
      'M.swapRows(0, 1)',
      'M.valueOf()',
      'M.toNative()',
      'M.create([1])',
    ]) {
      const scope = M();
      expect(() => evaluate(expr, scope, { unsafe: true })).toThrow(/No access to method/);
      expect(scope.M.toArray()).toEqual([
        [1, 2],
        [3, 4],
      ]);
    }
  });

  it('keeps the documented method calls', () => {
    expect(evaluate('a.toNumber("mm")', { a: unit('1 m') })).toBe(1000);
    const mapped: unknown = evaluate('M.map(sqrt)', { M: matrix([4, 9, 25]) });
    if (
      !mapped ||
      typeof mapped !== 'object' ||
      !('toArray' in mapped) ||
      typeof mapped.toArray !== 'function'
    )
      throw new Error('Expected matrix');
    expect(mapped.toArray()).toEqual([2, 3, 5]);
    expect(evaluate('M.size()', M())).toEqual([2, 2]);
    expect(evaluate('(2 + 3i).abs()')).toBeCloseTo(Math.sqrt(13), 12);
  });

  it('refuses Array mutators under the default policy, as assignment', () => {
    const scope = { a: [3, 1, 2] };
    for (const expr of ['a.push(4)', 'a.sort()', 'a.reverse()', 'a.splice(0, 1)', 'a.fill(0)']) {
      expect(() => evaluate(expr, scope)).toThrow(/Security: the method/);
    }
    expect(scope.a).toEqual([3, 1, 2]);
    // with the opt-out they run, like an assignment does
    evaluate('a.push(4)', scope, { unsafe: true });
    expect(scope.a).toEqual([3, 1, 2, 4]);
    // the non-mutating ones are callable by default
    expect(evaluate('a.indexOf(1)', scope)).toBe(1);
  });

  it('refuses typed-array mutators under every policy', () => {
    const scope = { t: new Float64Array([3, 1, 2]) };
    for (const expr of ['t.sort()', 't.fill(0)', 't.set([9], 0)', 't.subarray(0, 1)']) {
      expect(() => evaluate(expr, scope, { unsafe: true })).toThrow(/No access to method/);
    }
    expect([...scope.t]).toEqual([3, 1, 2]);
  });

  it('MUTATING_LIST_METHODS are the Array mutators of the list', () => {
    for (const m of MUTATING_LIST_METHODS) {
      expect(EXPRESSION_METHODS.list.has(m)).toBe(true);
      expect(EXPRESSION_METHODS.storage.has(m)).toBe(false);
    }
  });
});
