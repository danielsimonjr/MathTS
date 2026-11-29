/**
 * #1787: the arithmetic and bitwise functions dispatch as in mathjs 15.3.0.
 *
 * The oracle is the real `mathjs` package, called at run time. The sweep of
 * `arithmetic-bitwise-sweep.ts` calls each of the 45 functions with every single
 * operand and every ordered pair of operands, on eight configs (`number` in number,
 * BigNumber, bigint, Fraction; `predictable` off and on), and compares the type and
 * the exact value of the result, or the constructor, `name`, `message` and own data
 * of the error.
 */
import { describe, it, expect } from 'vitest';
import { create as createMathjs, all as mathjsAll } from 'mathjs';
import { create, all } from '../../src/index.js';
import {
  OPERANDS,
  SWEEP_CONFIGS,
  SWEEP_FUNCTIONS,
  describeOutcome,
  runSweep,
  sweepCases,
  type Mismatch,
  type SweepCase,
  type SweepConfig,
  type SweepLib,
} from './arithmetic-bitwise-sweep.js';

function pair(config: Partial<SweepConfig> = {}): { mathjs: SweepLib; compat: SweepLib } {
  return {
    mathjs: createMathjs(mathjsAll, config) as unknown as SweepLib,
    compat: create(all, config) as unknown as SweepLib,
  };
}

const CASES_PER_CONFIG = SWEEP_FUNCTIONS.length * (OPERANDS.length + OPERANDS.length ** 2);

/**
 * The one difference that the sweep still finds. `gcd` of a matrix with two
 * dimensions throws the mathjs `ArgumentsError` with the mathjs message and the
 * mathjs `fn`, `count`, `min` and `max`. The class is the ArgumentsError of the
 * MathTS error framework, which also has the own properties `name` and
 * `isArgumentsError` and is its own `constructor`; in mathjs those two are on the
 * prototype and `constructor` is `Error`. The shape of the error classes is the
 * subject of the error-class issues (#1773, #1799), not of the dispatch.
 */
const ARGUMENTS_ERROR_SHAPE = new Set([
  'gcd([[6,4],[1,3]])',
  'gcd(dense([[6,4],[1,3]]))',
  'gcd(sparse([[6,0],[1,3]]))',
]);

function call(mismatch: Mismatch): string {
  return mismatch.label.replace(/^\[[^\]]*\] /, '');
}

describe('#1787 arithmetic and bitwise dispatch sweep against mathjs 15.3.0', () => {
  it('covers 45 functions, 18 operands of 12 types and 8 configs: 123,120 cases', () => {
    expect(SWEEP_FUNCTIONS).toHaveLength(45);
    expect(new Set(OPERANDS.map((operand) => operand.type)).size).toBe(12);
    expect(SWEEP_CONFIGS).toHaveLength(8);
    expect(sweepCases()).toHaveLength(CASES_PER_CONFIG);
    expect(CASES_PER_CONFIG * SWEEP_CONFIGS.length).toBe(123_120);
  });

  it.each(SWEEP_CONFIGS)(
    'number: $number, predictable: $predictable — every case matches',
    (config) => {
      const { mathjs, compat } = pair(config);
      const { total, mismatches } = runSweep(config, mathjs, compat);
      expect(total).toBe(CASES_PER_CONFIG);
      const shape = mismatches.filter((mismatch) => ARGUMENTS_ERROR_SHAPE.has(call(mismatch)));
      const other = mismatches.filter((mismatch) => !ARGUMENTS_ERROR_SHAPE.has(call(mismatch)));
      expect(other).toEqual([]);
      // The three known cases differ in the class shape only: when the class gets the
      // mathjs shape they match, and this count must then go to zero.
      expect(shape.map(call).sort()).toEqual([...ARGUMENTS_ERROR_SHAPE].sort());
      for (const mismatch of shape) {
        const sameMessage = (text: string): string =>
          text.slice(text.indexOf('message='), text.indexOf(' data='));
        expect(sameMessage(mismatch.compat)).toBe(sameMessage(mismatch.mathjs));
      }
    },
    240_000
  );
});

