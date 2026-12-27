/**
 * Text form of the calculus kernel: read a MathTS expression string into an {@link Ex}, and
 * write an {@link Ex} as a MathTS expression string.
 *
 * Unknown functions keep their call (`y(x)`). A derivative of an unknown function is written
 * `diff(y(x), x, 2)`; the reader also accepts the prime notation `y''(x)` and `y''`.
 *
 * @packageDocumentation
 */
import { callName, operatorName, parseTree, type AstNode } from '../symbolic-core/syntax-tree.js';
import { floatToRat, makeRat, type ExactRat } from '../symbolic-polynomial/exact-mpoly.js';
import { toExprString, type SymInput } from '../symbolic-toolbox/expr-string.js';
import {
  EX_HALF,
  EX_I,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  exAdd,
  exCoeff,
  exDiv,
  exExp,
  exFactors,
  exFn,
  exInt,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSub,
  exSym,
  exTerms,
  type Ex,
} from './ex.js';
import { exDiff } from './ex-calculus.js';

/** The shortest decimal text of `x` as an exact rational, or a small fraction that equals `x`. */
export function exactOfNumber(x: number): Ex {
  if (!Number.isFinite(x)) {
    if (Number.isNaN(x)) throw new TypeError('NaN has no exact value');
    return exMul(exRat(x > 0 ? 1 : -1), exSym('Infinity'));
  }
  if (Number.isInteger(x)) return exRat(BigInt(x));
  const small: ExactRat = floatToRat(x);
  if (Number(small.n) / Number(small.d) === x) return exRat(small.n, small.d);
  const [mantissa, exponent] = x.toString().split('e');
  const [whole, digits = ''] = mantissa.split('.');
  const scale = digits.length - Number(exponent ?? 0);
  const n = BigInt(whole + digits);
  const r = scale >= 0 ? makeRat(n, 10n ** BigInt(scale)) : makeRat(n * 10n ** BigInt(-scale));
  return exRat(r.n, r.d);
}

/** Names of one function or constant in other systems. */
const FUNCTION_ALIASES: Record<string, string> = {
  Ei: 'expIntegralEi',
  ei: 'expIntegralEi',
  Si: 'sinIntegral',
  Ci: 'cosIntegral',
  li: 'logIntegral',
  Li2: 'polylog2',
  heaviside: 'heaviside',
};

/** Rewrite `y''(x)` and `y''` as `diff(y(x), x, 2)`; `variable` names the argument of a bare `y'`. */
export function primesToDiff(text: string, variable?: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text.charCodeAt(i);
    const identStart = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
    if (!identStart) {
      out += text[i];
      i++;
      continue;
    }
    let j = i + 1;
    while (j < text.length) {
      const d = text.charCodeAt(j);
      if ((d >= 65 && d <= 90) || (d >= 97 && d <= 122) || (d >= 48 && d <= 57) || d === 95) j++;
      else break;
    }
    let k = j;
    while (k < text.length && /\s/.test(text[k]!)) k++;
    const primeStart = k;
    while (k < text.length && text[k] === "'") k++;
    if (k === primeStart) {
      out += text.slice(i, j);
      i = j;
      continue;
    }
    const name = text.slice(i, j);
    const primes = k - primeStart;
    let arg: string | undefined;
    let end = k;
    let p = k;
    while (p < text.length && /\s/.test(text[p]!)) p++;
    if (text[p] === '(') {
      let q = p + 1;
      while (q < text.length && /\s/.test(text[q]!)) q++;
      const argStart = q;
      const ac = text.charCodeAt(q);
      if ((ac >= 65 && ac <= 90) || (ac >= 97 && ac <= 122) || ac === 95) {
        q++;
        while (q < text.length) {
          const d = text.charCodeAt(q);
          if ((d >= 65 && d <= 90) || (d >= 97 && d <= 122) || (d >= 48 && d <= 57) || d === 95)
            q++;
          else break;
        }
        let r = q;
        while (r < text.length && /\s/.test(text[r]!)) r++;
        if (text[r] === ')') {
          arg = text.slice(argStart, q);
          end = r + 1;
        }
      }
    }
    const v = arg ?? variable;
    const whole = text.slice(i, end);
    out += v === undefined ? whole : `diff(${name}(${v}), ${v}, ${primes})`;
    i = end;
  }
  return out;
}

/** Read `input` (text, number, `SymExpr`, ...) as a kernel expression. */
export function exParse(input: SymInput, caller: string): Ex {
  let text: string;
  try {
    text = toExprString(input);
  } catch {
    throw new TypeError(`${caller}: expected an expression string, a number or a SymExpr`);
  }
  if (text === '') throw new TypeError(`${caller}: the expression is empty`);
  if (text === 'NaN') throw new TypeError(`${caller}: NaN is not an expression`);
  const tree = parseTree(primesToDiff(text));
  if (tree === null) throw new SyntaxError(`${caller}: cannot parse '${text}'`);
  return exFromAst(tree, caller);
}

