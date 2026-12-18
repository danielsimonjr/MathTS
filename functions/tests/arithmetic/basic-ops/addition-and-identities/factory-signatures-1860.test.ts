import { describe, it, expect } from 'vitest';
import {
  ceil,
  floor,
  fix,
  nthRoot,
  sign,
  unaryMinus,
  unaryPlus,
  pow,
  log,
  multiply,
  variance,
  std,
  matrix,
  sparse,
  unit,
  bignumber,
  fraction,
} from '@danielsimonjr/mathts-functions';
import {
  factory_ceil,
  factory_floor,
  factory_fix,
  factory_nthRoot,
  factory_sign,
  factory_unaryMinus,
  factory_unaryPlus,
  factory_pow,
  factory_log,
} from '@danielsimonjr/mathts-functions/internal/factories';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  mathTyped,
  BigNumber,
  Complex,
  Fraction,
  type TypedFunction,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';

/**
 * #1860 work package 1: the public typed functions take the signatures they lack from the
 * mathjs-derived factory of the same name (`arithmetic/src/factory-scope/factory-signatures.ts`),
 * and keep every signature they had. The values are checked against exact arithmetic (Fraction, BigNumber,
 * bigint, closed forms), not against the factory.
 */

/** The public function and its factory, for the signature checks. */
const PAIRS: Record<string, [TypedFunction, TypedFunction]> = {
  ceil: [ceil as unknown as TypedFunction, factory_ceil as unknown as TypedFunction],
  floor: [floor as unknown as TypedFunction, factory_floor as unknown as TypedFunction],
  fix: [fix as unknown as TypedFunction, factory_fix as unknown as TypedFunction],
  nthRoot: [nthRoot as unknown as TypedFunction, factory_nthRoot as unknown as TypedFunction],
  sign: [sign as unknown as TypedFunction, factory_sign as unknown as TypedFunction],
  unaryMinus: [
    unaryMinus as unknown as TypedFunction,
    factory_unaryMinus as unknown as TypedFunction,
  ],
  unaryPlus: [unaryPlus as unknown as TypedFunction, factory_unaryPlus as unknown as TypedFunction],
  pow: [pow as unknown as TypedFunction, factory_pow as unknown as TypedFunction],
  log: [log as unknown as TypedFunction, factory_log as unknown as TypedFunction],
};

/**
 * The factory keys that the public function does not define, because a conversion already
 * serves them with the native result. Each one is a deliberate choice.
 */
const SERVED_BY_CONVERSION: Record<string, Record<string, string>> = {
  nthRoot: {
    // The public 'Matrix,number' (and 'Array | Matrix') rows map each element natively.
    DenseMatrix: 'public Matrix row',
    SparseMatrix: 'public Matrix row',
    'DenseMatrix,number': 'public Matrix,number row',
    'SparseMatrix,number': 'public Matrix,number row',
    'DenseMatrix,BigNumber': 'public Matrix,BigNumber row',
    'SparseMatrix,BigNumber': 'public Matrix,BigNumber row',
    // complexErr in mathjs; native gives the principal root (#1824 accepts more).
    Complex:
      'native principal root of Complex,number; one argument is a square root by Complex,number',
  },
  unaryMinus: { boolean: 'boolean converts to number, the native config-independent result' },
  pow: {
    'Array,BigNumber': 'the exponent converts to a number: the matrix power takes an integer',
    'Matrix,number': 'public DenseMatrix,number and SparseMatrix,number rows',
    'Matrix,BigNumber': 'the exponent converts to a number',
  },
  log: { bigint: 'bigint converts to BigNumber: the exact input keeps an exact-precision result' },
};

/** The public signature key that serves `args`, with "+conv" when a conversion is involved. */
function servingKey(fn: unknown, args: unknown[]): string {
  const typed = fn as TypedFunction;
  const resolved = mathTyped.resolve(typed, args);
  if (resolved === null) return 'none';
  const key = Object.entries(typed.signatures).find(([, impl]) => impl === resolved.fn)?.[0];
  return `${key}${resolved.params.some((p) => p.hasConversion) ? ' +conv' : ''}`;
}

const A = [
  [1, 2],
  [3, 4],
];

