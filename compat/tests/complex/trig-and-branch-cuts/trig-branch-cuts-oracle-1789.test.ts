/**
 * #1789: every expected value in this file comes from the mathjs 15.3.0 package
 * (the `mathjs` devDependency). Each case runs the same expression on a mathjs
 * instance and on a compat instance built from the same config, and compares a
 * text form that keeps the result type, the sign of zero, NaN and every digit.
 *
 * Two parts:
 *  - the statements of the 16 mathjs unit tests the issue lists (plus the
 *    `acot` case of its tracking comment), as expressions;
 *  - an adversarial sweep of the 24 trig functions over branch-cut boundaries,
 *    signed zeros, infinities, NaN, Complex and BigNumber arguments, with
 *    `predictable` and `number: 'BigNumber'` on and off.
 */
import { requireMembers, runtimeFunction } from '../../helpers/runtime-surface.js';
import * as reference from 'mathjs';
import { describe, it, expect } from 'vitest';
import * as namedCompat from '../../../src/index.js';
import { create, all } from '../../../src/index.js';

/** The part of a math instance these tests call; one commented cast per library. */
interface MathLike {
  [name: string]: (...args: never[]) => unknown;
}
type Fn = (...args: unknown[]) => unknown;
interface Decimalish {
  isBigNumber: true;
  isZero(): boolean;
  toString(): string;
  constructor: { precision?: number };
}

const call = (math: MathLike, name: string, ...args: unknown[]): unknown =>
  runtimeFunction<Fn>(math[name])(...args);
const constant = (math: MathLike, name: string): unknown => (math as Record<string, unknown>)[name];
const method = (value: unknown, name: string, ...args: unknown[]): unknown =>
  ((value as Record<string, Fn>)[name] as Fn).apply(value, args);

function instances(config: Record<string, unknown>): { oracle: MathLike; compat: MathLike } {
  return {
    // mathjs and compat type `create` differently; the tests only index by name.
    oracle: requireMembers<MathLike>(reference.create(reference.all, config), 'complex'),
    compat: requireMembers<MathLike>(create(all, config), 'complex'),
  };
}

const isDecimal = (v: unknown): v is Decimalish =>
  typeof v === 'object' && v !== null && (v as { isBigNumber?: unknown }).isBigNumber === true;

/** Compare BigNumber magnitude here. The signed-zero cases below compare the sign separately. */
function describeValue(v: unknown): string {
  if (v === null || v === undefined) return String(v);
  if (typeof v === 'number') return `number ${Object.is(v, -0) ? '-0' : String(v)}`;
  if (typeof v === 'boolean' || typeof v === 'string') return `${typeof v} ${String(v)}`;
  if (isDecimal(v)) return `BigNumber ${v.isZero() ? '0' : v.toString()}`;
  if (Array.isArray(v)) return `[${v.map(describeValue).join(', ')}]`;
  const o = v as { re?: unknown; im?: unknown; isComplex?: unknown; toArray?: () => unknown };
  if (o.isComplex === true) return `Complex(${describeValue(o.re)}, ${describeValue(o.im)})`;
  if (typeof o.toArray === 'function') {
    const storage = method(v, 'storage');
    return `Matrix ${String(storage)} ${describeValue(o.toArray())}`;
  }
  return `object ${String(v)}`;
}

function outcome(run: () => unknown): string {
  try {
    return describeValue(run());
  } catch (error) {
    const e = error as Error;
    return `throws ${e.constructor.name}: ${e.message}`;
  }
}

let oracleComparisons = 0;

/** Runs `expr` on both libraries and returns a line when the results differ. */
function compare(
  label: string,
  pair: { oracle: MathLike; compat: MathLike },
  expr: (math: MathLike) => unknown
): string | null {
  oracleComparisons += 1;
  const want = outcome(() => expr(pair.oracle));
  const got = outcome(() => expr(pair.compat));
  return want === got ? null : `${label}: mathjs ${want} | compat ${got}`;
}

type Case = [label: string, expr: (math: MathLike) => unknown];

function expectAllEqual(config: Record<string, unknown>, cases: readonly Case[]): void {
  const pair = instances(config);
  const diffs = cases.map(([label, expr]) => compare(label, pair, expr)).filter((d) => d !== null);
  expect(diffs).toEqual([]);
}

