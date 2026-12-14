/**
 * The #1787 dispatch sweep: every arithmetic and bitwise function of mathjs 15.3.0, called
 * with one and with two operands drawn from every operand type, on a compat instance and
 * on the mathjs oracle built with the same config. The oracle is the real `mathjs` package,
 * consulted at run time.
 *
 * A case passes when both sides return a value of the same type and rendering, or both
 * throw an error with the same constructor, `name`, `message` and own data.
 */

export const ARITHMETIC_FUNCTIONS = [
  'add',
  'subtract',
  'multiply',
  'divide',
  'mod',
  'pow',
  'sqrt',
  'cbrt',
  'nthRoot',
  'exp',
  'expm1',
  'log',
  'log2',
  'log10',
  'log1p',
  'abs',
  'sign',
  'square',
  'cube',
  'unaryMinus',
  'unaryPlus',
  'ceil',
  'floor',
  'fix',
  'round',
  'gcd',
  'lcm',
  'xgcd',
  'invmod',
  'hypot',
  'norm',
  'dotMultiply',
  'dotDivide',
  'dotPow',
  'addScalar',
  'subtractScalar',
  'multiplyScalar',
  'divideScalar',
] as const;

export const BITWISE_FUNCTIONS = [
  'bitAnd',
  'bitOr',
  'bitXor',
  'bitNot',
  'leftShift',
  'rightArithShift',
  'rightLogShift',
] as const;

export const SWEEP_FUNCTIONS: readonly string[] = [...ARITHMETIC_FUNCTIONS, ...BITWISE_FUNCTIONS];

export const NUMBER_MODES = ['number', 'BigNumber', 'bigint', 'Fraction'] as const;

export interface SweepConfig {
  number: (typeof NUMBER_MODES)[number];
  predictable: boolean;
}

export const SWEEP_CONFIGS: SweepConfig[] = NUMBER_MODES.flatMap((number) => [
  { number, predictable: false },
  { number, predictable: true },
]);

/** The part of a library instance that the sweep calls. */
export interface SweepLib {
  typeOf(value: unknown): string;
  bignumber(value: unknown): unknown;
  fraction(n: unknown, d?: unknown): unknown;
  complex(re: number, im: number): unknown;
  unit(value: unknown, name?: string): unknown;
  matrix(data: unknown, format?: string): unknown;
  index(...args: unknown[]): unknown;
  parse(expr: string): unknown;
  lup(value: unknown): unknown;
  [name: string]: unknown;
}

export interface Operand {
  /** Operand type, one of the twelve of the issue. */
  type: string;
  label: string;
  make(L: SweepLib): unknown;
}

function operand(type: string, label: string, make: (L: SweepLib) => unknown): Operand {
  return { type, label, make };
}

/** At least one value of every operand type; two where one value cannot show a branch. */
export const OPERANDS: Operand[] = [
  operand('number', '6', () => 6),
  operand('number', '-2.5', () => -2.5),
  operand('bigint', '6n', () => 6n),
  operand('bigint', '-4n', () => -4n),
  operand('BigNumber', 'bignumber(6)', (L) => L.bignumber(6)),
  operand('BigNumber', 'bignumber(2.5)', (L) => L.bignumber('2.5')),
  operand('Fraction', 'fraction(1,3)', (L) => L.fraction(1, 3)),
  operand('Fraction', 'fraction(6)', (L) => L.fraction(6)),
  operand('Complex', 'complex(1,2)', (L) => L.complex(1, 2)),
  operand('Unit', 'unit(5 cm)', (L) => L.unit(5, 'cm')),
  operand('boolean', 'true', () => true),
  operand('string', "'4'", () => '4'),
  operand('string', "'a'", () => 'a'),
  operand('null', 'null', () => null),
  operand('Array', '[6,4]', () => [6, 4]),
  operand('Array', '[[6,4],[1,3]]', () => [
    [6, 4],
    [1, 3],
  ]),
  operand('DenseMatrix', 'dense([[6,4],[1,3]])', (L) =>
    L.matrix([
      [6, 4],
      [1, 3],
    ])
  ),
  operand('SparseMatrix', 'sparse([[6,0],[1,3]])', (L) =>
    L.matrix(
      [
        [6, 0],
        [1, 3],
      ],
      'sparse'
    )
  ),
];

export interface SweepCase {
  fn: string;
  operands: Operand[];
}

/** Every function with every single operand and every ordered pair of operands. */
export function sweepCases(): SweepCase[] {
  const cases: SweepCase[] = [];
  for (const fn of SWEEP_FUNCTIONS) {
    for (const a of OPERANDS) {
      cases.push({ fn, operands: [a] });
      for (const b of OPERANDS) cases.push({ fn, operands: [a, b] });
    }
  }
  return cases;
}