describe('#1787 signature tables', () => {
  it.each(SWEEP_FUNCTIONS.map((name) => [name]))(
    '%s has the signatures of mathjs 15.3.0, in the same order',
    (name) => {
      const { mathjs, compat } = pair();
      const signatures = (lib: SweepLib): string[] =>
        Object.keys((lib[name] as { signatures: Record<string, unknown> }).signatures);
      expect(signatures(compat)).toEqual(signatures(mathjs));
    }
  );

  it('keeps the typed surface: name, signatures and isTypedFunction', () => {
    const { compat } = pair();
    const typed = compat.typed as { isTypedFunction(value: unknown): boolean };
    for (const name of SWEEP_FUNCTIONS) {
      const fn = compat[name] as { name: string };
      expect(fn.name).toBe(name);
      expect(typed.isTypedFunction(fn)).toBe(true);
    }
  });
});

/** One named call on both libraries; equal outcomes, compared as in the sweep. */
function expectSame(
  label: string,
  fn: string,
  operands: (L: SweepLib) => unknown[],
  config: Partial<SweepConfig> = {}
): void {
  const { mathjs, compat } = pair(config);
  const sweepCase = (L: SweepLib): SweepCase => ({
    fn,
    operands: operands(L).map((value) => ({ type: '', label: '', make: () => value })),
  });
  expect(describeOutcome(compat, sweepCase(compat)), label).toBe(
    describeOutcome(mathjs, sweepCase(mathjs))
  );
}

describe('#1787 scalar dispatch gaps', () => {
  it('subtract(Fraction, BigNumber) throws the conversion error', () => {
    expectSame('subtract', 'subtract', (L) => [L.fraction(1, 3), L.bignumber(2)]);
  });

  it('addScalar(Fraction, number) and subtract(Fraction, bigint) return a Fraction', () => {
    expectSame('addScalar', 'addScalar', (L) => [L.fraction(1, 3), 2]);
    expectSame('subtract', 'subtract', (L) => [L.fraction(1, 3), 2n]);
  });

  it('an Array with a Matrix element gives the mathjs error or result', () => {
    expectSame('scalar', 'subtract', (L) => [[L.matrix([1, 2])], 1]);
    // The DimensionError has the mathjs name, message and data. Its class is the one of
    // the MathTS error framework, whose shape is the subject of #1773 and #1799.
    const thrown = (L: SweepLib): Record<string, unknown> => {
      try {
        (L.subtract as (a: unknown, b: unknown) => unknown)([1, L.matrix([1, 2])], [1, 2]);
      } catch (error) {
        const e = error as Record<string, unknown>;
        return {
          name: e.name,
          message: e.message,
          actual: e.actual,
          expected: e.expected,
          relation: e.relation,
          isRangeError: error instanceof RangeError,
        };
      }
      return { returned: true };
    };
    const { mathjs, compat } = pair();
    expect(thrown(compat)).toEqual(thrown(mathjs));
    expect(thrown(compat).name).toBe('DimensionError');
  });

  it('bigint elements of an Array keep the type that mathjs gives them', () => {
    expectSame('subtract bigint', 'subtract', () => [[1n, 2n], 1n]);
    expectSame('subtract number', 'subtract', () => [
      [1n, 2n],
      [1, 2],
    ]);
    expectSame('multiply bigint', 'multiply', () => [[1n, 2n], 2n]);
    expectSame('multiply number', 'multiply', () => [[1n, 2n], 2]);
    expectSame('matrix product', 'multiply', () => [[[1n, 2n]], [[3n], [4n]]]);
    expectSame('add number', 'add', () => [[1n, 2n], 2]);
  });

  it('gcd of a vector in an Array is the gcd of its entries', () => {
    expectSame('gcd', 'gcd', () => [[15, 25]]);
  });

  it('a BigNumber shift by an infinite count is NaN when both operands are infinite', () => {
    const big = { number: 'BigNumber' } as const;
    expectSame(
      '-inf << inf',
      'leftShift',
      (L) => [L.bignumber(-Infinity), L.bignumber(Infinity)],
      big
    );
    expectSame('-inf << Infinity', 'leftShift', (L) => [L.bignumber(-Infinity), Infinity], big);
    expectSame(
      'inf << inf',
      'leftShift',
      (L) => [L.bignumber(Infinity), L.bignumber(Infinity)],
      big
    );
  });
});