const big = (math: MathLike, v: unknown): unknown => call(math, 'bignumber', v);
const cx = (math: MathLike, ...args: unknown[]): unknown => call(math, 'complex', ...args);
const precisionOf = (v: unknown): unknown => (v as Decimalish).constructor.precision;
/** A child instance, as `bigmath.create({...})` in the mathjs tests. */
const child = (math: MathLike, config: Record<string, unknown>): MathLike =>
  call(math, 'create', config) as MathLike;

describe('signed BigNumber zero', () => {
  it('preserves the scalar sign through coercion and unary trig', () => {
    const pair = instances({ precision: 32 });
    for (const input of [-0, '-0', '-0.0e5']) {
      const cases: Case[] = [
        ['valueOf', (m) => method(big(m, input), 'valueOf')],
        ['toNumber', (m) => method(big(m, input), 'toNumber')],
        ['isNegative', (m) => method(big(m, input), 'isNegative')],
        ['JSON', (m) => JSON.stringify(big(m, input))],
        ...['acot', 'cot', 'coth', 'acsch', 'asech', 'sin'].map((name): Case => [
          name,
          (m) => method(call(m, name, big(m, input)), 'valueOf'),
        ]),
      ];
      expect(cases.map(([label, run]) => compare(label, pair, run)).filter(Boolean)).toEqual([]);
    }
  });

  it('preserves signed quadrants in BigNumber atan2', () => {
    const pair = instances({ precision: 32 });
    const values = [-0, '-0', '0', '-1', '1', '-Infinity', 'Infinity', 'NaN'];
    const differences = [];
    for (const y of values) {
      for (const x of values) {
        differences.push(
          compare(`atan2(${String(y)}, ${String(x)})`, pair, (m) =>
            method(call(m, 'atan2', typeof y === 'string' ? big(m, y) : y, big(m, x)), 'valueOf')
          )
        );
      }
    }
    expect(differences.filter(Boolean)).toEqual([]);
  });

  it('preserves numeric negative zero when constructing a BigNumber directly', () => {
    const pair = instances({});
    expect(
      compare('new BigNumber(-0)', pair, (m) => {
        const Ctor = constant(m, 'BigNumber') as new (value: number) => unknown;
        return method(new Ctor(-0), 'toNumber');
      })
    ).toBeNull();
  });
});

