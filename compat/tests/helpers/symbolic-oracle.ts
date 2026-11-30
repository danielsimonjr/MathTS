/**
 * Shared pieces of the symbolic parity tests (#1790, #1846): a comparable text of what a call
 * returns or throws, the probes that call each symbolic function, and a seeded generator of
 * adversarial expressions.
 *
 * Every probe runs once on the mathjs 15.3.0 package (the oracle) and once on compat. A test
 * compares the two texts, so no expected value is written in a test.
 */

/** The part of a math namespace or instance that the probes call. */
export interface SymbolicApi {
  parse(expr: string): SymbolicNode;
  format(value: unknown): string;
  typeOf(value: unknown): string;
  simplify: SymbolicFunction & {
    rules: unknown[];
    realContext: Record<string, unknown>;
    positiveContext: Record<string, unknown>;
    defaultContext: Record<string, unknown>;
  };
  simplifyConstant: SymbolicFunction;
  simplifyCore: SymbolicFunction;
  derivative: SymbolicFunction;
  resolve: SymbolicFunction;
  rationalize: SymbolicFunction;
  symbolicEqual: SymbolicFunction;
  leafCount: SymbolicFunction;
}

/** A symbolic function: the argument and result types are those of the probe that calls it. */
export type SymbolicFunction = (...args: unknown[]) => unknown;

/** The part of an expression node that the comparison reads. */
export interface SymbolicNode {
  isNode: boolean;
  type: string;
  toString(options?: Record<string, unknown>): string;
  toTex(options?: Record<string, unknown>): string;
  evaluate(scope?: Record<string, unknown>): unknown;
}

/** The detailed result of `rationalize`. */
interface DetailedRationalize {
  expression: unknown;
  numerator: unknown;
  denominator: unknown;
  coefficients: unknown;
  variables: string[];
}

function isSymbolicNode(value: unknown): value is SymbolicNode {
  return typeof value === 'object' && value !== null && (value as SymbolicNode).isNode === true;
}

/**
 * A comparable text of a value: for a node its text, its node type and its TeX; for an array
 * the texts of its entries; for anything else its text and its JavaScript type.
 */
