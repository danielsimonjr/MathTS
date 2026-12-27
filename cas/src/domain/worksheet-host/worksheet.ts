/**
 * A worksheet over the full expression scope of this package, with numeric calculus, symbolic
 * evaluation, the display functions of Mathcad and tables in files.
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  DEFAULT_SYSTEM_VARIABLES,
  Worksheet,
  type WorksheetFunction,
  type WorksheetHost,
  type WorksheetOptions,
} from '@danielsimonjr/mathts-expression';
import { isUnitValue, type NumericOrUnit } from '@danielsimonjr/mathts-matrix/internal';
import { fromDMS } from '@danielsimonjr/mathts-trigonometry';
import { derivativeNumeric } from '../../../../functions/src/numeric/differentiation/derivative-numeric.js';
import {
  getSolveBlockTolerances,
  setSolveBlockTolerances,
} from '../../../../functions/src/numeric/optimize/solve-block-tolerances.js';
import {
  definiteIntegral,
  type IntegralMethod,
} from '../../../../functions/src/numeric/quadrature/definite-integral.js';
import { nsum } from '../../../../functions/src/numeric/quadrature/nsum.js';
import { isMatrix } from '../../../../functions/src/shared/is.js';
import {
  readCsv,
  readPrn,
  writeCsv,
  writePrn,
} from '../../../../functions/src/support/delimited-text.js';
import { parse, sandboxedNamespace } from '../../../../functions/src/support/evaluate.js';
import {
  formatClockTime,
  formatDMS,
  formatFeetInches,
  parseClockTime,
  parseFeetInches,
  systemTime,
} from '../../../../functions/src/support/measure-text.js';
import {
  formatUnitTable,
  unitTable,
  type UnitTable,
} from '../../../../functions/src/support/unit-table.js';
import { limit } from '../symbolic-core/symbolic.js';
import { symbolicEvaluate } from './symbolic-steps.js';

/** Options of {@link worksheet}. */
export interface WorksheetHostOptions extends Omit<WorksheetOptions, 'math' | 'host' | 'parse'> {
  /** Gives the content of the file that `READCSV` and `READPRN` name. */
  readonly readFile?: (path: string) => string;
  /** Takes the content that `WRITECSV` and `WRITEPRN` give to a file. */
  readonly writeFile?: (path: string, text: string) => void;
}

type Scope = Parameters<NonNullable<WorksheetHost['differentiate']>>[3];

/** The Mathcad names of the integration methods, in lower case. */
const METHOD_NAMES: Readonly<Record<string, IntegralMethod>> = {
  adaptive: 'adaptive',
  'infinite limit': 'adaptive',
  'singular endpoint': 'tanhSinh',
  tanhsinh: 'tanhSinh',
  romberg: 'romberg',
  simpson: 'simpson',
  gauss: 'gauss',
};

/** The tolerance a worksheet set, or `undefined` while it has the default of each function. */
function toleranceOf(scope: Scope): number | undefined {
  const { TOL } = DEFAULT_SYSTEM_VARIABLES;
  const value = scope.has('TOL') ? scope.get('TOL') : TOL;
  return typeof value === 'number' && value !== TOL ? value : undefined;
}

/** `limit`, but a plain 0 next to a quantity has its unit: `∫(v(t), t, 0, 3 s)`. */
function zeroLike(limit: unknown, other: unknown): NumericOrUnit {
  if (limit !== 0 || !isUnitValue(other)) return limit as NumericOrUnit;
  return new Unit(0, other.formatUnits());
}

const HOST: WorksheetHost = {
  during(scope, evaluate) {
    const saved = getSolveBlockTolerances();
    setSolveBlockTolerances({ TOL: scope.get('TOL') as number, CTOL: scope.get('CTOL') as number });
    try {
      return evaluate();
    } finally {
      setSolveBlockTolerances(saved);
    }
  },
  differentiate(f, x, order, scope) {
    const tol = toleranceOf(scope);
    return derivativeNumeric(
      f as (x: never) => unknown,
      x as NumericOrUnit,
      order,
      tol === undefined ? {} : { tol }
    );
  },
  integrate(f, a, b, method = 'adaptive', scope) {
    const name = method.toLowerCase();
    if (!Object.hasOwn(METHOD_NAMES, name)) {
      throw new RangeError(
        `∫: unknown method "${method}"; use ${Object.keys(METHOD_NAMES).join(', ')}`
      );
    }
    const tol = toleranceOf(scope);
    const [from, to] = [zeroLike(a, b), zeroLike(b, a)];
    return definiteIntegral(f as (x: never) => unknown, from, to, {
      method: METHOD_NAMES[name],
      ...(tol === undefined ? {} : { tol }),
    });
  },
  sumSeries(f: WorksheetFunction, from) {
    const { sum, converged } = nsum(f as (x: number) => number, from, Infinity);
    if (!converged || !Number.isFinite(sum)) {
      throw new RangeError('∑: the series does not converge');
    }
    return sum;
  },
  limit(expression, variable, at, side) {
    if (typeof at !== 'number' || Number.isNaN(at)) {
      throw new TypeError('lim: the point must be a number or Infinity');
    }
    const value = limit(expression, variable, at, side === 'both' ? undefined : side);
    if (Number.isNaN(value)) throw new RangeError('lim: the limit does not exist');
    return value;
  },
  symbolic: symbolicEvaluate,
};