describe('#1789 mathjs 15.3.0 unit-test statements, compared with mathjs', () => {
  it('acsc: boolean, number and complex zero', () => {
    expectAllEqual({}, [
      ['acsc(true)', (m) => call(m, 'acsc', true)],
      ['acsc(false)', (m) => call(m, 'acsc', false)],
      ...[-2, -1, 0, -0, 1, 2, 0.5, -0.5].map((x): Case => [
        `acsc(${Object.is(x, -0) ? '-0' : x})`,
        (m) => call(m, 'acsc', x),
      ]),
      ...['2+3i', '2-3i', '-2+3i', '-2-3i', '1+i', 'i', '1', '0'].map((z): Case => [
        `acsc(complex('${z}'))`,
        (m) => call(m, 'acsc', cx(m, z)),
      ]),
      ['acsc(complex(0, 0))', (m) => call(m, 'acsc', cx(m, 0, 0))],
    ]);
  });

  it('acsc: predictable:true returns a NaN number at 0', () => {
    expectAllEqual({ predictable: true }, [
      ['acsc(0)', (m) => call(m, 'acsc', 0)],
      ['acsc(-0)', (m) => call(m, 'acsc', -0)],
      ['acsc(false)', (m) => call(m, 'acsc', false)],
      ['acsc(0.5)', (m) => call(m, 'acsc', 0.5)],
      ['acsc(2)', (m) => call(m, 'acsc', 2)],
      ['typeof acsc(0)', (m) => typeof call(m, 'acsc', 0)],
    ]);
  });

  it('acsc: BigNumber at precision 20 and 61', () => {
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      ...[-2, -1.71, -1, 1, 1.71, 2, 0.5, -0.5].map((x): Case => [
        `acsc(Big(${x}))`,
        (m) => call(m, 'acsc', big(m, x)),
      ]),
      [
        'precision 61: acsc(1.00000001)',
        (m) => {
          const m61 = child(m, { number: 'BigNumber', precision: 61 });
          return call(m61, 'acsc', big(m61, 1.00000001));
        },
      ],
    ]);
  });

  it('asec: boolean and number', () => {
    expectAllEqual({}, [
      ['asec(true)', (m) => call(m, 'asec', true)],
      ['asec(false)', (m) => call(m, 'asec', false)],
      ...[-2, -1, 0, -0, 1, 2, 0.5, -0.5].map((x): Case => [
        `asec(${Object.is(x, -0) ? '-0' : x})`,
        (m) => call(m, 'asec', x),
      ]),
      ['asec(Big(0.5)) on the default instance', (m) => call(m, 'asec', big(m, 0.5))],
      ['asec(Big(0))', (m) => call(m, 'asec', big(m, 0))],
      ['asec(Big(-0.5))', (m) => call(m, 'asec', big(m, -0.5))],
    ]);
    expectAllEqual({ predictable: true }, [
      ['asec(0.5)', (m) => call(m, 'asec', 0.5)],
      ['asec(0)', (m) => call(m, 'asec', 0)],
      ['asec(false)', (m) => call(m, 'asec', false)],
    ]);
  });

  it('asec: BigNumber at precision 20 and 64', () => {
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      ...[-2, -1, 1, 2].map((x): Case => [`asec(Big(${x}))`, (m) => call(m, 'asec', big(m, x))]),
      ['tau.div(3)', (m) => method(constant(m, 'tau'), 'div', 3)],
      ['pi', (m) => constant(m, 'pi')],
      ['pi.div(3)', (m) => method(constant(m, 'pi'), 'div', 3)],
      [
        'precision 64: asec(3)',
        (m) => {
          const m64 = child(m, { number: 'BigNumber', precision: 64 });
          return call(m64, 'asec', big(m64, 3));
        },
      ],
      [
        "precision 64: asec('3.00000001')",
        (m) => {
          const m64 = child(m, { number: 'BigNumber', precision: 64 });
          return call(m64, 'asec', big(m64, '3.00000001'));
        },
      ],
    ]);
  });

  it('atan: BigNumber, and the inverse of BigNumber tan', () => {
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      ...[-1, -0.5, 0, 0.5, 1, 2, Infinity, -Infinity].map((x): Case => [
        `atan(Big(${x}))`,
        (m) => call(m, 'atan', big(m, x)),
      ]),
      [
        'precision 61: atan(0.9)',
        (m) => {
          const m61 = child(m, { number: 'BigNumber', precision: 61 });
          return call(m61, 'atan', big(m61, 0.9));
        },
      ],
      ...[-1, 0, 0.1, 0.5, 2].map((x): Case => [
        `atan(tan(Big(${x})))`,
        (m) => {
          call(m, 'config', { precision: 20 });
          return call(m, 'atan', call(m, 'tan', big(m, x)));
        },
      ]),
      ['tan(pi.div(2))', (m) => call(m, 'tan', method(constant(m, 'pi'), 'div', 2))],
      [
        'atan(tan(pi.div(2)))',
        (m) => call(m, 'atan', call(m, 'tan', method(constant(m, 'pi'), 'div', 2))),
      ],
    ]);
  });

  it('atan: complex', () => {
    expectAllEqual(
      {},
      ['2+3i', '2-3i', '-2+3i', '-2-3i', 'i', '-i', '1', '1+i', '0', '2i', '-2i'].map((z): Case => [
        `atan(complex('${z}'))`,
        (m) => call(m, 'atan', cx(m, z)),
      ])
    );
  });

  it('atan2: SparseMatrix operands', () => {
    const sparse = (m: MathLike, rows: number[][]): unknown => call(m, 'sparse', rows);
    const a = [
      [1, 2],
      [3, 4],
    ];
    const b = [
      [5, 6],
      [7, 8],
    ];
    expectAllEqual({}, [
      ['sparse, number 2', (m) => call(m, 'atan2', sparse(m, a), 2)],
      ['number 2, sparse', (m) => call(m, 'atan2', 2, sparse(m, a))],
      ['sparse, array', (m) => call(m, 'atan2', sparse(m, a), b)],
      ['array, sparse', (m) => call(m, 'atan2', a, sparse(m, b))],
      ['sparse, dense matrix', (m) => call(m, 'atan2', sparse(m, a), call(m, 'matrix', b))],
      ['dense matrix, sparse', (m) => call(m, 'atan2', call(m, 'matrix', a), sparse(m, b))],
      ['sparse, sparse', (m) => call(m, 'atan2', sparse(m, a), sparse(m, b))],
      ['sparse with zeros, negative scalar', (m) => call(m, 'atan2', sparse(m, [[0, 0]]), -1)],
      ['sparse with zeros, positive scalar', (m) => call(m, 'atan2', sparse(m, [[0, 1]]), 2)],
      ['sparse with zeros, zero scalar', (m) => call(m, 'atan2', sparse(m, [[0, 1]]), 0)],
      ['negative zero scalar', (m) => call(m, 'atan2', sparse(m, [[0, 2]]), -0)],
      ['boolean scalar', (m) => call(m, 'atan2', sparse(m, [[1, 0]]), true)],
      ['boolean scalar first', (m) => call(m, 'atan2', true, sparse(m, [[0, 1]]))],
      ['BigNumber scalar -1', (m) => call(m, 'atan2', sparse(m, a), big(m, -1))],
      ['BigNumber scalar 2', (m) => call(m, 'atan2', sparse(m, [[0, 1]]), big(m, 2))],
      ['BigNumber scalar first', (m) => call(m, 'atan2', big(m, 0), sparse(m, [[0, 1]]))],
      [
        '1x3 sparse, 2x1 sparse (broadcast)',
        (m) => call(m, 'atan2', sparse(m, [[1, 2, 3]]), sparse(m, [[1], [2]])),
      ],
      [
        '1x3 sparse, 2x1 array (broadcast)',
        (m) => call(m, 'atan2', sparse(m, [[1, 2, 3]]), [[1], [2]]),
      ],
      ['2x2 sparse, 1-D array (broadcast)', (m) => call(m, 'atan2', sparse(m, a), [1, 2])],
      ['1-D array, 2x2 sparse (broadcast)', (m) => call(m, 'atan2', [1, -2], sparse(m, a))],
      ['shape mismatch', (m) => call(m, 'atan2', sparse(m, [[1, 2, 3]]), sparse(m, [[1, 2]]))],
      ['shape mismatch with an array', (m) => call(m, 'atan2', sparse(m, [[1, 2, 3]]), [[1, 2]])],
      ['sparse, string scalar', (m) => call(m, 'atan2', sparse(m, [[0, 1]]), '2')],
      ['sparse, bigint scalar', (m) => call(m, 'atan2', sparse(m, [[0, 1]]), 2n)],
      ['negative scalar, sparse with zeros', (m) => call(m, 'atan2', -1, sparse(m, [[0, 1]]))],
      ['zero scalar, sparse with zeros', (m) => call(m, 'atan2', 0, sparse(m, [[0, -1]]))],
      [
        'an entry zero in only one sparse operand',
        (m) =>
          call(
            m,
            'atan2',
            sparse(m, [
              [0, 0, 2],
              [-2, 0, 0],
            ]),
            sparse(m, [
              [-1, 0, 0],
              [0, 0, -1],
            ])
          ),
      ],
      [
        'divided by pi',
        (m) =>
          call(
            m,
            'divide',
            call(
              m,
              'atan2',
              sparse(m, [
                [0, 0, 2],
                [-2, 0, 0],
              ]),
              sparse(m, [
                [-1, 0, 0],
                [0, 0, -1],
              ])
            ),
            constant(m, 'pi')
          ),
      ],
      [
        'array with zeros, sparse',
        (m) =>
          call(
            m,
            'atan2',
            [
              [1, 0],
              [0, 0],
            ],
            sparse(m, [
              [1, -1],
              [0, 1],
            ])
          ),
      ],
    ]);
  });

  it('atan2: invalid arguments throw as in mathjs', () => {
    // A wrong first argument: the whole message equals that of mathjs.
    expectAllEqual({}, [
      ['atan2(1, 2, 3)', (m) => call(m, 'atan2', 1, 2, 3)],
      ['atan2(null)', (m) => call(m, 'atan2', null)],
      ['atan2(undefined)', (m) => call(m, 'atan2', undefined)],
      ['atan2(null, 1)', (m) => call(m, 'atan2', null, 1)],
      ['atan2(undefined, 1)', (m) => call(m, 'atan2', undefined, 1)],
      ['atan2(complex)', (m) => call(m, 'atan2', cx(m, 2, 3))],
      ['atan2(complex, complex)', (m) => call(m, 'atan2', cx(m, 2, 3), cx(m, 1, 2))],
      ['atan2(complex, number)', (m) => call(m, 'atan2', cx(m, 2, 3), 1)],
      ["atan2('a', 1)", (m) => call(m, 'atan2', 'a', 1)],
      ['atan2(fraction, 1)', (m) => call(m, 'atan2', call(m, 'fraction', 1, 2), 1)],
      [
        'atan2(null) error data',
        (m) => {
          try {
            call(m, 'atan2', null);
          } catch (error) {
            return JSON.stringify((error as { data?: unknown }).data);
          }
          return 'no error';
        },
      ],
    ]);
    expectAllEqual({}, [
      ['atan2()', (m) => call(m, 'atan2')],
      ['atan2(1)', (m) => call(m, 'atan2', 1)],
      ['atan2(1, null)', (m) => call(m, 'atan2', 1, null)],
      ['atan2(1, complex)', (m) => call(m, 'atan2', 1, cx(m, 1, 2))],
      ['atan2(sparse, null)', (m) => call(m, 'atan2', call(m, 'sparse', [[1]]), null)],
      [
        'atan2() error data',
        (m) => {
          try {
            call(m, 'atan2');
          } catch (error) {
            return JSON.stringify((error as { data?: unknown }).data);
          }
          return 'no error';
        },
      ],
    ]);
  });

  it('cos: BigNumber, with the class of the operand deciding the precision', () => {
    const pair = {
      a: instances({ number: 'BigNumber', precision: 15 }),
      b: instances({ number: 'BigNumber', precision: 238 }),
      c: instances({ number: 'BigNumber', precision: 16 }),
    };
    const side = (
      which: 'oracle' | 'compat'
    ): { bigmath: MathLike; bigger: MathLike; pi16: unknown } => ({
      bigmath: pair.a[which],
      bigger: pair.b[which],
      pi16: constant(pair.c[which], 'pi'),
    });
    const exprs: [string, (s: ReturnType<typeof side>) => unknown][] = [
      ['cos15(Big238(0))', (s) => call(s.bigmath, 'cos', big(s.bigger, 0))],
      ['cos238(103.64)', (s) => call(s.bigger, 'cos', big(s.bigger, 103.64))],
      ['cos238(-103.64)', (s) => call(s.bigger, 'cos', big(s.bigger, -103.64))],
      ['operand class precision', (s) => precisionOf(big(s.bigger, 103.64))],
      ['result class precision', (s) => precisionOf(call(s.bigger, 'cos', big(s.bigger, 103.64)))],
      ...Array.from({ length: 40 }, (_, i): [string, (s: ReturnType<typeof side>) => unknown] => [
        `cos15(${i - 20})`,
        (s) => call(s.bigmath, 'cos', big(s.bigmath, i - 20)),
      ]),
      ['cos15(pi16/4)', (s) => call(s.bigmath, 'cos', method(s.pi16, 'div', 4))],
      ['cos15(pi16/2)', (s) => call(s.bigmath, 'cos', method(s.pi16, 'div', 2))],
      ['cos15(pi16)', (s) => call(s.bigmath, 'cos', s.pi16)],
      [
        'cos15(3 pi16/2)',
        (s) => call(s.bigmath, 'cos', method(method(s.pi16, 'times', 3), 'div', 2)),
      ],
      ['cos15(2 pi16)', (s) => call(s.bigmath, 'cos', method(s.pi16, 'times', 2))],
      ['cos15(tau)', (s) => call(s.bigmath, 'cos', constant(s.bigmath, 'tau'))],
      [
        'cos15(2 tau)',
        (s) => call(s.bigmath, 'cos', method(constant(s.bigmath, 'tau'), 'times', 2)),
      ],
    ];
    const diffs: string[] = [];
    for (const [label, expr] of exprs) {
      oracleComparisons += 1;
      const want = outcome(() => expr(side('oracle')));
      const got = outcome(() => expr(side('compat')));
      if (want !== got) diffs.push(`${label}: mathjs ${want} | compat ${got}`);
    }
    expect(diffs).toEqual([]);
  });

  it('sin: BigNumber at precision 242 and 15', () => {
    expectAllEqual({ precision: 242 }, [
      ['sin(Big(0))', (m) => call(m, 'sin', big(m, 0))],
      ['sin(Big(103.64))', (m) => call(m, 'sin', big(m, 103.64))],
      ['sin(Big(-103.64))', (m) => call(m, 'sin', big(m, -103.64))],
      ...Array.from({ length: 40 }, (_, i): Case => [
        `precision 15: sin(${i - 20})`,
        (m) => {
          const m2 = child(m, { number: 'BigNumber', precision: 15 });
          return call(m2, 'sin', big(m2, i - 20));
        },
      ]),
      ...(
        [
          ['pi/8', (p) => method(p, 'div', 8)],
          ['pi/4', (p) => method(p, 'div', 4)],
          ['pi/2', (p) => method(p, 'div', 2)],
          ['3pi/4', (p) => method(method(p, 'times', 3), 'div', 4)],
          ['pi', (p) => p],
          ['5pi/4', (p) => method(method(p, 'times', 5), 'div', 4)],
          ['3pi/2', (p) => method(method(p, 'times', 3), 'div', 2)],
          ['7pi/4', (p) => method(method(p, 'times', 7), 'div', 4)],
          ['2pi', (p) => method(p, 'times', 2)],
        ] as [string, (pi: unknown) => unknown][]
      ).map(([label, arg]): Case => [
        `precision 15: sin(${label})`,
        (m) => {
          const m2 = child(m, { number: 'BigNumber', precision: 15 });
          return call(m2, 'sin', arg(constant(m2, 'pi')));
        },
      ]),
      [
        'precision 15: sin(tau)',
        (m) => {
          const m2 = child(m, { number: 'BigNumber', precision: 15 });
          return call(m2, 'sin', constant(m2, 'tau'));
        },
      ],
    ]);
  });

  it('tan: BigNumber at precision 20 with a precision 21 pi', () => {
    const p20 = instances({ precision: 20 });
    const p21 = instances({ number: 'BigNumber', precision: 21 });
    const diffs: string[] = [];
    const check = (label: string, expr: (m: MathLike, pi: unknown) => unknown): void => {
      oracleComparisons += 1;
      const want = outcome(() => expr(p20.oracle, constant(p21.oracle, 'pi')));
      const got = outcome(() => expr(p20.compat, constant(p21.compat, 'pi')));
      if (want !== got) diffs.push(`${label}: mathjs ${want} | compat ${got}`);
    };
    check('tan(Big(0))', (m) => call(m, 'tan', big(m, 0)));
    check('tan(Big(-1))', (m) => call(m, 'tan', big(m, -1)));
    check('tan(pi21/8)', (m, pi) => call(m, 'tan', method(pi, 'div', 8)));
    check('tan(pi21/4)', (m, pi) => call(m, 'tan', method(pi, 'div', 4)));
    check('tan(pi21/2)', (m, pi) => call(m, 'tan', method(pi, 'div', 2)));
    check('tan(pi21)', (m, pi) => call(m, 'tan', pi));
    expect(diffs).toEqual([]);
  });

  it('cot: BigNumber at precision 20', () => {
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      ['cot(Big(0))', (m) => call(m, 'cot', big(m, 0))],
      ['cot(Big(0)) class precision', (m) => precisionOf(call(m, 'cot', big(m, 0)))],
      ['cot(pi/8)', (m) => call(m, 'cot', method(constant(m, 'pi'), 'div', 8))],
      [
        'cot(pi/8) class precision',
        (m) => precisionOf(call(m, 'cot', method(constant(m, 'pi'), 'div', 8))),
      ],
      ['pi class precision', (m) => precisionOf(constant(m, 'pi'))],
      ['cot(pi/2)', (m) => call(m, 'cot', method(constant(m, 'pi'), 'div', 2))],
      ['cot(pi)', (m) => call(m, 'cot', constant(m, 'pi'))],
    ]);
  });

  it('acot: the inverse of BigNumber cot (tracking comment of #1789)', () => {
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      ...[-1, 0, 0.1, 0.5, 2].map((x): Case => [
        `acot(cot(Big(${x})))`,
        (m) => call(m, 'acot', call(m, 'cot', big(m, x))),
      ]),
      [
        'acot(cot(pi/2))',
        (m) => call(m, 'acot', call(m, 'cot', method(constant(m, 'pi'), 'div', 2))),
      ],
      ...[-2, -1, -0.5, 0, 0.5, 1, 2, Infinity, -Infinity].map((x): Case => [
        `acot(Big(${x}))`,
        (m) => call(m, 'acot', big(m, x)),
      ]),
    ]);
  });
});