describe('#1860 the existing signatures keep their implementation', () => {
  // Recorded on the tree before the change (`mathTyped.resolve`): the key that served each call.
  const PINNED: [string, unknown, unknown[], string][] = [
    ['ceil', ceil, [2.5], 'number'],
    ['ceil', ceil, [new Fraction(5n, 2n)], 'Fraction'],
    ['ceil', ceil, [new BigNumber(2.5)], 'BigNumber'],
    ['ceil', ceil, [new Complex(1.5, 2)], 'Complex'],
    ['ceil', ceil, [new Float64Array([1.5])], 'Float64Array'],
    ['ceil', ceil, [[1.5]], 'Array'],
    ['ceil', ceil, [matrix([1.5])], 'Array'],
    ['ceil', ceil, [true], 'number +conv'],
    ['ceil', ceil, ['2.5'], 'number +conv'],
    ['floor', floor, [2.5], 'number'],
    ['floor', floor, [new Float64Array([1.5])], 'Float64Array'],
    ['floor', floor, [[1.5]], 'Array'],
    ['fix', fix, [-2.5], 'number'],
    ['fix', fix, [new Float64Array([1.5])], 'Float64Array'],
    ['nthRoot', nthRoot, [8, 3], 'number,number'],
    ['nthRoot', nthRoot, [8], 'number'],
    ['nthRoot', nthRoot, [new BigNumber(8)], 'BigNumber'],
    ['nthRoot', nthRoot, [new Complex(8, 0), 3], 'Complex,number'],
    ['nthRoot', nthRoot, [new BigNumber(8), 3], 'BigNumber,number'],
    ['nthRoot', nthRoot, [new BigNumber(8), new BigNumber(3)], 'BigNumber,BigNumber'],
    ['nthRoot', nthRoot, [[8]], 'Array'],
    ['nthRoot', nthRoot, [[8], 3], 'Array,number'],
    ['nthRoot', nthRoot, [matrix([8]), 3], 'Array,number'],
    ['nthRoot', nthRoot, [new Fraction(8n, 1n), 3], 'Complex,number +conv'],
    ['nthRoot', nthRoot, [8n, 3n], 'BigNumber,BigNumber +conv'],
    ['nthRoot', nthRoot, [2, new BigNumber(2)], 'BigNumber,BigNumber +conv'],
    ['sign', sign, [2], 'number'],
    ['sign', sign, [2n], 'bigint'],
    ['sign', sign, [new Fraction(2n, 1n)], 'Fraction'],
    ['sign', sign, [new BigNumber(2)], 'BigNumber'],
    ['sign', sign, [new Complex(1, 1)], 'Complex'],
    ['sign', sign, [new Float64Array([1])], 'Float64Array'],
    ['sign', sign, [[1]], 'Array'],
    ['sign', sign, [true], 'number +conv'],
    ['unaryMinus', unaryMinus, [2], 'number'],
    ['unaryMinus', unaryMinus, [2n], 'bigint'],
    ['unaryMinus', unaryMinus, [new Complex(1, 1)], 'Complex'],
    ['unaryMinus', unaryMinus, [[1]], 'Array'],
    ['unaryMinus', unaryMinus, [true], 'number +conv'],
    ['unaryMinus', unaryMinus, ['2'], 'number +conv'],
    ['unaryPlus', unaryPlus, [2], 'number'],
    ['pow', pow, [2, 3], 'number,number'],
    ['pow', pow, [2n, 3n], 'bigint,bigint'],
    ['pow', pow, [new Complex(1, 1), 2], 'Complex,number'],
    ['pow', pow, [new Fraction(2n, 1n), 2], 'Fraction,number'],
    ['pow', pow, [new BigNumber(2), 2], 'BigNumber,number'],
    ['pow', pow, [new BigNumber(2), new BigNumber(2)], 'BigNumber,BigNumber'],
    ['pow', pow, [unit('2 m'), 2], 'Unit,number'],
    ['pow', pow, [A, 2], 'Array,number'],
    ['pow', pow, [A, new BigNumber(2)], 'Array,number +conv'],
    ['pow', pow, [2, new BigNumber(2)], 'BigNumber,BigNumber +conv'],
    ['log', log, [2], 'number'],
    ['log', log, [new Complex(1, 1)], 'Complex'],
    ['log', log, [new BigNumber(2)], 'BigNumber'],
    ['log', log, [2, 3], 'number,number'],
    ['log', log, [new BigNumber(8), new BigNumber(2)], 'BigNumber,BigNumber'],
    ['log', log, [new BigNumber(8), 2], 'BigNumber,number'],
    ['log', log, [8, new BigNumber(2)], 'number,BigNumber'],
    ['log', log, [new Fraction(8n, 1n), 2], 'number,Fraction'],
    ['log', log, [[1, 2]], 'Array'],
    ['log', log, ['8', '2'], 'number,number +conv'],
  ];

  it.each(PINNED)('%s(%j) is served by %s', (_name, fn, args, expected) => {
    expect(servingKey(fn, args)).toBe(expected);
  });

  it('the calls that change implementation on purpose take the new rows', () => {
    // Before: ceil(2n) went to 'Fraction +conv' (a Fraction result), nthRoot(array, BigNumber) and
    // pow(Unit, BigNumber) converted the BigNumber to a number.
    // Unary plus reads the active number configuration before converting a string or boolean.
    expect(servingKey(unaryPlus, ['2'])).toBe('string');
    expect(servingKey(unaryPlus, [true])).toBe('boolean');
    expect(servingKey(ceil, [2n])).toBe('bigint');
    expect(servingKey(floor, [2n])).toBe('bigint');
    expect(servingKey(fix, [2n])).toBe('bigint');
    expect(servingKey(nthRoot, [[1, 2], new BigNumber(2)])).toBe('Array,BigNumber');
    expect(servingKey(pow, [unit('2 m'), new BigNumber(2)])).toBe('Unit,BigNumber');
  });
});

