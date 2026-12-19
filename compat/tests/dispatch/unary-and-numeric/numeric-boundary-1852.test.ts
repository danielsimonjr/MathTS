import { members } from '../../parity/runtime.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Math = typeof mathjs & {
  SparseMatrix: new (values: number[][]) => mathjs.Matrix;
  config(): mathjs.ConfigOptions;
};
type Probe = (math: Math) => unknown;

const probes: Record<string, Probe> = {
  'scaled complex division': (m) =>
    m.divide(-2.082030915845888, m.complex(-0.004760055080422427, 0.0013852111737604922)),
  'logarithm with a zero base': (m) => m.log(-4, 0),
  'BigNumber logical and': (m) => Reflect.apply(m.and, m, [m.bignumber(0), true]),
  'BigNumber logical or': (m) => Reflect.apply(m.or, m, [m.bignumber(0), true]),
  'BigNumber logical xor': (m) => Reflect.apply(m.xor, m, [m.bignumber(0), true]),
  'BigNumber equality with a boolean': (m) => Reflect.apply(m.equal, m, [m.bignumber(0), true]),
  'fraction multiplied by a number': (m) => m.multiply(m.fraction(1, 3), 2.5),
  'complex conversion from a fraction': (m) => Reflect.apply(m.complex, m, [m.fraction(1, 3)]),
  'infinity multiplied by i': (m) => m.multiply(Infinity, m.i),
  'factorial of a fraction': (m) => Reflect.apply(m.factorial, m, [m.fraction(1, 3)]),
  'bitwise complement of a fraction': (m) => Reflect.apply(m.bitNot, m, [m.fraction(1, 3)]),
  'hypot with infinity and NaN': (m) => m.hypot(Infinity, NaN),
  'power of an empty array': (m) => m.pow([], 2),
  'sparse construction near zero': (m) => new m.SparseMatrix([[6e-17, 2, 0]]),
  'sparse map datatype': (m) => m.map(m.sparse([[0, 1]], 'number'), (value: number) => value),
  'BigNumber quantile dimension': (m) =>
    m.evaluate('quantileSeq([1, 2], 0.5, false, bignumber(1))'),
  'configuration keys and defaults': (m) => Reflect.apply(m.config, m, []),
  'evaluate rejects an extra option argument': (m) =>
    Reflect.apply(m.evaluate, m, ['2+3', {}, { safe: true }]),
  'compile rejects an extra option argument': (m) => Reflect.apply(m.compile, m, ['2+3', {}]),
};

function outcome(math: Math, probe: Probe): unknown {
  try {
    const value = probe(math);
    const serialized = JSON.stringify(value, (_, entry: unknown) => {
      if (typeof entry === 'number' && (!Number.isFinite(entry) || Object.is(entry, -0))) {
        return { number: Object.is(entry, -0) ? '-0' : String(entry) };
      }
      return entry;
    });
    return { value: serialized === undefined ? undefined : JSON.parse(serialized) };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { error: error.name, message: error.message };
  }
}

function compare(actual: Math, expected: Math): void {
  for (const [name, probe] of Object.entries(probes)) {
    expect(outcome(actual, probe), name).toStrictEqual(outcome(expected, probe));
  }
}

it('matches the named MathJS boundary cases tracked in rows 1–11 of #1852', () => {
  compare(members(compat, 'bignumber') as Math, mathjs as Math);
});

const configs = (['number', 'BigNumber', 'Fraction'] as const).flatMap((number) =>
  (['Matrix', 'Array'] as const).map((matrix) => ({ number, matrix }))
);

it.each(configs)('matches #1852 boundary cases with $number and $matrix', (config) => {
  compare(
    members(compat.create(compat.all, config), 'bignumber') as Math,
    members(mathjs.create(mathjs.all, config), 'bignumber') as Math
  );
});
