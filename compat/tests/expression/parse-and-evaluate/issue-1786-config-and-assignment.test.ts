/**
 * #1786 follow-ups found while finishing the parser / evaluate parity, each compared with
 * the real mathjs 15.3.0 package at run time, on a `create(all)` instance and, where the
 * call exists there, on the named exports:
 *
 * - under `number: 'Fraction'` a number or string result stays one (`SQRT2`, `2^0.5`,
 *   `"abc"`), and a literal is read by the instance `fraction` (`1e3` is refused);
 * - `sqrt` keeps its typed surface, so `map(M, sqrt)` reads its arity as mathjs does, and
 *   `sqrt(-1)` is a new Complex each call;
 * - `number(value, unit)` inside an expression passes both arguments;
 * - `format` has the typed signatures of mathjs, so `map(M, format)` in an expression
 *   formats each value;
 * - an assignment at a negative zero-based index (`y[0] = 1`) throws the IndexError of
 *   mathjs, with the bound of the axis for a scalar index and none otherwise.
 */
import { requireMembers, runtimeRecord } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../../src/index.js';

interface Lib {
  evaluate(expr: string, scope?: object): unknown;
  typeOf(value: unknown): string;
  format(value: unknown): string;
  sqrt(value: unknown): unknown;
  matrix(data: unknown[]): { map(callback: unknown): unknown };
  map(data: unknown, callback: unknown): unknown;
  i: unknown;
  Fraction: new (...args: never[]) => unknown;
}

/** Everything a caller can see of one outcome, except the stack. */
function outcome(lib: Lib, run: () => unknown): string {
  try {
    const value = run();
    return `${lib.typeOf(value)}:${lib.format(value)}`;
  } catch (error) {
    if (!(error instanceof Error)) return 'THROW ' + String(error);
    const data = runtimeRecord(error);
    const fields = ['index', 'min', 'max']
      .filter((field) => field in data)
      .map((field) => `${field}=${String(data[field])}`);
    return `THROW ${error.name}|${error.message}|${fields.join(',')}`;
  }
}

const createOracle = (config?: object): Lib =>
  requireMembers<Lib>(mathjs.create(mathjs.all, config), 'evaluate', 'typeOf', 'format');
const createSubject = (config?: object): Lib =>
  requireMembers<Lib>(compat.create(compat.all, config), 'evaluate', 'typeOf', 'format');

describe('#1786 evaluate under number: Fraction', () => {
  const oracle = createOracle({ number: 'Fraction' });
  const subject = createSubject({ number: 'Fraction' });
  const cases = [
    'SQRT2',
    'SQRT1_2',
    'LN2',
    'pi',
    'phi',
    '2^0.5',
    '"abc"',
    'size([1, 2])',
    '0.5',
    '.5',
    '5.',
    '1/3',
    '0.1 + 0.2',
    '-0.5',
    '5%',
    '1e3',
    '1e-3',
    '2e2',
    '1.5e10',
    '1e999999',
    '0x1F',
    '0b101',
    '0o17',
    '0xffi8',
    '7',
    'x = 0.5; x',
    'f(x) = x / 2; f(1)',
    'abs(-0.5)',
    'mod(7, 3)',
  ];
  it.each(cases)('%s', (expr) => {
    expect(outcome(subject, () => subject.evaluate(expr))).toBe(
      outcome(oracle, () => oracle.evaluate(expr))
    );
  });

  it('a Fraction result is of the instance Fraction class, as in mathjs', () => {
    expect(oracle.evaluate('1/2')).toBeInstanceOf(oracle.Fraction);
    expect(subject.evaluate('1/2')).toBeInstanceOf(subject.Fraction);
    expect(typeof oracle.evaluate('SQRT2')).toBe('number');
    expect(typeof subject.evaluate('SQRT2')).toBe('number');
  });
});

describe('#1786 sqrt keeps its typed surface', () => {
  const surfaces: [string, Lib, Lib][] = [
    ['instance', createOracle(), createSubject()],
    [
      'named',
      requireMembers<Lib>(mathjs, 'evaluate', 'typeOf', 'format'),
      requireMembers<Lib>(compat, 'evaluate', 'typeOf', 'format'),
    ],
  ];
  for (const [surface, oracle, subject] of surfaces) {
    it(`${surface}: map over strings with sqrt throws the mathjs callback error`, () => {
      for (const run of [
        (lib: Lib) => lib.matrix(['a', 'b']).map(lib.sqrt),
        (lib: Lib) => lib.map(['a'], lib.sqrt),
        (lib: Lib) => lib.map([4, -1], lib.sqrt),
      ]) {
        expect(outcome(subject, () => run(subject))).toBe(outcome(oracle, () => run(oracle)));
      }
    });

    it(`${surface}: sqrt(-1) equals i and is a new Complex each call`, () => {
      for (const lib of [oracle, subject]) {
        const root = lib.sqrt(-1);
        expect(root).not.toBe(lib.i);
        expect(lib.sqrt(-1)).not.toBe(root);
        expect(root).toEqual(lib.i);
        expect(Object.getPrototypeOf(root)).toBe(Object.getPrototypeOf(lib.i));
      }
    });
  }
});

describe('#1786 expressions that the evaluation sweep used to leave out', () => {
  const oracle = createOracle();
  const subject = createSubject();
  const cases = [
    'number(unit("52cm"), "m")',
    'number(5 cm, "mm")',
    'number("0x1F")',
    'number(1, 2, 3)',
    'y = [1, 2, 3]; y[0] = 1',
    'y = matrix([1, 2, 3]); y[0] = 1',
    'y = [1, 2, 3]; y[[0, 2]] = [1, 1]',
    'y = [1, 2, 3]; y[-1] = 1',
    'y = [1, 2, 3]; y[1.5] = 1',
    'y = [1, 2, 3]; y[5] = 1; y',
    'M = [1, 2; 3, 4]; M[0, 1] = 5',
    'M = [1, 2; 3, 4]; M[1, 0] = 5',
    'M = [1, 2; 3, 4]; M[0, :] = [5, 6]',
    'M = [1, 2; 3, 4]; M[3, 0] = 5',
    'N = sparse([1, 2; 3, 4]); N[0, 1] = 5',
    'N = sparse([1, 2; 3, 4]); N[1, 0] = 5',
    'N = sparse([1, 2; 3, 4]); N[3, 0] = 5',
    'N = sparse([1, 2; 3, 4]); N[[0, 1], 1] = [5; 5]',
    'N = sparse([1, 2; 3, 4]); N[1, [0, 1]] = [5, 5]',
    'reviver',
    // `format` has the typed signatures of mathjs, so `map` passes it one argument
    'map([5, 6, 7], format)',
    'map(matrix([5, 6, 7]), format)',
    'format(1/3, 3)',
    'format(2/3, {precision: 2})',
    'format(1/3, {notation: "fixed"})',
  ];
  it.each(cases)('%s', (expr) => {
    const render = (lib: Lib): string =>
      outcome(lib, () => {
        const value = lib.evaluate(expr);
        return typeof value === 'function' ? `function ${value.name}` : value;
      });
    expect(render(subject)).toBe(render(oracle));
  });
});