describe('#1860 every factory signature is reachable on the public function', () => {
  it.each(Object.keys(PAIRS))('%s', (name) => {
    const [publicFn, factoryFn] = PAIRS[name];
    const publicKeys = new Set(Object.keys(publicFn.signatures));
    const missing = Object.keys(factoryFn.signatures).filter(
      (key) => !publicKeys.has(key) && SERVED_BY_CONVERSION[name]?.[key] === undefined
    );
    expect(missing).toEqual([]);
  });
});

/** The value of a unit in its own unit, and the unit name. */
function unitValue(u: unknown): [number, string] {
  const x = u as UnitInstance;
  return [Number(x.toNumeric(x.formatUnits())), x.formatUnits()];
}

describe('#1860 family A: ceil, floor and fix with a decimal count', () => {
  it('numbers: the directed rounding of the double, negative values and ties', () => {
    // The double nearest 2.345 is 2.34499999999999997..., so ceil is 2.35 and floor 2.34.
    expect(ceil(2.345, 2)).toBe(2.35);
    expect(floor(2.345, 2)).toBe(2.34);
    expect(ceil(-2.345, 2)).toBe(-2.34);
    expect(floor(-2.345, 2)).toBe(-2.35);
    expect(fix(-2.345, 2)).toBe(-2.34);
    expect(fix(2.345, 2)).toBe(2.34);
    // A tie is not special for a directed rounding.
    expect(floor(-2.5, 0)).toBe(-3);
    expect(ceil(-2.5, 0)).toBe(-2);
    expect(fix(-2.5, 0)).toBe(-2);
    expect(ceil(3.212, 2)).toBe(3.22);
    expect(floor(-4.782, 2)).toBe(-4.79);
  });

  it('numbers: a value that is already an integer comes back unchanged at any count', () => {
    // x * 10^n overflowed to an infinity in the mathjs kernel: ceil(1e300, 15) was Infinity.
    expect(ceil(1e300, 15)).toBe(1e300);
    expect(floor(-Number.MAX_VALUE, 3)).toBe(-Number.MAX_VALUE);
    expect(fix(2 ** 60, 15)).toBe(2 ** 60);
    expect(Number.isNaN(ceil(NaN, 2) as number)).toBe(true);
    expect(floor(Infinity, 2)).toBe(Infinity);
  });

  it('numbers: the decimal count must be an integer from 0 to 15', () => {
    expect(() => ceil(2.5, 1.5)).toThrow(RangeError);
    expect(() => floor(2.5, 16)).toThrow(RangeError);
    expect(() => fix(2.5, -1)).toThrow(RangeError);
    // A NaN count propagates, as in round(0.5, NaN).
    expect(Number.isNaN(ceil(0.5, NaN) as number)).toBe(true);
  });

  it('Fraction: exact', () => {
    const x = new Fraction(-7n, 3n);
    expect((ceil(x, 2) as Fraction).equals(new Fraction(-233n, 100n))).toBe(true);
    expect((floor(x, 2) as Fraction).equals(new Fraction(-117n, 50n))).toBe(true);
    expect((fix(x, bignumber(1)) as Fraction).equals(new Fraction(-23n, 10n))).toBe(true);
  });

  it('BigNumber: exact in decimal', () => {
    const x = bignumber('-2.345');
    expect((ceil(x, 2) as BigNumber).toString()).toBe('-2.34');
    expect((floor(x, bignumber(2)) as BigNumber).toString()).toBe('-2.35');
    expect((fix(x, 2) as BigNumber).toString()).toBe('-2.34');
    expect((floor(bignumber('2.9995'), 3) as BigNumber).toString()).toBe('2.999');
  });

  it('Complex: each part rounds on its own', () => {
    const z = new Complex(-2.345, 2.345);
    const c = ceil(z, 2) as Complex;
    const f = floor(z, bignumber(2)) as Complex;
    const t = fix(z, 2) as Complex;
    expect([c.re, c.im]).toEqual([-2.34, 2.35]);
    expect([f.re, f.im]).toEqual([-2.35, 2.34]);
    expect([t.re, t.im]).toEqual([-2.34, 2.34]);
    const big = ceil(new Complex(1e300, -1e300), 15) as Complex;
    expect([big.re, big.im]).toEqual([1e300, -1e300]);
  });

  it('a unit rounds in the given unit', () => {
    expect(unitValue(floor(unit('2.567 m'), 2, unit('cm')))).toEqual([256.7, 'cm']);
    expect(unitValue(ceil(unit('3.241 cm'), 1, unit('mm')))).toEqual([32.5, 'mm']);
    expect(unitValue(ceil(unit('3.241 cm'), unit('cm')))).toEqual([4, 'cm']);
    expect(unitValue(fix(unit('-3.7 cm'), unit('cm')))).toEqual([-3, 'cm']);
    expect(unitValue(fix(unit('-3.77 cm'), bignumber(1), unit('cm')))).toEqual([-3.7, 'cm']);
    const list = ceil([unit('2.567 m'), unit('3.123 m')], 1, unit('cm')) as unknown[];
    expect(list.map(unitValue)).toEqual([
      [256.7, 'cm'],
      [312.3, 'cm'],
    ]);
  });

  it('collections with a count, and a scalar with a collection of counts', () => {
    expect(ceil([3.21, 3.82, -4.71], 1)).toEqual([3.3, 3.9, -4.7]);
    expect((floor(matrix([3.21, -3.82]), 1) as { toArray(): unknown }).toArray()).toEqual([
      3.2, -3.9,
    ]);
    const s = fix(
      sparse([
        [1.25, 0],
        [0, -2.75],
      ]),
      1
    ) as { toArray(): unknown; storage(): string };
    expect(s.storage()).toBe('sparse');
    expect(s.toArray()).toEqual([
      [1.2, 0],
      [0, -2.7],
    ]);
    expect(ceil(3.21, [1, 2])).toEqual([3.3, 3.21]);
    expect((floor(-3.219, matrix([0, 2])) as { toArray(): unknown }).toArray()).toEqual([
      -4, -3.22,
    ]);
    const bn = ceil([bignumber('1.21')], bignumber(1)) as BigNumber[];
    expect(bn[0].toString()).toBe('1.3');
  });

  it('the elements go through the native rows of the public function', () => {
    // The factory alone gives [Infinity]: its element kernel scales 1e300 by 10^15.
    expect(ceil([1e300], 15)).toEqual([1e300]);
    expect((floor(matrix([-1e300]), 15) as { toArray(): unknown }).toArray()).toEqual([-1e300]);
  });
});