export function caseLabel(config: SweepConfig, c: SweepCase): string {
  const predictable = config.predictable ? ',predictable' : '';
  return `[${config.number}${predictable}] ${c.fn}(${c.operands.map((o) => o.label).join(', ')})`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function describeNumber(n: number): string {
  if (Object.is(n, -0)) return '-0';
  return String(n);
}

/**
 * The canonical rendering of a result: its type and its exact value. A number is rendered
 * with all its digits, so a difference in the last bit is a mismatch.
 */
export function describeValue(L: SweepLib, value: unknown, depth = 0): string {
  if (depth > 8) return '<deep>';
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'number') return `number ${describeNumber(value)}`;
  if (typeof value === 'bigint') return `bigint ${String(value)}`;
  if (typeof value === 'boolean') return `boolean ${String(value)}`;
  if (typeof value === 'string') return `string ${JSON.stringify(value)}`;
  if (typeof value === 'function') return `function ${value.name}`;
  if (Array.isArray(value)) {
    return `Array [${value.map((v) => describeValue(L, v, depth + 1)).join(', ')}]`;
  }
  if (!isRecord(value)) return typeof value;
  const type = L.typeOf(value);
  if (type === 'BigNumber') return `BigNumber ${String(value)}`;
  if (type === 'Fraction')
    return `Fraction ${String(value.s)}*${String(value.n)}/${String(value.d)}`;
  if (type === 'Complex') {
    return `Complex ${describeNumber(value.re as number)},${describeNumber(value.im as number)}`;
  }
  if (type === 'Unit') {
    const inner = describeValue(L, value.value, depth + 1);
    return `Unit ${String(value)} <${inner}>`;
  }
  if (type === 'DenseMatrix' || type === 'SparseMatrix') {
    const m = value as { toArray(): unknown; datatype?: unknown };
    const datatype =
      typeof m.datatype === 'function' ? (m.datatype as () => unknown)() : m.datatype;
    return `${type}<${String(datatype)}> ${describeValue(L, m.toArray(), depth + 1)}`;
  }
  const keys = Object.keys(value).sort();
  return `${type} {${keys.map((k) => `${k}: ${describeValue(L, value[k], depth + 1)}`).join(', ')}}`;
}

/** Own enumerable data of an error, other than its message and stack. */
function describeErrorData(L: SweepLib, err: object): string {
  const record = err as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => k !== 'stack' && k !== 'message')
    .sort();
  return keys.map((k) => `${k}: ${describeValue(L, record[k], 1)}`).join(', ');
}

export function describeOutcome(L: SweepLib, c: SweepCase): string {
  let args: unknown[];
  try {
    args = c.operands.map((o) => o.make(L));
  } catch (e) {
    return `operand construction failed: ${String(e)}`;
  }
  const fn = L[c.fn];
  if (typeof fn !== 'function') return `missing function ${c.fn}`;
  let result: unknown;
  try {
    result = (fn as (...a: unknown[]) => unknown)(...args);
  } catch (e) {
    if (!(e instanceof Error)) return `threw non-error ${String(e)}`;
    return `throws ${e.constructor.name} name=${e.name} message=${JSON.stringify(e.message)} data={${describeErrorData(L, e)}}`;
  }
  return describeValue(L, result);
}

/**
 * decimal.js keeps one module-level flag that switches off the rounding of results
 * while an operation runs. An operation that throws leaves the flag off, and the
 * results of the next calls then depend on the call that threw before them. A
 * square root sets the flag again, so every case starts from the same state.
 */
function resetDecimalState(mathjs: SweepLib): void {
  (mathjs.bignumber(4) as { sqrt(): unknown }).sqrt();
}

export interface Mismatch {
  label: string;
  fn: string;
  mathjs: string;
  compat: string;
}

/** Run every case of one config on both libraries and return the cases that differ. */
export function runSweep(
  config: SweepConfig,
  mathjs: SweepLib,
  compat: SweepLib,
  cases: SweepCase[] = sweepCases()
): { total: number; mismatches: Mismatch[] } {
  const mismatches: Mismatch[] = [];
  for (const c of cases) {
    resetDecimalState(mathjs);
    const expected = describeOutcome(mathjs, c);
    const actual = describeOutcome(compat, c);
    if (expected !== actual) {
      mismatches.push({ label: caseLabel(config, c), fn: c.fn, mathjs: expected, compat: actual });
    }
  }
  return { total: cases.length, mismatches };
}