/** `DMS(x)` shows an angle; `DMS([45, 30, 15])` and `DMS("45° 30' 15\"")` read one, in radians. */
function DMS(value: unknown): unknown {
  const list = isMatrix(value) ? value.valueOf() : value;
  if (Array.isArray(list) || typeof list === 'string') {
    return (fromDMS(list as Parameters<typeof fromDMS>[0]) * Math.PI) / 180;
  }
  // A number is an angle in radians, as for the trigonometric functions.
  return formatDMS(typeof value === 'number' ? new Unit(value, 'rad') : (value as UnitInstance));
}

/** `FIF(x)` shows a length in feet and inches; `FIF("6' 4-1/2\"")` reads one. */
const FIF = (value: unknown): unknown =>
  typeof value === 'string' ? parseFeetInches(value) : formatFeetInches(value as UnitInstance);

/** `hhmmss(x)` shows a time; `hhmmss("1:30:15")` reads one. */
const hhmmss = (value: unknown): unknown =>
  typeof value === 'string' ? parseClockTime(value) : formatClockTime(value as UnitInstance);

/** The functions of a worksheet that depend on its files and its system variables. */
function fileFunctions(
  { readFile, writeFile }: WorksheetHostOptions,
  system: (name: string) => unknown
): Record<string, unknown> {
  const matrix = (rows: unknown): unknown =>
    (sandboxedNamespace().matrix as (rows: unknown) => unknown)(rows);
  const path = (name: string, file: unknown): string => {
    if (typeof file !== 'string' || file === '') {
      throw new TypeError(`${name}: the first argument is the name of the file`);
    }
    const folder = String(system('CWD') ?? '');
    const isAbsolute = /^([\\/]|[A-Za-z][A-Za-z\d+.-]*:)/.test(file);
    return folder === '' || isAbsolute ? file : `${folder.replace(/[\\/]$/, '')}/${file}`;
  };
  const read = (name: string, file: unknown): string => {
    const target = path(name, file);
    if (readFile === undefined) throw new Error(`${name} needs the option readFile`);
    const text: unknown = readFile(target);
    if (typeof text !== 'string') throw new Error(`${name}: readFile gave no text for "${target}"`);
    return text;
  };
  const write = (name: string, file: unknown, text: string): void => {
    const target = path(name, file);
    if (writeFile === undefined) throw new Error(`${name} needs the option writeFile`);
    writeFile(target, text);
  };
  type Span = number | readonly [number, number];
  const span = (value: unknown): Span | undefined => {
    const list = isMatrix(value) ? value.valueOf() : value;
    // Mathcad writes 0 for "from the start".
    return list === 0 || list === undefined ? undefined : (list as Span);
  };
  return {
    READCSV: (file: unknown, rows?: unknown, cols?: unknown, empty: unknown = NaN): unknown =>
      matrix(readCsv(read('READCSV', file), { rows: span(rows), cols: span(cols), empty })),
    WRITECSV: (file: unknown, data: unknown): unknown => {
      write('WRITECSV', file, writeCsv(data));
      return data;
    },
    READPRN: (file: unknown): unknown => matrix(readPrn(read('READPRN', file))),
    WRITEPRN: (file: unknown, data: unknown): unknown => {
      const precision = system('PRNPRECISION') as number;
      write(
        'WRITEPRN',
        file,
        writePrn(data, { precision, columnWidth: system('PRNCOLWIDTH') as number })
      );
      return data;
    },
  };
}

/**
 * Create a worksheet in the notation of Mathcad: definitions with `:=` and `≡`, range variables,
 * programs, operators such as `∑`, `∫` and `→`, units and `ORIGIN`. See `Worksheet` for the syntax.
 *
 * Next to the functions of `evaluate` it has `DMS`, `FIF` and `hhmmss` (also as `x to DMS`),
 * `time(0)`, `unitTable` and `formatUnitTable`, and `READCSV`, `WRITECSV`, `READPRN` and `WRITEPRN`,
 * which use the files of the options `readFile` and `writeFile`. `TOL` sets the tolerance of `∫`,
 * `∂` and `f'(x)`, and `TOL` and `CTOL` those of the solve blocks.
 *
 * @param options - `{ system, variables, functions, maxIterations, include, readFile, writeFile }`
 *
 * @example
 * ```ts
 * const sheet = worksheet();
 * sheet.evaluate("f(x) := x^3; f'(2)"); // 12
 * sheet.evaluate('(x + 1)^2 → expand'); // 'x^2 + 2*x + 1'
 * sheet.evaluate('v := 3 m / (2 s); v to km/hour').toString(); // 5.4 km / hour
 * ```
 */
export function worksheet(options: WorksheetHostOptions = {}): Worksheet {
  const { readFile, writeFile, functions, ...rest } = options;
  const system = (name: string): unknown => sheet.get(name);
  const sheet: Worksheet = new Worksheet({
    ...rest,
    math: sandboxedNamespace(),
    host: HOST,
    parse,
    functions: {
      DMS,
      FIF,
      hhmmss,
      time: (): number => systemTime(),
      unitTable,
      formatUnitTable: (table: unknown): string => formatUnitTable(table as UnitTable),
      ...fileFunctions({ readFile, writeFile }, system),
      ...functions,
    },
  });
  return sheet;
}