describe('#1860 family B: nthRoot with a collection of roots', () => {
  it('element-wise roots, negative radicands with odd roots, negative roots', () => {
    expect(nthRoot([8, 27], [3, 3])).toEqual([2, 3]);
    expect(nthRoot(-8, [3, 1])).toEqual([-2, -8]);
    expect(nthRoot([-27, 16], [-3, 4])).toEqual([-1 / 3, 2]);
    expect((nthRoot(matrix([4, 9]), matrix([2, 2])) as { toArray(): unknown }).toArray()).toEqual([
      2, 3,
    ]);
    expect((nthRoot(matrix([4, 9]), [2, 2]) as { toArray(): unknown }).toArray()).toEqual([2, 3]);
    const s = nthRoot(
      sparse([
        [4, 0],
        [0, 9],
      ]),
      sparse([
        [2, 3],
        [3, 2],
      ])
    ) as { toArray(): unknown };
    expect(s.toArray()).toEqual([
      [2, 0],
      [0, 3],
    ]);
  });

  it('each root solves r^n = a', () => {
    const radicands = [2, 10, 0.5, 1e10];
    const roots = [2, 3, 5, 7];
    const r = nthRoot(radicands, roots) as number[];
    for (let i = 0; i < r.length; i++) {
      expect(Math.abs(r[i] ** roots[i] - radicands[i]) / radicands[i]).toBeLessThan(
        4e-16 * roots[i]
      );
    }
  });

  it('a zero root, and an even root of a negative radicand, have no value', () => {
    expect(() => nthRoot([8], [0])).toThrow(/Root must be non-zero/);
    expect(() =>
      nthRoot(
        2,
        sparse([
          [1, 0],
          [0, 2],
        ])
      )
    ).toThrow(/Root must be non-zero/);
    expect(() => nthRoot(-16, [4])).toThrow(/odd/);
  });
});

