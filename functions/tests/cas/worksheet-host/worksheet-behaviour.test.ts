/**
 * Behaviour of `worksheet()` that has no reference engine: files, tables, system variables,
 * errors and the sandbox (#1711). The expected values are identities stated in each test.
 */
import { describe, expect, it } from 'vitest';
import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  complex,
  definiteIntegral,
  derivativeNumeric,
  evaluate,
  format,
  formatClockTime,
  formatDMS,
  formatFeetInches,
  formatUnitTable,
  getSolveBlockTolerances,
  multiply,
  parseClockTime,
  parseFeetInches,
  parser,
  readCsv,
  readPrn,
  symbolicEvaluate,
  systemTime,
  unitTable,
  worksheet,
  writeCsv,
  writePrn,
} from '../../../src/index.js';

/** A quantity, typed: `unit()` returns `unknown`. */
const quantity = (value: number, name: string): UnitInstance => new Unit(value, name);

const run = (text: string): unknown => worksheet().evaluate(text);

describe('numeric calculus on any function', () => {
  it('derivativeNumeric needs only a closure, and keeps units', () => {
    const table = [0, 1, 4, 9, 16];
    // Piecewise linear between the squares, so the slope inside [2, 3] is 9 - 4.
    const f = (x: number): number => {
      const i = Math.floor(x);
      return (table[i] ?? 0) + (x - i) * ((table[i + 1] ?? 0) - (table[i] ?? 0));
    };
    expect(derivativeNumeric(f, 2.5)).toBeCloseTo(5, 9);
    const fall = (t: UnitInstance): unknown => multiply(quantity(3, 'm/s^2'), t, t);
    expect(String(derivativeNumeric(fall, quantity(2, 's')))).toMatch(/^1[12](\.\d+)? m \/ s$/);
    expect(String(derivativeNumeric(fall, quantity(2, 's'), 2))).toMatch(
      /^(5\.99\d+|6(\.0\d+)?) m \/ s\^2$/
    );
  });

  it('derivativeNumeric checks its input', () => {
    expect(() => derivativeNumeric(Math.sin, NaN)).toThrow(RangeError);
    expect(() => derivativeNumeric(Math.sin, 1, 0)).toThrow(RangeError);
    expect(() => derivativeNumeric('sin' as never, 1)).toThrow(TypeError);
    expect(() => derivativeNumeric(() => NaN, 1)).toThrow();
    expect(() => derivativeNumeric((x) => 1 / x, 0)).toThrow(RangeError);
  });

  it('definiteIntegral checks its input and reports a divergent integral', () => {
    expect(() => definiteIntegral(Math.sin, 0, 1, { method: 'euler' as never })).toThrow(
      /unknown method/
    );
    expect(() => definiteIntegral(Math.sin, 0, 1, { steps: 3 } as never)).toThrow(/unknown option/);
    expect(() => definiteIntegral(Math.sin, NaN, 1)).toThrow(/NaN/);
    expect(() => definiteIntegral(Math.sin, 0, 1, { tol: 0 })).toThrow(/tol/);
    expect(() => definiteIntegral(Math.sin, 0, 1, { intervals: 3 })).toThrow(/intervals/);
    expect(() => definiteIntegral(Math.exp, 0, Infinity, { method: 'romberg' })).toThrow(
      /finite limits/
    );
    expect(() => definiteIntegral((x) => 1 / x, 0, 1)).toThrow(/did not converge/);
  });

  it('∫ and ∂ take a tolerance from TOL and a value from the worksheet', () => {
    expect(run('TOL := 1e-3; ∫(sin(x), x, 0, 1)')).toBeCloseTo(1 - Math.cos(1), 3);
    expect(() => run('∂(x^2, x)')).toThrow(/x needs a value/);
    expect(() => run('∫(x, x, 0, 1, "bad")')).toThrow(/unknown method "bad"/);
    expect(() => run('∑(1/k, k, 1, Infinity)')).toThrow(/does not converge/);
    expect(() => run('lim(1/x, x, 0)')).toThrow(/does not exist/);
  });
});

describe('system variables', () => {
  it('TOL and CTOL hold for the solve blocks during a region only', () => {
    const before = getSolveBlockTolerances();
    const seen: unknown[] = [];
    const sheet = worksheet({ functions: { probe: () => seen.push(getSolveBlockTolerances()) } });
    sheet.evaluate('TOL := 1e-4; CTOL := 1e-3; probe()');
    expect(seen).toEqual([{ TOL: 1e-4, CTOL: 1e-3 }]);
    expect(getSolveBlockTolerances()).toEqual(before);
  });

  it('refuses a value that makes no sense', () => {
    expect(() => run('ORIGIN := 0.5')).toThrow(/ORIGIN must be an integer/);
    expect(() => run('TOL := 0')).toThrow(/TOL/);
  });
});