/** Convert a syntax tree to a kernel expression. */
export function exFromAst(node: AstNode, caller: string): Ex {
  const sub = (n: AstNode): Ex => exFromAst(n, caller);
  if (node.type === 'ParenthesisNode' && node.content) return sub(node.content);
  if (node.type === 'ConstantNode') {
    if (typeof node.value === 'number') return exactOfNumber(node.value);
    if (typeof node.value === 'bigint') return exRat(node.value);
    throw new TypeError(`${caller}: '${node.toString()}' is not a number`);
  }
  if (node.type === 'SymbolNode' && node.name) return symbolValue(node.name);
  const args = node.args ?? [];
  const op = operatorName(node);
  if (op !== null) {
    switch (op) {
      case 'add':
        return exAdd(...args.map(sub));
      case 'subtract':
        return exSub(sub(args[0]), sub(args[1]));
      case 'multiply':
      case 'dotMultiply':
        return exMul(...args.map(sub));
      case 'divide':
      case 'dotDivide':
        return exDiv(sub(args[0]), sub(args[1]));
      case 'pow':
      case 'dotPow':
        return exPow(sub(args[0]), sub(args[1]));
      case 'unaryMinus':
        return exNeg(sub(args[0]));
      case 'unaryPlus':
        return sub(args[0]);
      case 'factorial':
        return exFn('factorial', sub(args[0]));
      default:
        throw new TypeError(`${caller}: operator '${op}' is not supported in '${node.toString()}'`);
    }
  }
  const name = callName(node);
  if (name !== null) {
    if (name === 'diff') return readDiff(args.map(sub), caller);
    const alias = Object.hasOwn(FUNCTION_ALIASES, name) ? FUNCTION_ALIASES[name] : name;
    if (alias === 'polylog2') return exFn('polylog', exRat(2), ...args.map(sub));
    return exFn(alias, ...args.map(sub));
  }
  throw new TypeError(`${caller}: '${node.toString()}' is not a scalar expression`);
}

function symbolValue(name: string): Ex {
  switch (name) {
    case 'pi':
    case 'PI':
      return EX_PI;
    case 'e':
    case 'E':
      return exExp(EX_ONE);
    case 'i':
    case 'I':
      return EX_I;
    case 'inf':
      return exSym('Infinity');
    case 'SQRT2':
      return exPow(exRat(2), EX_HALF);
    case 'LN2':
      return exFn('log', exRat(2));
    case 'LN10':
      return exFn('log', exRat(10));
    default:
      return exSym(name);
  }
}