describe('#1860 family C: a unit operand of sign, unaryMinus and unaryPlus', () => {
  it('sign is the sign of the value', () => {
    expect(sign(unit('-2 m'))).toBe(-1);
    expect(sign(unit('3 cm'))).toBe(1);
    expect(sign(unit('0 m'))).toBe(0);
    const big = sign(unit(bignumber(-2), 'm')) as BigNumber;
    expect(big instanceof BigNumber && big.toNumber()).toBe(-1);
  });

  it('unaryMinus negates the value in its unit; unaryPlus copies it', () => {
    const u = unit('2 m');
    expect(unitValue(unaryMinus(u))).toEqual([-2, 'm']);
    expect(unitValue(u)).toEqual([2, 'm']);
    expect(unitValue(unaryMinus(unit('-5 degC')))).toEqual([5, 'degC']);
    const p = unaryPlus(u);
    expect(unitValue(p)).toEqual([2, 'm']);
    expect(p).not.toBe(u);
  });
});

describe('#1860 family E: a matrix to a negative integer power', () => {
  /** The values of a matrix result as a nested array. */
  const values = (m: unknown): number[][] =>
    (Array.isArray(m) ? m : (m as { toArray(): number[][] }).toArray()) as number[][];

  it('A^-1 is the inverse and A^-3 the inverse of A^3 (closed form, det A = -2)', () => {
    expect(values(pow(A, -1))).toEqual([
      [-2, 1],
      [1.5, -0.5],
    ]);
    // A^3 = [[37, 54], [81, 118]], det = -8, so A^-3 = [[118, -54], [-81, 37]] / -8.
    const m3 = values(pow(A, -3));
    const exact = [
      [-14.75, 6.75],
      [10.125, -4.625],
    ];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) expect(m3[i][j]).toBeCloseTo(exact[i][j], 12);
    }
  });

  it('A^-2 * A^2 is the identity, for every matrix kind', () => {
    const B = [
      [4, 7],
      [2, 6],
    ];
    for (const m of [B, matrix(B), sparse(B), DenseMatrix.fromArray(B)]) {
      const product = values(multiply(pow(m, -2), pow(B, 2)));
      expect(product[0][0]).toBeCloseTo(1, 13);
      expect(product[0][1]).toBeCloseTo(0, 13);
      expect(product[1][0]).toBeCloseTo(0, 13);
      expect(product[1][1]).toBeCloseTo(1, 13);
    }
    expect(values(pow(A, bignumber(-1)))).toEqual([
      [-2, 1],
      [1.5, -0.5],
    ]);
  });

  it('a singular matrix has no negative power; a fractional power still throws', () => {
    expect(() =>
      pow(
        [
          [1, 2],
          [2, 4],
        ],
        -1
      )
    ).toThrow();
    expect(() => pow(A, -1.5)).toThrow(/integer/);
    expect(pow([], -1)).toEqual([]);
  });
});