describe('files (rows 18, 30, 32)', () => {
  it('reads and writes through the options, below CWD', () => {
    const files = new Map([['data/a.csv', 't,v\n1,2\n3,\n']]);
    const sheet = worksheet({
      readFile: (path) => files.get(path) ?? '',
      writeFile: (path, text) => void files.set(path, text),
    });
    const text = 'CWD := "data"; M := READCSV("a.csv", 2); WRITECSV("b.csv", [1.5, 2; 3, 4]); M';
    expect(String(sheet.evaluate(text))).toBe('[[1, 2], [3, NaN]]');
    expect(files.get('data/b.csv')).toBe('1.5,2\n3,4\n');
    sheet.evaluate('PRNPRECISION := 3; PRNCOLWIDTH := 6; WRITEPRN("/c.prn", [1.2345, -2; 3, 4])');
    expect(files.get('/c.prn')).toBe('  1.23    -2\n     3     4\n');
    expect(String(sheet.evaluate('CWD := ""; READPRN("/c.prn")'))).toBe('[[1.23, -2], [3, 4]]');
  });

  it('has no files without the options', () => {
    expect(() => run('READCSV("a.csv")')).toThrow(/needs the option readFile/);
    expect(() => run('WRITECSV("a.csv", [1])')).toThrow(/needs the option writeFile/);
  });

  it('readCsv selects rows and columns, and fills the gaps', () => {
    const text = 'a;b;c\r\n1;2;3\r\n4;5\r\n';
    expect(readCsv(text, { delimiter: ';', rows: [2, 3], cols: 2, empty: null })).toEqual([
      [2, 3],
      [5, null],
    ]);
    expect(readCsv('')).toEqual([]);
    expect(readCsv('"1",1')).toEqual([['1', 1]]);
    expect(readCsv('1,\n')).toEqual([[1, '']]);
    expect(readCsv('1,')).toEqual([[1, '']]);
  });

  it('readCsv, writeCsv and readPrn refuse bad input', () => {
    expect(() => readCsv('"a')).toThrow(SyntaxError);
    expect(() => readCsv('"a"b')).toThrow(SyntaxError);
    expect(() => readCsv('a', { rows: 2 })).toThrow(RangeError);
    expect(() => readCsv('a', { delimiter: '"' })).toThrow(RangeError);
    expect(() => readCsv(3 as never)).toThrow(TypeError);
    expect(() => writeCsv(3)).toThrow(TypeError);
    expect(() => writeCsv([[{}]])).toThrow(TypeError);
    expect(writeCsv([1, 2])).toBe('1\n2\n');
    expect(() => readPrn('1 2\n3')).toThrow(/different lengths/);
    expect(() => readPrn('1 x')).toThrow(/not a number/);
    expect(() => writePrn([[NaN]])).toThrow(TypeError);
  });
});

describe('tables with units per column (row 22)', () => {
  const table = unitTable({
    t: { unit: 's', values: [1, 2] },
    d: { unit: 'm', values: [quantity(3, 'm'), quantity(800, 'cm')] },
    note: ['a', 'b'],
  });

  it('keeps the unit of each column', () => {
    expect(table.units).toEqual(['s', 'm', '']);
    expect(table.rows).toEqual([
      [1, 3, 'a'],
      [2, 8, 'b'],
    ]);
    expect(String(table.columns.t?.[1])).toBe('2 s');
    expect(formatUnitTable(table)).toBe(
      '  t    d  note\n(s)  (m)      \n  1    3     a\n  2    8     b\n'
    );
  });

  it('gives its columns to a formula', () => {
    const text = `T := unitTable({t: {unit: "s", values: [1, 2]}, d: {unit: "m", values: [3, 8]}})
T.columns.d[2] / T.columns.t[2]`;
    expect(String(run(text))).toBe('4 m / s');
  });

  it('refuses columns that do not fit', () => {
    expect(() => unitTable({ a: [1, 2], b: [1] })).toThrow(RangeError);
    expect(() => unitTable({ a: { unit: 'm', values: [quantity(1, 's')] } })).toThrow();
    expect(() => unitTable({ a: [1, quantity(1, 's')] })).toThrow(TypeError);
    expect(() => unitTable([] as never)).toThrow(TypeError);
    expect(unitTable({}).rows).toEqual([]);
  });
});