function readDiff(args: Ex[], caller: string): Ex {
  let out = args[0];
  if (args.length < 2) throw new TypeError(`${caller}: diff needs an expression and a variable`);
  for (let i = 1; i < args.length; i++) {
    const v = args[i];
    if (v.k !== 'sym') throw new TypeError(`${caller}: diff needs a variable name`);
    const next = args[i + 1];
    const count = next === undefined ? null : exInt(next);
    if (count !== null) i++;
    if (count !== null && count < 0) throw new RangeError(`${caller}: negative derivative order`);
    for (let m = 0; m < (count ?? 1); m++) out = exDiff(out, v.name);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Writer
// ---------------------------------------------------------------------------

const PREC_ADD = 1;
const PREC_MUL = 2;
const PREC_POW = 4;

/** The total degree of a term in its symbols, for a readable order of a sum. */
function degreeOf(e: Ex): number {
  switch (e.k) {
    case 'num':
      return 0;
    case 'sym':
      return e.name === 'pi' || e.name === 'i' ? 0 : 1;
    case 'mul':
      return e.args.reduce((s, a) => s + degreeOf(a), 0);
    case 'pow': {
      const n = e.exp.k === 'num' ? Number(e.exp.n) / Number(e.exp.d) : 0;
      return e.base.k === 'sym' ? n * degreeOf(e.base) : 0;
    }
    default:
      return 0;
  }
}

/** The order of factors in a product: numbers, parameters, powers, then calls. */
function factorRank(e: Ex): number {
  const base = e.k === 'pow' ? e.base : e;
  if (base.k === 'num') return 0;
  if (base.k === 'sym') return base.name === 'pi' ? 1 : 2;
  return base.k === 'add' ? 3 : 4;
}

/** Write `e` as a MathTS expression string. */
export function exText(e: Ex): string {
  return write(e, 0);
}

function wrapIf(text: string, needed: boolean): string {
  return needed ? `(${text})` : text;
}

function write(e: Ex, outer: number): string {
  switch (e.k) {
    case 'num': {
      const text = e.d === 1n ? `${e.n}` : `${e.n} / ${e.d}`;
      const compound = e.d !== 1n;
      return wrapIf(text, (compound && outer >= PREC_MUL) || (e.n < 0n && outer >= PREC_MUL));
    }
    case 'sym':
      return e.name;
    case 'add':
      return wrapIf(writeSum(e.args), outer >= PREC_ADD + 1);
    case 'mul':
      return writeProduct(e, outer);
    case 'pow':
      if (e.exp.k === 'num' && e.exp.n < 0n) return writeProduct(e, outer);
      if (exIs(e.exp, 1, 2)) return `sqrt(${write(e.base, 0)})`;
      return wrapIf(
        `${write(e.base, PREC_POW)}^${e.exp.k === 'num' && e.exp.d === 1n ? e.exp.key : `(${write(e.exp, 0)})`}`,
        outer >= PREC_POW
      );
    case 'fn':
      if (e.name === 'exp' && exIs(e.args[0], 1)) return 'e';
      return `${e.name}(${e.args.map((a) => write(a, 0)).join(', ')})`;
  }
}

function writeSum(terms: readonly Ex[]): string {
  const ordered = [...terms].sort(
    (a, b) =>
      Number(a.k === 'num') - Number(b.k === 'num') ||
      degreeOf(b) - degreeOf(a) ||
      (a.key < b.key ? -1 : 1)
  );
  // A sum reads better when it does not begin with a minus sign.
  const first = ordered.findIndex((t) => exCoeff(t)[0].n > 0n);
  if (first > 0) ordered.unshift(...ordered.splice(first, 1));
  let out = '';
  for (const t of ordered) {
    const negative = exCoeff(t)[0].n < 0n;
    const text = write(negative ? exNeg(t) : t, PREC_ADD);
    if (out === '') out = negative ? `-${wrapIf(text, negative && t.k === 'add')}` : text;
    else out += negative ? ` - ${text}` : ` + ${text}`;
  }
  return out;
}

function writeProduct(e: Ex, outer: number): string {
  const top: Ex[] = [];
  const bottom: Ex[] = [];
  let negative = false;
  for (const f of exFactors(e)) {
    if (f.k === 'num') {
      negative = f.n < 0n;
      const n = negative ? -f.n : f.n;
      if (n !== 1n) top.push(exRat(n));
      if (f.d !== 1n) bottom.push(exRat(f.d));
    } else if (f.k === 'pow' && f.exp.k === 'num' && f.exp.n < 0n) {
      bottom.push(invertForText(f.base, exNeg(f.exp)));
    } else if (f.k === 'pow' && f.exp.k === 'mul' && exCoeff(f.exp)[0].n < 0n) {
      bottom.push(invertForText(f.base, exNeg(f.exp)));
    } else top.push(f);
  }
  joinRoots(top);
  joinRoots(bottom);
  const rank = (a: Ex, b: Ex): number =>
    factorRank(a) - factorRank(b) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  top.sort(rank);
  bottom.sort(rank);
  const list = (fs: Ex[]): string => fs.map((f) => write(f, PREC_MUL)).join(' * ');
  let text = top.length === 0 ? '1' : list(top);
  if (bottom.length === 1) text += ` / ${write(bottom[0], PREC_MUL + 1)}`;
  else if (bottom.length > 1) text += ` / (${list(bottom)})`;
  // 1/3 stands for a number: a product operand such as -(1/3) keeps its sign outside.
  const compound = top.length + bottom.length > 1 || negative || bottom.length > 0;
  if (negative) text = `-${text}`;
  const needs = outer > PREC_MUL || (outer === PREC_MUL && (negative || bottom.length > 0));
  return wrapIf(text, compound && needs);
}

/** Write `sqrt(2)*sqrt(pi)` as `sqrt(2 * pi)`. */
function joinRoots(factors: Ex[]): void {
  const isRoot = (f: Ex): boolean =>
    f.k === 'pow' && exIs(f.exp, 1, 2) && (f.base.k === 'num' || f.base.key === EX_PI.key);
  const roots = factors.filter(isRoot);
  if (roots.length < 2) return;
  const base = exMul(...roots.map((f) => (f.k === 'pow' ? f.base : EX_ONE)));
  const rest = factors.filter((f) => !isRoot(f));
  factors.splice(0, factors.length, ...rest, {
    k: 'pow',
    base,
    exp: EX_HALF,
    key: `^(${base.key},1/2)`,
  });
}

/** `base^exp` for the denominator; it is only written, so no rule applies to it. */
function invertForText(base: Ex, exp: Ex): Ex {
  return exIs(exp, 1) ? base : { k: 'pow', base, exp, key: `^(${base.key},${exp.key})` };
}

/** Terms and signs of `e` for callers that lay out their own text. */
export function exIsNegativeText(e: Ex): boolean {
  return exTerms(e).length === 1 && exCoeff(e)[0].n < 0n;
}

/** The value -1 to the power `n`. */
export function exSignPower(n: number): Ex {
  return n % 2 === 0 ? EX_ONE : EX_NEG_ONE;
}