describe('#1787 BigNumber digits under a config of the instance', () => {
  it.each([{}, { predictable: true }, { number: 'BigNumber' as const }])(
    'ln, log2, expm1 and pow keep their guard digits with config %o',
    (config) => {
      expectSame('log', 'log', (L) => [L.bignumber('2.5')], config);
      expectSame('log2', 'log2', (L) => [L.bignumber(6)], config);
      expectSame('expm1', 'expm1', (L) => [L.bignumber('2.5')], config);
      expectSame('pow', 'pow', (L) => [L.bignumber(6), L.bignumber('2.5')], config);
      expectSame('unit pow', 'pow', (L) => [L.unit(5, 'cm'), L.bignumber('2.5')], config);
      expectSame('nthRoot', 'nthRoot', (L) => [L.bignumber('2.5'), L.bignumber('-2.5')], config);
    }
  );

  it('a BigNumber method of an instance with a custom config has the decimal.js digits', () => {
    const { mathjs, compat } = pair({ predictable: true });
    const ln = (L: SweepLib): string => String((L.bignumber('2.5') as { ln(): unknown }).ln());
    expect(ln(compat)).toBe(ln(mathjs));
  });
});

describe('#1787 typed errors of the functions outside the sweep', () => {
  it('a string that is an identifier is reported as identifier | string', () => {
    expectSame('cross', 'cross', () => ['a', 'b']);
    expectSame('sin', 'sin', () => [null]);
    expectSame('gamma', 'gamma', () => [null]);
  });

  it('the expected types of a scalar function come in the mathjs order', () => {
    expectSame('sin(null)', 'sin', () => [null]);
    expectSame('gamma(undefined)', 'gamma', () => [undefined]);
    expectSame('cos of a Date', 'cos', () => [new Date(0)]);
  });
});

describe('#1787 the dispatch functions follow the instance', () => {
  it('a config change after the first call changes the results as in mathjs', () => {
    const { mathjs, compat } = pair();
    const outcomes = (L: SweepLib): string[] => {
      const run = (fn: string, ...values: unknown[]): string =>
        describeOutcome(L, {
          fn,
          operands: values.map((value) => ({ type: '', label: '', make: () => value })),
        });
      const before = [run('sqrt', -4), run('log', -1), run('pow', -8, 1 / 3), run('add', '2', 3)];
      (L.config as (options: Record<string, unknown>) => unknown)({
        predictable: true,
        number: 'BigNumber',
      });
      const after = [run('sqrt', -4), run('log', -1), run('pow', -8, 1 / 3), run('add', '2', 3)];
      return [...before, ...after];
    };
    const expected = outcomes(mathjs);
    expect(outcomes(compat)).toEqual(expected);
    expect(expected[0]).not.toBe(expected[4]);
  });

  it('a function that the caller imports with override replaces the dispatch function', () => {
    const { compat } = pair();
    (compat.import as (functions: Record<string, unknown>, options: { override: boolean }) => void)(
      { add: () => 'mine' },
      { override: true }
    );
    expect((compat.add as (a: number, b: number) => unknown)(1, 2)).toBe('mine');
  });

  it('results carry the BigNumber and matrix classes of the instance', () => {
    const { compat } = pair({ number: 'BigNumber' });
    const BigNumber = compat.BigNumber as new (value: number) => object;
    const DenseMatrix = compat.DenseMatrix as new (data: unknown) => object;
    const call = (name: string, ...args: unknown[]): unknown =>
      (compat[name] as (...values: unknown[]) => unknown)(...args);
    expect(call('add', new BigNumber(1), 2)).toBeInstanceOf(BigNumber);
    expect(call('pow', new BigNumber(2), new BigNumber(0.5))).toBeInstanceOf(BigNumber);
    expect(call('multiply', compat.matrix([[1, 2]]), 2)).toBeInstanceOf(DenseMatrix);
    const unit = call('pow', compat.unit(5, 'cm'), new BigNumber(2)) as { value: unknown };
    expect(unit.value).toBeInstanceOf(BigNumber);
  });
});

describe('#1787 complex.js arithmetic on the Complex class', () => {
  it('the imaginary unit constant has the arithmetic of the instance', () => {
    expectSame('i * Infinity', 'multiply', (L) => [L.i, Infinity]);
    expectSame('i / 0', 'divide', (L) => [L.i, 0]);
  });
});