describe('#1789 BigNumber class precision, compared with mathjs', () => {
  // A method of a BigNumber of a configured instance runs its inner steps at a
  // raised precision. compat reset that precision at every nested method call,
  // so tanh, atanh and acos lost their last digits on such an instance.
  const METHODS = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'asinh'];
  for (const config of [
    {},
    { predictable: true },
    { number: 'BigNumber' },
    { number: 'BigNumber', precision: 20 },
    { precision: 40 },
  ]) {
    it(`BigNumber methods keep their guard digits with config ${JSON.stringify(config)}`, () => {
      const cases: Case[] = [];
      for (const name of [...METHODS, 'atanh']) {
        for (const text of ['0.5', '-0.5', '0.25', '0.9999999', '1e-30']) {
          cases.push([`bignumber('${text}').${name}()`, (m) => method(big(m, text), name)]);
        }
      }
      for (const name of [...METHODS, 'acosh']) {
        cases.push([`bignumber('1').${name}()`, (m) => method(big(m, '1'), name)]);
      }
      for (const name of ['sin', 'cos', 'tan', 'atan', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh']) {
        cases.push([`bignumber('2').${name}()`, (m) => method(big(m, '2'), name)]);
        cases.push([`bignumber('103.64').${name}()`, (m) => method(big(m, '103.64'), name)]);
      }
      expectAllEqual(config, cases);
    });
  }

  it('an assignment to BigNumber.precision changes that class only', () => {
    const setPrecision = (m: MathLike, precision: number): void => {
      (constant(m, 'BigNumber') as { precision: number }).precision = precision;
    };
    expectAllEqual({ number: 'BigNumber', precision: 20 }, [
      [
        'the class precision, the config precision and the results',
        (m) => {
          setPrecision(m, 8);
          const x = big(m, '1.234567890123456789');
          return [
            (constant(m, 'BigNumber') as { precision: number }).precision,
            (call(m, 'config') as { precision: number }).precision,
            ...['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'atan', 'acot', 'tanh', 'coth'].map(
              (name) => call(m, name, x)
            ),
            precisionOf(call(m, 'cos', x)),
          ];
        },
      ],
      [
        'config({ precision }) sets the class precision again',
        (m) => {
          setPrecision(m, 8);
          call(m, 'config', { precision: 12 });
          return [
            (constant(m, 'BigNumber') as { precision: number }).precision,
            call(m, 'cos', big(m, '1.234567890123456789')),
            call(m, 'acsc', big(m, '1.234567890123456789')),
          ];
        },
      ],
    ]);
  });

  it('a large BigNumber argument is reduced as in mathjs', () => {
    expectAllEqual({ number: 'BigNumber' }, [
      ...['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'atan', 'acot', 'asinh', 'acosh'].map(
        (name): Case => [`${name}(bignumber('1e50'))`, (m) => call(m, name, big(m, '1e50'))]
      ),
      ...['atan', 'acot', 'asinh', 'acsch'].map((name): Case => [
        `${name}(bignumber('-1e300'))`,
        (m) => call(m, name, big(m, '-1e300')),
      ]),
      ...['sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch'].flatMap((name): Case[] => [
        [`${name}(bignumber('700'))`, (m) => call(m, name, big(m, '700'))],
        [`${name}(bignumber('-2000.5'))`, (m) => call(m, name, big(m, '-2000.5'))],
      ]),
    ]);
  });

  it('a hyperbolic function of a huge BigNumber returns (mathjs 15.3.0 does not)', () => {
    // decimal.js takes time in proportion to |x| here: mathjs.tanh(bignumber('1e50'))
    // does not return, so no oracle value exists. compat answers with the native
    // BigNumber above DECIMAL_HYPERBOLIC_LIMIT; these are the mathematical limits.
    const math = requireMembers<MathLike>(create(all, { number: 'BigNumber' }), 'complex');
    const at = (name: string, text: string): string => String(call(math, name, big(math, text)));
    for (const text of ['1e50', '1e400', '100001']) {
      expect(at('tanh', text)).toBe('1');
      expect(at('coth', text)).toBe('1');
      expect(at('tanh', `-${text}`)).toBe('-1');
      expect(Number(at('sech', text))).toBe(0);
      expect(Number(at('csch', text))).toBe(0);
    }
    expect(at('sinh', '1e50')).toBe('Infinity');
    expect(at('cosh', '-1e50')).toBe('Infinity');
    expect(at('sinh', '-1e50')).toBe('-Infinity');
  });
});

