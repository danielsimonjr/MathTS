/**
 * Targeted branch coverage to hold compat line floor >= 95% (Bun 1.4.2 lcov).
 */
import { describe, it, expect } from 'vitest';
import Decimal from 'decimal.js';
import { create, all } from '../src/index.js';
import { bignumber as shimBignumber } from '../src/shims.js';
import {
  remapPublicScalarFnName,
  withMatrixMapHintOnUnary,
  withPublicFactoryScalar,
} from '../src/mathjs-parity-errors.js';
import { setCompatSparseBignumberFactory } from '../src/compat-sparse-matrix.js';
import { compareMathjsFractionSign } from '../src/mathjs-parity-g06.js';
import { withCompatLogBigNumberDecimalJs } from '../src/compat-log-bignumber.js';
import {
  createFactoryScalar1787Wrapper,
  withFractionLogParity,
  withMathjsNormZeroInfinity,
  operandsUseDecimalJs,
} from '../src/mathjs-parity-1787-arithmetic.js';

type UnaryLike = (...args: never[]) => unknown;
import { factoryAddScalar1787 } from '../src/compat-shim-factory-scalars.js';

describe('coverage push — matrix model, sparse, shims, parity (#1785)', () => {
  it('hits compare fraction sign, nested matrix data, subset arity, and empty map', () => {
    const math = create(all);
    expect(compareMathjsFractionSign(math.fraction(1, 2), math.fraction(2, 3))).toBeLessThan(0);
    expect(math.compare(math.fraction(1, 2), math.fraction(2, 3))).toBeDefined();
    expect(math.compare(1, 2)).toBe(-1);
    const nested = math.matrix(math.matrix([1, 2, 3]));
    expect(nested.size()).toEqual([3]);
    const DenseCtor = math.DenseMatrix as new (data: unknown) => { toArray(): unknown };
    const fromMatrix = new DenseCtor(math.matrix([[1, 2]]));
    expect(fromMatrix.toArray()).toEqual([[1, 2]]);
    const empty = math.matrix([]);
    // mathjs 15.3.0 never calls the callback of an empty matrix, so a value that is not a
    // function does not throw there (pinned against mathjs in
    // matrix-map-callback-errors-1785.test.ts); on a matrix with elements it is a TypeError.
    const mappedEmpty = (empty as { map: (cb: unknown) => { toArray(): unknown } }).map('not-a-fn');
    expect(mappedEmpty.toArray()).toEqual([]);
    expect(() => (math.matrix([1]) as { map: (cb: unknown) => unknown }).map('not-a-fn')).toThrow(
      /^fastCallbackFn is not a function$/
    );
    for (const _ of empty as unknown as Iterable<unknown>) {
      void _;
    }
  });

  it('sparse bigint datatype, column shrink on resize, and linalg shim dense paths', () => {
    const math = create(all);
    const sparse = math.sparse as (data: unknown, datatype?: string) => unknown;
    const s = sparse(
      [
        [1, 0, 0],
        [0, 2, 0],
        [0, 0, 3],
      ],
      'number'
    ) as unknown as {
      _datatype?: string;
      _size: number[];
      resize: (size: number[], def?: unknown) => void;
      get: (r: number, c: number) => unknown;
    };
    s._datatype = 'bigint';
    s.resize([3, 1], 0);
    expect(s._size).toEqual([3, 1]);
    expect(s.get(0, 0)).toBeDefined();
    expect(
      math.usolve(
        math.sparse([
          [1, 0],
          [0, 1],
        ]),
        math.matrix([[2], [3]])
      )
    ).toBeDefined();
    const sp = math.sparse([
      [1, 0],
      [0, 2],
    ]) as { subset: (...a: unknown[]) => unknown };
    expect(() => sp.subset(math.index(0, 0), 1, 0, 9)).toThrow(/Wrong number of arguments/);
  });

  it('parity error adapters: range map hint, scalar guards, and ctor fallbacks', () => {
    const math = create(all);
    const square = withMatrixMapHintOnUnary('square', () => 0);
    expect(() => square(math.range(0, 2))).toThrow(/map\(/);
    const throwsTyped = (..._args: unknown[]) => {
      throw new TypeError('addScalar: unexpected type Matrix at index 0');
    };
    const add = withPublicFactoryScalar('add', 'addScalar', throwsTyped);
    expect(() => add(math.matrix([1]), 1)).toThrow(/function add/);
    const syntaxBn = (..._args: unknown[]) => {
      throw new SyntaxError('BigNumber cannot parse value');
    };
    const add2 = withPublicFactoryScalar('add', 'addScalar', syntaxBn);
    expect(() => add2('not-a-number', 1)).toThrow(/Cannot convert/);
    const u = math.unit('5 cm');
    expect(() => math.add(u, 3)).toThrow(/expected: Unit/);
    expect(remapPublicScalarFnName('function addScalar', 'addScalar', 'add')).toContain('add');
    const bn = create(all, { number: 'BigNumber' });
    setCompatSparseBignumberFactory((value) => bn.bignumber(value as number));
    const sp = bn.sparse([
      [bn.bignumber(1), -0],
      [0, bn.bignumber(2)],
    ]);
    const grid = sp.valueOf() as unknown[][];
    expect(bn.isBigNumber(grid[0][0])).toBe(true);
    expect(grid[0][1]).toBeDefined();
  });

  it('instance evaluate batch, bignumber arity, parser subset guard, and compile matrix', () => {
    const math = create(all);
    expect(math.evaluate(['1+1', '2+2'])).toEqual([2, 4]);
    const bignumber = math.bignumber as (...args: unknown[]) => unknown;
    expect(() => bignumber(1, 2)).toThrow(/Too many arguments/);
    const parser = math.parser();
    parser.set('bad', { isIndex: true });
    expect(() => parser.evaluate('subset([1,2,3], bad)')).toThrow(/expected: Index/);
    const compiled = math.compile(
      math.matrix([
        ['1+1', '2+2'],
        ['3+3', '4+4'],
      ])
    );
    expect(compiled).toBeDefined();
    expect(math.matrixFromRows([[1, 2]], [[3, 4]])).toBeDefined();
    expect(math.matrixFromFunction([2, 2], ([i, j]: number[]) => i + j)).toBeDefined();
    const scoped = math.parser();
    scoped.set('M', math.matrix([1, 2, 3]));
    expect(scoped.evaluate('mean(M)')).toBe(2);
    expect(scoped.evaluate('quantileSeq(M, 0.5)')).toBe(2);
    expect(math.mode([1, 1, 2, 3])).toBeDefined();
    expect(math.kron(math.matrix([1, 2]), math.matrix([0, 1]))).toBeDefined();
  });

  it('shims bignumber arity, sparse linalg, and statistics flatten branches', () => {
    const math = create(all);
    const bignumberShim = shimBignumber as (...args: unknown[]) => unknown;
    expect(() => bignumberShim(1, 2)).toThrow(/Too many arguments/);
    expect(
      math.mad([math.fraction(1, 10), math.fraction(2, 10), math.fraction(9, 10)])
    ).toBeDefined();
    expect(math.add(math.complex(1, 1), math.matrix([1]))).toBeDefined();
    expect(math.evaluate('schur([1,2;3,4])')).toBeDefined();
    expect(math.max(math.matrix([4]), 0)).toBe(4);
    expect(() =>
      math.qr(
        math.sparse([
          [1, 0],
          [0, 1],
        ])
      )
    ).toThrow(/sparse/);
    expect(
      math.lusolve(
        math.sparse([
          [2, 0],
          [0, 3],
        ]),
        math.matrix([[1], [2]])
      )
    ).toBeDefined();
  });

  it('#1787 arithmetic dispatch branches (decimal.js, factory scalars, log guards)', () => {
    const math = create(all);
    const baseLog: UnaryLike = (x) => math.log(x);
    const log = withFractionLogParity(baseLog);
    expect(() => log(math.fraction(1, 3))).toThrow(
      /Cannot implicitly convert a Fraction to BigNumber/
    );
    const logPositive = math.log as (x: unknown) => unknown;
    const guarded = withCompatLogBigNumberDecimalJs((...args: unknown[]) => logPositive(args[0]));
    expect(guarded(math.bignumber(4))).toBeDefined();
    expect(guarded(math.bignumber(-2))).toBeDefined();
    const baseNorm = (...args: unknown[]) => math.norm(...args);
    const norm = withMathjsNormZeroInfinity(baseNorm);
    expect(norm([1, 2], 0)).toBe(Number.POSITIVE_INFINITY);
    expect(operandsUseDecimalJs([Decimal(1), 2])).toBe(true);
    const addThrough = (...args: unknown[]) => factoryAddScalar1787(...args);
    const wrapped = createFactoryScalar1787Wrapper(
      'add',
      addThrough,
      () => null,
      (args) => args,
      () => null
    );
    expect(wrapped(1, 2)).toBe(3);
    const mathBn = create(all, { number: 'BigNumber' });
    expect(String(mathBn.subtractScalar(Decimal(0.3), mathBn.bignumber(0.1)))).toBe('0.2');
    expect(math.and(5, 3)).toBe(true);
    expect(math.or(4, 1)).toBeDefined();
    expect(math.xor(6, 3)).toBeDefined();
    expect(math.not(4)).toBeDefined();
  });

  it('BigNumber unary shim fast path and matrix mode helpers', () => {
    const bn = create(all, { number: 'BigNumber' });
    expect(bn.sqrt(bn.bignumber(9)).valueOf()).toBe('3');
    expect(bn.unaryPlus(bn.bignumber(-3)).valueOf()).toBe('-3');
    const parser = bn.parser();
    parser.set('x', 4);
    expect(parser.evaluate('x')).toBe(4);
  });
});

describe('coverage push — geometry distance and intersect (#1792)', () => {
  it('exercises evaluate and mixed-type distance branches', () => {
    const math = create(all);
    expect(math.evaluate('distance([3, 5], [10, 1])')).toBeCloseTo(8.062257748298549, 12);
    expect(math.evaluate('distance([1, 2, 3], [-2, -3, -4])')).toBeCloseTo(9.110433579144299, 12);
    expect(
      math.evaluate('distance({pointOneX: 0, pointOneY: 0}, {pointTwoX: 10, pointTwoY: 10})')
    ).toBeCloseTo(14.142135623730951, 12);
    expect(math.evaluate('distance([[0,2],[-2,0],[0,2]])')).toEqual([
      2.8284271247461903, 0, 2.8284271247461903,
    ]);
    expect(
      (
        math.evaluate('intersect([0, 0], [10, 10], [10, 0], [0, 10])') as {
          valueOf(): unknown;
        }
      ).valueOf()
    ).toEqual([5, 5]);
    expect(
      math.evaluate(
        'distance({pointX: 1, pointY: 4}, {lineOnePtX: 6, lineOnePtY: 3}, {lineTwoPtX: 2, lineTwoPtY: 8})'
      )
    ).toBeCloseTo(3.2796489996607274, 12);
    expect(math.distance(math.matrix([-1, 8]), [5, 10])).toBe(6.324555320336759);
    expect(
      math.distance(
        { pointX: 1, pointY: 4 },
        { lineOnePtX: 6, lineOnePtY: 3 },
        { lineTwoPtX: 2, lineTwoPtY: 8 }
      )
    ).toBe(3.2796489996607274);
  });
});

describe('coverage push — symbolic algebra (#1790)', () => {
  it('exercises simplify, resolve, derivative, and BigNumber evaluate coercion', () => {
    const math = create(all);
    const str = (value: unknown) => (value as { toString: () => string }).toString();
    expect(str(math.simplify('3 + 2 / 4'))).toBe('7 / 2');
    expect(str(math.simplify('null', ['null -> 1']))).toBe('1');
    expect(str(math.simplifyCore('x+0'))).toBe('x');
    expect(str(math.resolve('x + y', { x: 1, y: 2 }))).toBe('1 + 2');
    expect(str(math.resolve('x + y', new Map([['x', 3]])))).toBe('3 + y');
    expect(str(math.derivative('x^2', 'x'))).toBe('2 * x');
    expect(str(math.derivative('acoth(x)', 'x'))).toBe('1 / (1 - x ^ 2)');
    expect(str(math.simplify('(x+1)^2'))).toBe('(x + 1) ^ 2');
    expect(str(math.derivative('sin(x)', 'x'))).toBe('cos(x)');
    expect(str(math.derivative('x^3', 'x'))).toBe('3 * x ^ 2');

    const bn = create(all, { number: 'BigNumber', precision: 64 });
    const node = bn.simplify('111111111111111111 + 111111111111111111') as {
      evaluate: () => { constructor: unknown };
    };
    const ref = bn.evaluate('222222222222222222') as { constructor: unknown };
    expect(node.evaluate().constructor).toBe(ref.constructor);
    expect((bn.simplify('2 + 3') as { evaluate: () => unknown }).evaluate()).toBeDefined();

    const big = create(all, { number: 'bigint' });
    expect(
      (big.simplify('70000000000000000123 + 1') as { evaluate: () => unknown }).evaluate()
    ).toBe(70000000000000000124n);

    const rows = math.resolve([math.parse('x+y'), 'z'], { x: 1, y: 2, z: 9 }) as {
      toString: () => string;
    }[];
    expect(rows.map((n) => n.toString())).toEqual(['1 + 2', '9']);
  });

  it('simplifyConstant, array nodes, and scoped overloads', () => {
    const math = create(all);
    const str = (value: unknown) => (value as { toString: () => string }).toString();
    const simpConst = math.simplifyConstant as (expr: unknown) => { toString: () => string };
    expect(str(simpConst('2 + 2'))).toBe('4');
    expect(str(simpConst('[1, 2 + 2]'))).toBe('[1, 4]');
    expect(str(math.simplify('[1+1, 2+2]'))).toBe('[2, 4]');
    expect(str(math.simplify('(x+y)^2'))).toBeDefined();
    expect(str(math.simplify('x/1', {}, { exactFractions: true }))).toBeDefined();
    const frac = create(all, { number: 'Fraction' });
    expect(str(frac.simplify('1/3+1/3'))).toBe('2 / 3');
    expect(str(frac.simplify('2/4'))).toBe('1 / 2');
    expect(str(math.simplifyCore('(x+y)+z'))).toBe('x + y + z');
    expect(str(math.simplifyCore('z+z'))).toBe('z + z');
    expect(str(math.resolve(math.matrix(['x', 'y']), { x: 3, y: 4 }))).toBeDefined();

    const simplify = math.simplify as typeof math.simplify & { rules: unknown[] };
    for (const rule of simplify.rules.slice(0, 40)) {
      simplify(math.parse('x + y + x'), [rule]);
    }
    for (const expr of ['[1, 2+x]', '{a: 1+1}', '(-x)+y', 'A[1]']) {
      simplify(math.parse(expr));
    }
    expect(str(math.derivative('tan(x)', 'x'))).toBe('sec(x) ^ 2');
    expect(str(math.resolve('x+y+z', { x: 1, y: 2, z: 3 }))).toBe('1 + 2 + 3');
  });
});