export function describeValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(describeValue).join(', ')}]`;
  if (isSymbolicNode(value)) {
    let tex: string;
    try {
      tex = value.toTex();
    } catch (error) {
      tex = `THROW ${(error as Error).message}`;
    }
    return `${value.toString()} <${value.type}> tex: ${tex}`;
  }
  return `${String(value)} <${typeof value}>`;
}

/**
 * A comparable text of what `run` returns or throws. A thrown error is described by its
 * constructor, its `name` and its `message`.
 */
export function outcome(run: () => unknown): string {
  try {
    return describeValue(run());
  } catch (error) {
    const e = error as Error;
    return `THROW ${e.constructor.name} (${e.name}): ${e.message}`;
  }
}

/** One way to call a symbolic function with an expression. */
export type SymbolicProbe = (api: SymbolicApi, expr: string, other: string) => unknown;

const RESOLVE_SCOPE = { x: 3, a: 2 };

/**
 * The probes of the sweep. `simplifyConstant` takes a parsed node: the named function of mathjs
 * rejects a string (see `symbolic-parity-1790.test.ts`).
 */
export const SYMBOLIC_PROBES: Readonly<Record<string, SymbolicProbe>> = {
  simplify: (api, expr) => api.simplify(expr),
  'simplify with a scope': (api, expr) => api.simplify(expr, { x: 3, a: 2 }),
  'simplify, exactFractions false': (api, expr) =>
    api.simplify(expr, {}, { exactFractions: false }),
  'simplify, fractionsLimit 3': (api, expr) => api.simplify(expr, {}, { fractionsLimit: 3 }),
  'simplify, consoleDebug false': (api, expr) => api.simplify(expr, {}, { consoleDebug: false }),
  'simplify, positive context': (api, expr) =>
    api.simplify(expr, {}, { context: api.simplify.positiveContext }),
  'simplify, non-commutative multiply': (api, expr) =>
    api.simplify(expr, {}, { context: { multiply: { commutative: false } } }),
  'simplify, custom rules': (api, expr) =>
    api.simplify(expr, [
      'n1*n2 + n1*n3 -> n1*(n2+n3)',
      { l: 'n^2', r: 'n*n' },
      api.simplifyCore,
      api.simplifyConstant,
    ]),
  simplifyConstant: (api, expr) => api.simplifyConstant(api.parse(expr)),
  'simplifyConstant, exactFractions false': (api, expr) =>
    api.simplifyConstant(api.parse(expr), { exactFractions: false }),
  simplifyCore: (api, expr) => api.simplifyCore(expr),
  derivative: (api, expr) => api.derivative(expr, 'x'),
  'derivative, simplify false': (api, expr) => api.derivative(expr, 'x', { simplify: false }),
  resolve: (api, expr) => api.resolve(expr, RESOLVE_SCOPE),
  'resolve with nodes in the scope': (api, expr) =>
    api.resolve(api.parse(expr), { x: api.parse('y + 1'), n: 4 }),
  leafCount: (api, expr) => api.leafCount(api.parse(expr)),
  symbolicEqual: (api, expr, other) => api.symbolicEqual(expr, other),
  // The simplified node must evaluate to the value that the mathjs node evaluates to. When the
  // evaluation throws, the class of the error is compared and its message is not: the message
  // is written by the function that the evaluator called (`isNegative`, `subset`, ...), which
  // these tests do not cover.
  'value of the simplified expression': (api, expr) => {
    const simplified = api.simplify(expr) as SymbolicNode;
    let value: unknown;
    try {
      value = simplified.evaluate({ x: 3, a: 2, y: 5, n: 2, z: 7 });
    } catch (error) {
      const e = error as Error;
      return `evaluation throws ${e.constructor.name} (${e.name})`;
    }
    return `${api.typeOf(value)} ${api.format(value)}`;
  },
};

/** The probes of `rationalize`: the node, and the fields of the detailed result. */
export const RATIONALIZE_PROBES: Readonly<Record<string, SymbolicProbe>> = {
  rationalize: (api, expr) => api.rationalize(expr),
  'rationalize, detailed': (api, expr) => {
    const detailed = api.rationalize(expr, {}, true) as DetailedRationalize;
    return [
      Object.keys(detailed).sort().join(','),
      describeValue(detailed.expression),
      describeValue(detailed.numerator),
      describeValue(detailed.denominator),
      api.format(detailed.coefficients),
      detailed.variables.join(','),
    ].join(' | ');
  },
};

/** A deterministic random source (mulberry32): the same seed gives the same expressions. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every function that `derivative` has a rule for, and a few that it has none for. */
const UNARY_FUNCTIONS = [
  'sin',
  'cos',
  'tan',
  'sec',
  'csc',
  'cot',
  'asin',
  'acos',
  'atan',
  'asec',
  'acsc',
  'acot',
  'sinh',
  'cosh',
  'tanh',
  'sech',
  'csch',
  'coth',
  'asinh',
  'acosh',
  'atanh',
  'asech',
  'acsch',
  'acoth',
  'exp',
  'log',
  'log10',
  'log2',
  'sqrt',
  'cbrt',
  'abs',
  'gamma',
  'unaryMinus',
  'unaryPlus',
  'square',
  'cube',
] as const;

const BINARY_FUNCTIONS = [
  'pow',
  'nthRoot',
  'log',
  'add',
  'subtract',
  'multiply',
  'divide',
  'atan2',
] as const;

/**
 * Generate one expression. `'core'` uses numbers, symbols, the arithmetic operators, implicit
 * multiplication, unary minus and plus, parentheses and function calls. `'wide'` adds units,
 * matrices, ranges, indexing, object access, booleans, strings, complex numbers, relational and
 * logical operators, the factorial, the conditional operator and an unknown function.
 *
 * @param random - The random source.
 * @param depth - The nesting depth; 0 gives an atom.
 * @param mode - The node kinds to draw from.
 */
export function generateExpression(
  random: () => number,
  depth: number,
  mode: 'core' | 'wide'
): string {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const atom = (): string => {
    const k = random();
    if (k < 0.3) return 'x';
    if (k < 0.4) return 'y';
    if (k < 0.65) return String(Math.floor(random() * 6));
    if (k < 0.72) return pick(['0.5', '1.5', '0.1', '2.25', '1e3']);
    if (k < 0.8) return pick(['pi', 'e', 'a', 'n', 'z']);
    if (k < 0.85) return pick(['1/3', '2/4', '3/2']);
    if (mode === 'wide') {
      if (k < 0.88) return pick(['2 cm', '3 m', 'cm']);
      if (k < 0.91) return pick(['[x, 2]', '[1, 2; 3, x]', '1:3', 'x[1]', '{a: x}.a']);
      if (k < 0.93) return pick(['true', 'false', '"s"', 'i', '2i']);
    }
    return pick(['x', '1', '2', '0']);
  };
  if (depth <= 0) return atom();
  const sub = (): string => generateExpression(random, depth - 1 - Math.floor(random() * 2), mode);
  const k = random();
  if (k < 0.16) return `${sub()} + ${sub()}`;
  if (k < 0.27) return `${sub()} - ${sub()}`;
  if (k < 0.4) return `${sub()} * ${sub()}`;
  if (k < 0.48) return `${sub()} / ${sub()}`;
  if (k < 0.56) {
    return `${sub()} ^ ${pick(['2', '3', 'x', '0', '1', '(-1)', '(1/2)', 'n', sub()])}`;
  }
  if (k < 0.63) return `(${sub()})`;
  if (k < 0.69) return `-${sub()}`;
  if (k < 0.75) return `${pick(['2', '3', '5'])}${pick(['x', 'y', `(${sub()})`, 'x^2', ' x y'])}`;
  if (k < 0.78) return `(${sub()}) (${sub()})`;
  if (k < 0.9) return `${pick(UNARY_FUNCTIONS)}(${sub()})`;
  if (k < 0.94) return `${pick(BINARY_FUNCTIONS)}(${sub()}, ${sub()})`;
  if (mode === 'wide') {
    if (k < 0.96) return `${sub()} ${pick(['==', '<', 'and', 'or', '>='])} ${sub()}`;
    if (k < 0.97) return `${sub()}!`;
    if (k < 0.98) return `${sub()} ? ${sub()} : ${sub()}`;
    if (k < 0.99) return `f(${sub()})`;
  }
  return `+${sub()}`;
}

/**
 * Generate one polynomial or rational expression in `x` and `y` for `rationalize`: sums,
 * products, quotients, small powers, unary minus, implicit multiplication and decimals.
 *
 * @param random - The random source.
 * @param depth - The nesting depth; 0 gives a term.
 */
export function generatePolynomial(random: () => number, depth: number): string {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  if (depth <= 0) {
    return pick(['x', 'x', 'y', '1', '2', '3', '0.5', '0.1', '2x', '3y', '1.5', 'x^2']);
  }
  const sub = (): string => generatePolynomial(random, depth - 1);
  const k = random();
  if (k < 0.3) return `${sub()} + ${sub()}`;
  if (k < 0.5) return `${sub()} - ${sub()}`;
  if (k < 0.7) return `${sub()} * ${sub()}`;
  if (k < 0.8) return `(${sub()}) / (${sub()})`;
  if (k < 0.9) return `(${sub()})^${pick(['2', '3'])}`;
  if (k < 0.95) return `-(${sub()})`;
  return `${pick(['2', '3'])}(${sub()})`;
}

/** One case of a generated sweep. */
export interface SweepCase {
  expr: string;
  /** A second expression, for `symbolicEqual`. */
  other: string;
}

/**
 * The expressions of a sweep: depth 1 to 4 in turn, and every third one `'wide'`.
 *
 * @param seed - The seed of the random source.
 * @param count - The number of cases.
 */
export function sweepCases(seed: number, count: number): SweepCase[] {
  const random = seededRandom(seed);
  const cases: SweepCase[] = [];
  for (let i = 0; i < count; i++) {
    const expr = generateExpression(random, 1 + (i % 4), i % 3 === 0 ? 'wide' : 'core');
    const other = generateExpression(random, 1 + (i % 3), 'core');
    cases.push({ expr, other });
  }
  return cases;
}

/**
 * The polynomial expressions of a `rationalize` sweep, depth 1 and 2 in turn.
 *
 * @param seed - The seed of the random source.
 * @param count - The number of expressions.
 */
export function polynomialCases(seed: number, count: number): string[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, (_, i) => generatePolynomial(random, 1 + (i % 2)));
}

/** A mismatch of one probe on one expression. */
export interface Mismatch {
  probe: string;
  expr: string;
  oracle: string;
  compat: string;
}

/**
 * Run one probe on every case, on the oracle and on compat, and collect the cases whose texts
 * differ.
 *
 * @param name - The name of the probe, for the report.
 * @param probe - The probe.
 * @param oracleApi - The mathjs namespace or instance.
 * @param compatApi - The compat namespace or instance.
 * @param cases - The expressions.
 * @returns The number of comparisons and the mismatches.
 */
export function compareProbe(
  name: string,
  probe: SymbolicProbe,
  oracleApi: SymbolicApi,
  compatApi: SymbolicApi,
  cases: readonly SweepCase[]
): { compared: number; mismatches: Mismatch[] } {
  const mismatches: Mismatch[] = [];
  for (const { expr, other } of cases) {
    const expected = outcome(() => probe(oracleApi, expr, other));
    const actual = outcome(() => probe(compatApi, expr, other));
    if (actual !== expected) {
      mismatches.push({ probe: name, expr, oracle: expected, compat: actual });
    }
  }
  return { compared: cases.length, mismatches };
}