const FUNCTIONS = [
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'asin',
  'acos',
  'atan',
  'acot',
  'asec',
  'acsc',
  'sinh',
  'cosh',
  'tanh',
  'coth',
  'sech',
  'csch',
  'asinh',
  'acosh',
  'atanh',
  'acoth',
  'asech',
  'acsch',
] as const;

const EPS = Number.EPSILON;
/** Real arguments: the cut end points ±1 and their neighbours, zeros, poles, infinities. */
const REALS = [
  0,
  -0,
  1,
  -1,
  1 + EPS,
  1 - EPS / 2,
  -1 - EPS,
  -1 + EPS / 2,
  1.0000001,
  -1.0000001,
  0.9999999,
  -0.9999999,
  0.5,
  -0.5,
  2,
  -2,
  1e-16,
  -1e-16,
  1e-300,
  5e-324,
  Math.PI / 2,
  -Math.PI / 2,
  Math.PI,
  3,
  -3,
  10,
  -10,
  710,
  -710,
  1e300,
  -1e300,
  Infinity,
  -Infinity,
  NaN,
];
/** Real and imaginary parts of the Complex arguments (every ordered pair is tested). */
const PARTS = [
  0,
  -0,
  1,
  -1,
  0.5,
  -0.5,
  2,
  -2,
  1e-16,
  -1e-16,
  1 + EPS,
  -1 - EPS,
  Infinity,
  -Infinity,
  NaN,
];
/** BigNumber arguments, as the text passed to `bignumber`. */
const BIGS = [
  '0',
  '1',
  '-1',
  '0.5',
  '-0.5',
  '2',
  '-2',
  '1.0000001',
  '-1.0000001',
  '0.9999999',
  '-0.9999999',
  '1e-30',
  '-1e-30',
  '3',
  '-3',
  '1.5707963267948966',
  '103.64',
  'Infinity',
  '-Infinity',
  'NaN',
];

