/**
 * Worksheets against reference values (#1711).
 *
 * Mathcad Prime does not run here. `worksheet-ref.py` writes `worksheet-ref.json` with SymPy,
 * mpmath, NumPy, Pint and the Python standard library as stand-ins; the file records their
 * versions, and each case names its engine.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  complex,
  evaluate,
  format,
  fraction,
  limit,
  symbolicEvaluate,
} from '../../../src/index.js';
import {
  formatClockTime,
  formatDMS,
  formatFeetInches,
  parseClockTime,
  parseFeetInches,
  readCsv,
  worksheet,
  writeCsv,
} from '../../../src/index.js';

/** A quantity, typed: `unit()` returns `unknown`. */
const quantity = (value: number, name: string): UnitInstance => new Unit(value, name);

type Expected = number | boolean | { re: number; im: number } | Expected[];
interface Reference {
  cases: { row: number; sheet: string; expected: Expected; engine: string; tol: number }[];
  symbolic: {
    row: number;
    sheet: string;
    samples: { at: Record<string, number>; value: number }[];
  }[];
  limits: { expr: string; value: number | 'Infinity' }[];
  dms: [number, string][];
  feet: [number, string][];
  clock: [number, string][];
  mixed: [number, number, string][];
  polar: [number, number, number, number][];
  csv: {
    table: (string | number)[][];
    text: string;
    quoted: string;
    quotedCells: string[][];
  };
  units: Record<string, [string, number]>;
}

const ref = JSON.parse(
  readFileSync(new URL('./worksheet-ref.json', import.meta.url), 'utf8')
) as Reference;

/** The plain value: lists for a matrix and a range variable, `{ re, im }` for a complex number. */
function plain(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  if ('re' in value && 'im' in value) return { re: value.re, im: value.im };
  const list: unknown = Array.isArray(value) ? value : value.valueOf();
  return Array.isArray(list) ? list.map(plain) : list;
}

function expectClose(actual: unknown, expected: Expected, tol: number): void {
  if (Array.isArray(expected)) {
    expect(actual).toHaveLength(expected.length);
    expected.forEach((item, i) => expectClose((actual as unknown[])[i], item, tol));
  } else if (typeof expected === 'object') {
    const { re, im } = actual as { re: number; im: number };
    expect(Math.hypot(re - expected.re, im - expected.im)).toBeLessThan(
      tol * (1 + Math.hypot(expected.re, expected.im))
    );
  } else if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    expect(Math.abs((actual as number) - expected)).toBeLessThanOrEqual(
      tol * Math.max(1, Math.abs(expected))
    );
  } else {
    expect(actual).toBe(expected);
  }
}

describe('worksheet against the reference engines', () => {
  it.each(ref.cases)('row $row, $engine: $sheet', ({ sheet, expected, tol }) => {
    expectClose(plain(worksheet().evaluate(sheet)), expected, tol);
  });

  it.each(ref.symbolic)('row $row, SymPy: $sheet', ({ sheet, samples }) => {
    const formula = worksheet().evaluate(sheet);
    expect(typeof formula).toBe('string');
    for (const { at, value } of samples) {
      expectClose(evaluate(formula as string, at), value, 1e-12);
    }
  });
});

describe('limit at infinity against SymPy (row 9)', () => {
  it.each(ref.limits)('$expr', ({ expr, value }) => {
    const actual = limit(expr, 'x', Infinity);
    if (value === 'Infinity') expect(actual).toBe(Infinity);
    else expectClose(actual, value, 1e-12);
  });

  it('has no value for an oscillation', () => {
    expect(limit('sin(x)', 'x', Infinity)).toBeNaN();
    expect(limit('x*cos(x)', 'x', -Infinity)).toBeNaN();
  });
});

describe('mixed notations and display formats', () => {
  it.each(ref.dms)('row 23: %d degrees', (degrees, text) => {
    expect(formatDMS(degrees)).toBe(text);
    expect(formatDMS(quantity(degrees, 'deg'))).toBe(text);
    expectClose(
      worksheet().evaluate(`DMS("${text.replaceAll('"', '\\"')}")`),
      (degrees * Math.PI) / 180,
      1e-11
    );
  });

  it.each(ref.feet)('row 26: %d inches', (inches, text) => {
    expect(formatFeetInches(quantity(inches, 'in'))).toBe(text);
    const back = parseFeetInches(text).toNumber('in');
    expect(Math.abs(back - inches)).toBeLessThanOrEqual(1 / 128);
    expect(formatFeetInches(parseFeetInches(text))).toBe(text);
  });

  it.each(ref.clock)('row 29: %d seconds', (seconds, text) => {
    expect(formatClockTime(seconds)).toBe(text);
    expect(parseClockTime(text).toNumber('s')).toBeCloseTo(seconds, 9);
  });

  it.each(ref.mixed)('row 28: %d/%d', (p, q, text) => {
    expect(format(fraction(p, q), { fraction: 'mixed' })).toBe(text);
    expect(format(p / q, { fraction: 'mixed' })).toBe(text);
  });

  it.each(ref.polar)('row 27: %d + %di', (re, im, r, phi) => {
    const text = format(complex(re, im), { complex: 'polar' });
    const [size, angle] = text.split('∠').map(Number) as [number, number];
    expectClose(size, r, 1e-15);
    expectClose(angle, phi, 1e-15);
    // The worksheet reads its own notation back.
    expectClose(plain(worksheet().evaluate(text)), { re, im }, 1e-12);
  });
});

describe('delimited text against the csv module of Python (rows 30, 32)', () => {
  it('writes the same text; an empty text gets quotes, so it is not read as a missing cell', () => {
    expect(writeCsv(ref.csv.table)).toBe(
      ref.csv.text.replace('\n,0.1', '\n"",0.1').replace('-2e-09', '-2e-9')
    );
  });

  it('reads back what it wrote, and reads text of Python', () => {
    expect(readCsv(writeCsv(ref.csv.table))).toEqual(ref.csv.table);
    expect(readCsv(ref.csv.text)).toEqual(ref.csv.table);
    expect(readCsv(ref.csv.quoted, { numbers: false })).toEqual(ref.csv.quotedCells);
  });
});

describe('a unit name wins over the scipy constant of the same name', () => {
  it.each(Object.entries(ref.units))('1 %s', (name, [si, size]) => {
    expectClose(evaluate(`(1 ${name} to ${si}) / (1 ${si})`), size, 1e-12);
    expect(String(evaluate(`1 ${name}`))).toBe(`1 ${name}`);
    expectClose(worksheet().evaluate(`(1 ${name} to ${si}) / (1 ${si})`), size, 1e-12);
  });

  it('and over the Coulomb constant; a name without a unit stays a constant', () => {
    expect(String(evaluate('2 coulomb'))).toBe('2 coulomb');
    expect(evaluate('kilo')).toBe(1000);
  });
});

it('symbolicEvaluate simplifies without a step', () => {
  expect(symbolicEvaluate('x + x')).toBe('2*x');
});