describe('display helpers', () => {
  it('scale a result with `to` (rows 17, 23, 26, 29)', () => {
    expect(run('45.5 deg to DMS')).toBe(`45° 30' 0"`);
    expect(run('76.5 in to FIF')).toBe(`6' 4-1/2"`);
    expect(run('1.5 hour to hhmmss')).toBe('1:30:00');
    expect(String(run('hhmmss("0:01:30") to s'))).toBe('90 s');
  });

  it('refuse a wrong unit or text', () => {
    expect(() => formatDMS(quantity(1, 'm'))).toThrow();
    expect(() => formatDMS(NaN)).toThrow(RangeError);
    expect(() => formatClockTime('1' as never)).toThrow(TypeError);
    expect(() => formatFeetInches(3 as never)).toThrow(/a length with a unit/);
    expect(() => formatFeetInches(quantity(1, 'ft'), { denominator: 0 })).toThrow(RangeError);
    expect(() => parseClockTime('1:75:00')).toThrow(/below 60/);
    expect(() => parseFeetInches('')).toThrow(RangeError);
    expect(() => parseFeetInches(`1' 1/0"`)).toThrow(/denominator 0/);
    expect(parseFeetInches(`-1' 6"`).toNumber('in')).toBe(-18);
    expect(parseFeetInches('4 1/2"').toNumber('in')).toBe(4.5);
    expect(formatClockTime(59.9999999)).toBe('0:01:00');
  });

  it('time counts seconds (row 31)', () => {
    const start = systemTime();
    expect(run('t := time(0); time(1) - t >= 0')).toBe(true);
    expect(systemTime() - start).toBeGreaterThanOrEqual(0);
    expect(systemTime() - start).toBeLessThan(60);
  });

  it('format has j, polar and mixed forms next to the old ones (rows 27, 28)', () => {
    expect(format(complex(3, -4), { imaginaryUnit: 'j' })).toBe('3 - 4j');
    expect(format(complex(3, 4))).toBe('3 + 4i');
    expect(format(complex(3, 4), { complex: 'polar', angle: 'deg', precision: 5 })).toBe(
      '5∠53.13 deg'
    );
    expect(format([complex(1, 1), 2], { imaginaryUnit: 'j' })).toBe('[1 + j, 2]');
    expect(format(evaluate('(3 + 4i) ohm'), { imaginaryUnit: 'j' })).toBe('(3 + 4j) ohm');
    expect(format(evaluate('[1 + i, 2]'), { imaginaryUnit: 'j' })).toBe('[1 + j, 2]');
    expect(format(NaN, { fraction: 'mixed' })).toBe('NaN');
    expect(() => format(complex(1, 1), { complex: 'round' })).toThrow(RangeError);
  });
});

describe('symbolic evaluation', () => {
  it('works on the definitions of the worksheet and on lists', () => {
    expect(run('x^2 - 5x + 6 == 0 → solve')).toEqual([2, 3]);
    expect(run('x^2 + 3x + 2 → coeffs(x)')).toHaveLength(3);
    expect(run('sqrt(2) → float(30)')).toBe('1.41421356237309504880168872421');
  });

  it('says what it cannot do', () => {
    expect(() => run('x + 1 → frobnicate')).toThrow(/unknown symbolic step; use simplify/);
    expect(() => run('x + y → solve')).toThrow(/name the variable/);
    expect(() => run('x → float')).toThrow(/x has no value/);
    expect(() => run('∫(1/x, x, 1, Infinity) →')).toThrow(/diverges/);
    expect(() => run('∫(sin(x^x), x) →')).toThrow(/no antiderivative/);
    expect(() => symbolicEvaluate(3 as never)).toThrow(TypeError);
  });
});

describe('the sandbox', () => {
  it.each([
    'constructor',
    'cos.constructor',
    'evaluate("1")',
    'import("x")',
    'q := [1]; q.push(3)',
    'f(x) := x; f.constructor',
    'x[1] := 1; x["constructor"]',
    'f(__proto__) := __proto__; f(3)',
  ])('a worksheet refuses %s', (text) => {
    expect(() => run(text)).toThrow();
  });

  it('evaluate takes definitions only when asked, and nothing more', () => {
    const definitions = { definitions: true };
    expect(() => evaluate('f(x) = x^2; f(3)')).toThrow(/Security/);
    expect(String(evaluate('f(x) = x^2; f(3)', {}, definitions))).toBe('9');
    // The names inside a function body are its own parameters and those around it.
    expect(String(evaluate('f(c) = map([1, 2], g(x) = x + c); f(5)', {}, definitions))).toBe(
      '[6, 7]'
    );
    expect(String(evaluate('f(a) = a and true; f(1)', {}, definitions))).toBe('true');
    for (const text of ['x = {}; x.a = 3', '__proto__ = 3', 'constructor = 3', 'evaluate("1")']) {
      expect(() => evaluate(text, {}, definitions), text).toThrow();
    }
    const p = parser(definitions);
    p.evaluate('a = 2');
    expect(p.evaluate('a^3')).toBe(8);
  });
});

describe('a function that takes its arguments unevaluated', () => {
  it('sees the parameters of the expression function around it', () => {
    const unsafe = { unsafe: true };
    expect(String(evaluate('f(a) = a and true; f(1)', {}, unsafe))).toBe('true');
    expect(String(evaluate('f(a) = a or false; f(0)', {}, unsafe))).toBe('false');
    expect(String(evaluate('f(c) = map([1, 2], g(x) = x + c); f(5)', {}, unsafe))).toBe('[6, 7]');
  });
});