const show = (x: number): string => (Object.is(x, -0) ? '-0' : String(x));

const SWEEP_CONFIGS: Record<string, unknown>[] = [
  {},
  { predictable: true },
  { number: 'BigNumber' },
  { number: 'BigNumber', precision: 20 },
  { number: 'BigNumber', predictable: true },
];

describe('#1789 adversarial trig sweep, compared with mathjs', () => {
  const configurations = SWEEP_CONFIGS.map((config) => ({
    label: JSON.stringify(config),
    pair: instances(config),
  }));
  configurations.push({
    label: 'named exports',
    pair: {
      oracle: requireMembers<MathLike>(reference, 'complex'),
      compat: requireMembers<MathLike>(namedCompat, 'complex'),
    },
  });
  for (const { label, pair } of configurations) {
    describe(label, () => {
      for (const name of FUNCTIONS) {
        it(`${name}: numbers, booleans, Complex and BigNumber`, () => {
          const diffs: string[] = [];
          const check = (label: string, arg: (m: MathLike) => unknown): void => {
            const diff = compare(`${name}(${label})`, pair, (m) => call(m, name, arg(m)));
            if (diff !== null) diffs.push(diff);
          };
          for (const x of REALS) check(show(x), () => x);
          check('true', () => true);
          check('false', () => false);
          for (const re of PARTS) {
            for (const im of PARTS)
              check(`complex(${show(re)}, ${show(im)})`, (m) => cx(m, re, im));
          }
          for (const text of [...BIGS, '-0']) check(`bignumber('${text}')`, (m) => big(m, text));
          expect(diffs).toEqual([]);
        });
      }
    });
  }

  it('ran the oracle comparisons', () => {
    // 6 configurations x 24 functions x (34 reals + 2 booleans + 225 Complex + 20 BigNumber).
    expect(oracleComparisons).toBeGreaterThanOrEqual(6 * 24 * 281);
  });
});