describe('#1860 family F: log with a base, for operands that are not numbers', () => {
  it('Complex operands follow log(x) / log(base)', () => {
    const z = new Complex(2, 1);
    const one = log(z, z) as Complex;
    expect(one.re).toBeCloseTo(1, 15);
    expect(one.im).toBeCloseTo(0, 15);
    const r = log(new Complex(-1, 0), 2) as Complex;
    expect(r.re).toBeCloseTo(0, 15);
    expect(r.im).toBeCloseTo(Math.PI / Math.LN2, 14);
    const three = log(new Complex(8, 0), new Complex(2, 0)) as Complex;
    expect(three.re).toBeCloseTo(3, 14);
  });

  it('a bigint operand gives log(x) / log(base), not a Fraction conversion error', () => {
    expect(Number(log(8n, 2))).toBeCloseTo(3, 14);
    expect(Number(log(8, 2n))).toBeCloseTo(3, 14);
    const z = log(new Complex(-8, 0), 2n) as Complex;
    expect(z.re).toBeCloseTo(3, 14);
    expect(z.im).toBeCloseTo(Math.PI / Math.LN2, 14);
    const exact = log(1024n, 2n) as BigNumber;
    expect(exact.minus(10).abs().lt(new BigNumber('1e-60'))).toBe(true);
  });

  it('a Fraction with a non-Fraction base still asks for an explicit conversion', () => {
    expect(() => log(fraction(8), 2)).toThrow(/Cannot implicitly convert/);
  });
});

describe('#1860 bigint stays bigint in ceil, floor and fix', () => {
  it('returns the bigint itself', () => {
    expect(ceil(2n)).toBe(2n);
    expect(floor(-3n)).toBe(-3n);
    expect(fix(5n)).toBe(5n);
    expect(ceil(2n, 2)).toBe(2n);
    expect(floor(-3n, bignumber(1))).toBe(-3n);
  });
});

describe('#1860 family D: variance and std of separate values that include collections', () => {
  // NumPy `np.var` of complex data is mean(|x - mean(x)|^2), a real number. The values 2+i, 1, 2
  // have mean 5/3 + i/3 and squared distances 5/9 + 5/9 + 2/9 = 4/3, so the sample
  // variance is 2/3, the uncorrected 4/9 and the biased (n + 1) 1/3.
  const z = new Complex(2, 1);

  it('flattens Array and Matrix arguments, as the array form does', () => {
    expect(variance(z, [1, 2]) as number).toBeCloseTo(2 / 3, 15);
    expect(std(z, [1, 2]) as number).toBeCloseTo(Math.sqrt(2 / 3), 15);
    expect(variance([1, 2], [3, 4]) as number).toBeCloseTo(5 / 3, 15);
    expect(variance(1, matrix([2, 3]))).toBe(1);
    expect(std(matrix([1, 2]), [3, 4]) as number).toBeCloseTo(Math.sqrt(5 / 3), 15);
  });

  it('agrees with the array form for every normalization', () => {
    for (const normalization of ['unbiased', 'uncorrected', 'biased'] as const) {
      const flat = variance([z, 1, 2], normalization) as number;
      expect(variance([z, [1, 2]], normalization) as number).toBeCloseTo(flat, 15);
    }
    expect(variance([z, 1, 2]) as number).toBeCloseTo(variance(z, [1, 2]) as number, 15);
    expect(variance([z, 1, 2], 'uncorrected') as number).toBeCloseTo(4 / 9, 15);
    expect(variance([z, 1, 2], 'biased') as number).toBeCloseTo(1 / 3, 15);
  });
});
