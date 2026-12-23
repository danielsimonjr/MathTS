/**
 * Read an expression text into a symbolic node, and write a node as text that `evaluate` reads
 * (#1622).
 *
 * @packageDocumentation
 */

import { type AstNode, callName, operatorName, parseTree } from '../symbolic-core/syntax-tree.js';
import { makeRat } from '../symbolic-polynomial/exact-mpoly.js';
import {
  SX_EULER_GAMMA as EULER_GAMMA,
  SX_HALF as HALF,
  SX_I as I,
  SX_INF as INF,
  SX_MINUS_ONE as MINUS_ONE,
  SX_ONE as ONE,
  SX_PI as PI,
  type Kx,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  containsSym,
  fromRat,
  intValue,
  isIntegerNode,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  splitCoeff,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from './nodes.js';

// ---------------------------------------------------------------------------
// Text to node
// ---------------------------------------------------------------------------

/** The exact rational of the shortest decimal text of a finite number (`0.1` is `1/10`). */
export function decimalNode(x: number): Kx {
  const [mantissa, exponent = '0'] = String(x).split('e');
  const point = mantissa.indexOf('.');
  const digits = BigInt(
    point < 0 ? mantissa : mantissa.slice(0, point) + mantissa.slice(point + 1)
  );
  const scale = Number(exponent) - (point < 0 ? 0 : mantissa.length - point - 1);
  return fromRat(
    scale >= 0 ? makeRat(digits * 10n ** BigInt(scale)) : makeRat(digits, 10n ** BigInt(-scale))
  );
}

/** Names that read as one canonical function. */
const ALIASES: Readonly<Record<string, string>> = {
  ln: 'log',
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  heavisideTheta: 'heaviside',
  HeavisideTheta: 'heaviside',
  UnitStep: 'unitStep',
  diracDelta: 'dirac',
  DiracDelta: 'dirac',
  DiracComb: 'diracComb',
  KroneckerDelta: 'kroneckerDelta',
  Gamma: 'gamma',
  besselj: 'besselJ',
  BesselJ: 'besselJ',
  besseli: 'besselI',
  BesselI: 'besselI',
  besselk: 'besselK',
  BesselK: 'besselK',
  psi: 'digamma',
  harmonic: 'harmonicNumber',
  HarmonicNumber: 'harmonicNumber',
  binomial: 'combinations',
  binom: 'combinations',
  nchoosek: 'combinations',
  Binomial: 'combinations',
  signum: 'sign',
  Sign: 'sign',
  Abs: 'abs',
};

const on = (x: Kx, lo: Kx, hi: Kx): Kx =>
  sub(fn('heaviside', sub(x, lo)), fn('heaviside', sub(x, hi)));

/** Functions that read as a combination of the canonical ones, by name and argument count. */
const EXPANSIONS: Readonly<Record<string, (a: readonly Kx[]) => Kx>> = {
  'log/2': ([x, b]) => div(fn('log', x), fn('log', b)),
  'log2/1': ([x]) => div(fn('log', x), fn('log', TWO)),
  'log10/1': ([x]) => div(fn('log', x), fn('log', num(10n))),
  'log1p/1': ([x]) => fn('log', add(x, ONE)),
  'expm1/1': ([x]) => sub(exp(x), ONE),
  'sqrt/1': ([x]) => sqrt(x),
  'cbrt/1': ([x]) => pow(x, num(1n, 3n)),
  'nthRoot/2': ([x, n]) => pow(x, div(ONE, n)),
  'square/1': ([x]) => pow(x, TWO),
  'cube/1': ([x]) => pow(x, num(3n)),
  'pow/2': ([x, y]) => pow(x, y),
  'factorial/1': ([x]) => fn('gamma', add(x, ONE)),
  'csc/1': ([x]) => div(ONE, fn('sin', x)),
  'sec/1': ([x]) => div(ONE, fn('cos', x)),
  'tan/1': ([x]) => div(fn('sin', x), fn('cos', x)),
  'cot/1': ([x]) => div(fn('cos', x), fn('sin', x)),
  // MathTS and MATLAB sinc: sin(pi*x)/(pi*x).
  'sinc/1': ([x]) => div(fn('sin', mul(PI, x)), mul(PI, x)),
  'sincUnnormalized/1': ([x]) => div(fn('sin', x), x),
  'ramp/1': ([x]) => mul(x, fn('heaviside', x)),
  'Ramp/1': ([x]) => mul(x, fn('heaviside', x)),
  'unitBox/1': ([x]) => on(x, neg(HALF), HALF),
  'UnitBox/1': ([x]) => on(x, neg(HALF), HALF),
  'heavisidePi/1': ([x]) => on(x, neg(HALF), HALF),
  'HeavisidePi/1': ([x]) => on(x, neg(HALF), HALF),
  'rectangularPulse/1': ([x]) => on(x, neg(HALF), HALF),
  'rectangularPulse/3': ([a, b, x]) => on(x, a, b),
  'triangularPulse/1': ([x]) => triangle(MINUS_ONE, ZERO, ONE, x),
  'triangularPulse/3': ([a, b, x]) => triangle(a, mul(HALF, add(a, b)), b, x),
  'triangularPulse/4': ([a, b, c, x]) => triangle(a, b, c, x),
  'unitTriangle/1': ([x]) => triangle(MINUS_ONE, ZERO, ONE, x),
  'UnitTriangle/1': ([x]) => triangle(MINUS_ONE, ZERO, ONE, x),
  'heavisideLambda/1': ([x]) => triangle(MINUS_ONE, ZERO, ONE, x),
  'HeavisideLambda/1': ([x]) => triangle(MINUS_ONE, ZERO, ONE, x),
};

/** The triangle that rises on `[a, b]` and falls on `[b, c]`, as step functions. */
function triangle(a: Kx, b: Kx, c: Kx, x: Kx): Kx {
  return add(
    mul(div(sub(x, a), sub(b, a)), on(x, a, b)),
    mul(div(sub(c, x), sub(c, b)), on(x, b, c))
  );
}

const CONSTANTS: Readonly<Record<string, () => Kx>> = {
  pi: () => PI,
  π: () => PI,
  Pi: () => PI,
  PI: () => PI,
  tau: () => mul(TWO, PI),
  e: () => exp(ONE),
  E: () => exp(ONE),
  i: () => I,
  Infinity: () => INF,
  inf: () => INF,
  oo: () => INF,
  eulerGamma: () => EULER_GAMMA,
  EulerGamma: () => EULER_GAMMA,
  phi: () => mul(HALF, add(ONE, sqrt(num(5n)))),
  SQRT2: () => sqrt(TWO),
};

/** Error for a text or node that the kernel cannot read. */
export class KxParseError extends SyntaxError {
  constructor(message: string) {
    super(message);
    this.name = 'KxParseError';
  }
}

/**
 * Convert a syntax tree to a node. Names in `locals` are symbols even when they are also the
 * name of a constant (`e`, `i`).
 */
export function fromTree(node: AstNode, locals: ReadonlySet<string> = new Set()): Kx {
  const args = node.args ?? [];
  switch (node.type) {
    case 'ParenthesisNode':
      if (node.content) return fromTree(node.content, locals);
      break;
    case 'ConstantNode':
      if (typeof node.value === 'number' && Number.isFinite(node.value)) {
        return decimalNode(node.value);
      }
      if (node.value === Infinity) return INF;
      if (typeof node.value === 'bigint') return num(node.value);
      break;
    case 'SymbolNode': {
      const name = node.name ?? '';
      if (!locals.has(name) && Object.hasOwn(CONSTANTS, name)) return CONSTANTS[name]();
      if (name !== 'NaN' && name !== '') return sym(name);
      break;
    }
    case 'OperatorNode': {
      const xs = args.map((a) => fromTree(a, locals));
      switch (operatorName(node)) {
        case 'add':
          return add(...xs);
        case 'subtract':
          return sub(xs[0], xs[1]);
        case 'multiply':
        case 'dotMultiply':
          return mul(...xs);
        case 'divide':
        case 'dotDivide':
          return div(xs[0], xs[1]);
        case 'pow':
        case 'dotPow':
          return pow(xs[0], xs[1]);
        case 'unaryMinus':
          return neg(xs[0]);
        case 'unaryPlus':
          return xs[0];
        case 'factorial':
          return fn('gamma', add(xs[0], ONE));
        default:
      }
      break;
    }
    case 'FunctionNode': {
      const given = callName(node);
      if (given === null) break;
      const xs = args.map((a) => fromTree(a, locals));
      const name = Object.hasOwn(ALIASES, given) ? ALIASES[given] : given;
      const rule = `${name}/${xs.length}`;
      if (Object.hasOwn(EXPANSIONS, rule)) return EXPANSIONS[rule](xs);
      return fn(name, ...xs);
    }
    default:
  }
  throw new KxParseError(`unsupported expression: ${node.toString()}`);
}

/** Parse an expression text; `caller` names the public function in the error. */
export function parseKx(text: string, caller: string, locals: readonly string[] = []): Kx {
  if (typeof text !== 'string') {
    throw new TypeError(`${caller}: expected an expression string, got ${typeof text}`);
  }
  if (text.trim() === '') throw new TypeError(`${caller}: the expression is empty`);
  const tree = parseTree(text);
  if (tree === null) throw new KxParseError(`${caller}: cannot parse "${text}"`);
  try {
    return fromTree(tree, new Set(locals));
  } catch (error) {
    if (error instanceof KxParseError) throw new KxParseError(`${caller}: ${error.message}`);
    if (error instanceof RangeError) throw new RangeError(`${caller}: ${error.message}`);
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Node to text
// ---------------------------------------------------------------------------

/** Binding strength of a printed operator. */
const Prec = { Add: 1, Mul: 2, Pow: 3, Atom: 4 } as const;
interface Piece {
  text: string;
  prec: number;
}
const wrapped = (p: Piece, least: number): string => (p.prec >= least ? p.text : `(${p.text})`);

/** Digits above which a rational with a terminating decimal prints as a decimal number. */
const LONG_RATIONAL = 1_000_000_000_000n;

/** True for a rational that came from a decimal, or whose digits are of no use as a fraction. */
function printsAsDecimal(d: bigint): boolean {
  if (d > LONG_RATIONAL) return true;
  if (d < 10n ** 7n || d % 10n !== 0n) return false;
  let rest = d;
  while (rest % 2n === 0n) rest /= 2n;
  while (rest % 5n === 0n) rest /= 5n;
  return rest === 1n;
}

function numberPiece(n: bigint, d: bigint): Piece {
  if (d === 1n) return { text: `${n}`, prec: n < 0n ? Prec.Add : Prec.Atom };
  if (printsAsDecimal(d)) {
    const text = String(Number(n) / Number(d));
    return { text, prec: text.startsWith('-') ? Prec.Add : Prec.Atom };
  }
  return { text: `${n}/${d}`, prec: n < 0n ? Prec.Add : Prec.Mul };
}

/** One entry `base^exp` of a product with a rational number as the base, to be regrouped. */
interface NumericRoots {
  e: Kx;
  n: bigint;
  d: bigint;
}

/** Collect `2^(1/2)*3^(1/2)` as `6^(1/2)` and `2^n*3^(-n)` as `(2/3)^n` for the text. */
function regroup(args: readonly Kx[]): Kx[] {
  const groups = new Map<string, NumericRoots>();
  const out: Kx[] = [];
  for (const a of args) {
    if (a.kind !== 'pow' || a.base.kind !== 'num' || a.base.q.n <= 0n || a.base.q.d !== 1n) {
      out.push(a);
      continue;
    }
    let e = a.exp;
    let base = a.base.q.n;
    let up = true;
    const { q, rest } = splitCoeff(e);
    if (rest.key !== '1') {
      const k = q.n < 0n ? -q.n : q.n;
      if (q.d === 1n && k <= 8n) {
        base **= k;
        up = q.n > 0n;
        e = rest;
      }
    }
    const known = groups.get(e.key) ?? { e, n: 1n, d: 1n };
    if (up) known.n *= base;
    else known.d *= base;
    groups.set(e.key, known);
  }
  for (const { e, n, d } of groups.values()) {
    if (n === 1n && d !== 1n) out.push(rawPower(num(d), neg(e)));
    else out.push(rawPower(num(n, d), e));
  }
  return out;
}

/** A power node that skips the canonical form (used only to print regrouped numbers). */
function rawPower(base: Kx, e: Kx): Kx {
  return { kind: 'pow', key: `(raw^ ${base.key} ${e.key})`, base, exp: e };
}

function powerPiece(base: Kx, e: Kx): Piece {
  if (e.key === '1/2') return { text: `sqrt(${piece(base).text})`, prec: Prec.Atom };
  const b = piece(base);
  const x = piece(e);
  return { text: `${wrapped(b, Prec.Atom)}^${wrapped(x, Prec.Atom)}`, prec: Prec.Pow };
}

const negativeExponent = (e: Kx): boolean => splitCoeff(e).q.n < 0n && e.kind !== 'add';

/** `-(x - 1)` prints as `1 - x`: move a minus sign into a sum that has a negative term. */
function absorbSign(q: { n: bigint; d: bigint }, args: readonly Kx[]): [typeof q, readonly Kx[]] {
  if (q.n > 0n) return [q, args];
  const hasMinus = (a: Kx): boolean =>
    a.kind === 'add' && a.args.some((b) => splitCoeff(b).q.n < 0n);
  let at = args.findIndex(hasMinus);
  if (at < 0) {
    at = args.findIndex((a) => {
      const k = a.kind === 'pow' ? intValue(a.exp) : null;
      return a.kind === 'pow' && k !== null && k % 2 !== 0 && hasMinus(a.base);
    });
  }
  if (at < 0) return [q, args];
  const flip = (a: Kx): Kx =>
    a.kind === 'pow' ? { ...a, key: `(neg ${a.key})`, base: negatedSum(a.base) } : negatedSum(a);
  return [{ n: -q.n, d: q.d }, args.map((a, i) => (i === at ? flip(a) : a))];
}

/** The sum with each term negated, without the canonical sign rule. */
function negatedSum(x: Kx): Kx {
  return x.kind === 'add' ? { ...x, key: `(neg ${x.key})`, args: x.args.map((a) => neg(a)) } : x;
}

function productPiece(given: { n: bigint; d: bigint }, factors: readonly Kx[]): Piece {
  const [q, args] = absorbSign(given, factors);
  const top: Piece[] = [];
  const bottom: Piece[] = [];
  const calls: Piece[] = [];
  const sums: Piece[] = [];
  for (const a of regroup(args)) {
    if (a.kind === 'pow' && negativeExponent(a.exp)) {
      const e = neg(a.exp);
      bottom.push(e.key === '1' ? piece(a.base) : powerPiece(a.base, e));
    } else if (a.kind === 'add') sums.push(piece(a));
    else if (a.kind === 'fn') calls.push(piece(a));
    else top.push(a.kind === 'pow' ? powerPiece(a.base, a.exp) : piece(a));
  }
  top.push(...calls, ...sums);
  const n = q.n < 0n ? -q.n : q.n;
  const long = printsAsDecimal(q.d);
  if (long) top.unshift(numberPiece(n, q.d));
  else if (n !== 1n || top.length === 0) top.unshift(numberPiece(n, 1n));
  if (!long && q.d !== 1n) bottom.unshift(numberPiece(q.d, 1n));
  let text = top.map((p) => wrapped(p, Prec.Mul)).join('*');
  if (bottom.length === 1) text += `/${wrapped(bottom[0], Prec.Pow)}`;
  else if (bottom.length > 1) text += `/(${bottom.map((p) => wrapped(p, Prec.Mul)).join('*')})`;
  return q.n < 0n ? { text: `-${text}`, prec: Prec.Add } : { text, prec: Prec.Mul };
}

/** Rank of a term in a printed sum: symbols before numbers, higher powers first. */
function degreeRank(x: Kx): number {
  const { rest } = splitCoeff(x);
  const factors = rest.kind === 'mul' ? rest.args : [rest];
  let total = 0;
  for (const f of factors) {
    if (f.kind === 'num') continue;
    if (f.kind === 'pow') total += f.exp.kind === 'num' ? Number(f.exp.q.n) / Number(f.exp.q.d) : 1;
    else total += f.kind === 'sym' && f.key !== 'pi' ? 1 : 0.5;
  }
  return total;
}

function piece(x: Kx): Piece {
  switch (x.kind) {
    case 'num':
      return numberPiece(x.q.n, x.q.d);
    case 'sym':
      return { text: x.name, prec: Prec.Atom };
    case 'pow': {
      if (negativeExponent(x.exp)) return productPiece({ n: 1n, d: 1n }, [x]);
      const [only] = regroup([x]);
      return only.kind === 'pow' ? powerPiece(only.base, only.exp) : piece(only);
    }
    case 'mul': {
      const { q } = splitCoeff(x);
      return productPiece(q, x.args[0].kind === 'num' ? x.args.slice(1) : x.args);
    }
    case 'add': {
      const ordered = x.args
        .map((a, i) => ({ a, i, rank: degreeRank(a) }))
        .sort((p, r) => r.rank - p.rank || p.i - r.i)
        .map((p) => p.a);
      // Start with a positive term when there is one.
      if (splitCoeff(ordered[0]).q.n < 0n) {
        const at = ordered.findIndex((a) => splitCoeff(a).q.n > 0n);
        if (at > 0) ordered.unshift(...ordered.splice(at, 1));
      }
      let text = '';
      for (const a of ordered) {
        const body = piece(a);
        const negative = body.text.startsWith('-');
        if (text === '') text = body.text;
        else if (negative) text += ` - ${body.text.slice(1)}`;
        else text += ` + ${wrapped(body, Prec.Mul)}`;
      }
      return { text, prec: Prec.Add };
    }
    case 'fn': {
      if (x.name === 'gamma') {
        // gamma(n + 1) of an integer n prints as factorial(n).
        const shifted = sub(x.args[0], ONE);
        if (shifted.kind !== 'num' && isIntegerNode(shifted) && isSimpleShift(shifted)) {
          return { text: `factorial(${piece(shifted).text})`, prec: Prec.Atom };
        }
      }
      if (x.name === 'digamma' && containsSym(x.args[0], 'i')) {
        // The function digamma takes real numbers only, and polygamma complex ones too.
        return { text: `polygamma(0, ${piece(x.args[0]).text})`, prec: Prec.Atom };
      }
      return { text: `${x.name}(${x.args.map((a) => piece(a).text).join(', ')})`, prec: Prec.Atom };
    }
  }
}

const isSimpleShift = (x: Kx): boolean =>
  x.kind !== 'add' || x.args[0].kind !== 'num' || x.args[0].q.n > 0n;

/** The text of a node, in the syntax that `evaluate` and `parse` read. */
export function toText(x: Kx): string {
  return piece(x).text;
}

/** The integer of a node or a RangeError that names the caller. */
export function requireIntegerNode(x: Kx, caller: string, label: string): number {
  const k = intValue(x);
  if (k === null) throw new RangeError(`${caller}: ${label} must be an integer`);
  return k;
}
