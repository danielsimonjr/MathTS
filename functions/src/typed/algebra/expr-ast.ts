/**
 * Symbolic expression AST, exact rational helpers, parser, renderer, and
 * structural utilities for the MathTS CAS simplification and formula
 * manipulation layer.
 *
 * Designed to live inside `functions/src/typed/algebra/` with zero dependency
 * on `cas/` or `factories/` so both `typed/algebra/*` and `cas/*` share one
 * parser, AST, and canonical renderer without import cycles.
 *
 * @packageDocumentation
 */

import { bigintGcd } from '../factorization/integer-poly.js';

/** Exact rational number with a reduced bigint numerator and positive denominator. */
export interface BigRat {
  /** Reduced signed numerator. */
  num: bigint;
  /** Positive denominator. */
  den: bigint;
}

/** Numeric literal or exact rational leaf node. */
export interface NumExpr {
  kind: 'num';
  /** Floating-point value (may be non-exact for large bigints or decimals). */
  value: number;
  /** Exact rational representation when the number is exact over Q. */
  exact?: BigRat;
  /** Original source text for non-exact decimal or scientific literals (e.g. `1e300`, `2.1`). */
  raw?: string;
}

/** Symbolic identifier leaf node. */
export interface SymbolAstExpr {
  kind: 'sym';
  name: string;
}

/** Function application node. */
export interface CallExpr {
  kind: 'call';
  fn: string;
  args: Expr[];
}

/** Unary negation node. */
export interface NegExpr {
  kind: 'neg';
  arg: Expr;
}

/** N-ary additive sum node. */
export interface AddExpr {
  kind: 'add';
  terms: Expr[];
}

/** N-ary multiplicative product node. */
export interface MulExpr {
  kind: 'mul';
  factors: Expr[];
}

/** Binary division node. */
export interface DivExpr {
  kind: 'div';
  num: Expr;
  den: Expr;
}

/** Binary exponentiation node. */
export interface PowExpr {
  kind: 'pow';
  base: Expr;
  exp: Expr;
}

/** Discriminated union of all symbolic expression AST nodes. */
export type Expr =
  NumExpr | SymbolAstExpr | CallExpr | NegExpr | AddExpr | MulExpr | DivExpr | PowExpr;

/** Supported relational comparison operators. */
export type RelationOp = '=' | '==' | '!=' | '<' | '<=' | '>' | '>=';

/** Parsed binary relational expression (`lhs op rhs`). */
export interface ParsedRelation {
  op: RelationOp;
  lhs: string;
  rhs: string;
}

// =============================================================================
// Exact Rational Arithmetic
// =============================================================================

/** Normalize a rational `num / den` to lowest terms with a positive denominator. */
export function bigRat(num: bigint, den: bigint = 1n): BigRat {
  if (den === 0n) {
    throw new RangeError('Division by zero in exact rational arithmetic');
  }
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  if (n === 0n) {
    return { num: 0n, den: 1n };
  }
  const g = bigintGcd(n < 0n ? -n : n, d);
  return { num: n / g, den: d / g };
}

/** Add two exact rationals. */
export function bigRatAdd(a: BigRat, b: BigRat): BigRat {
  return bigRat(a.num * b.den + b.num * a.den, a.den * b.den);
}

/** Subtract two exact rationals. */
export function bigRatSub(a: BigRat, b: BigRat): BigRat {
  return bigRat(a.num * b.den - b.num * a.den, a.den * b.den);
}

/** Multiply two exact rationals. */
export function bigRatMul(a: BigRat, b: BigRat): BigRat {
  return bigRat(a.num * b.num, a.den * b.den);
}

/** Divide two exact rationals. */
export function bigRatDiv(a: BigRat, b: BigRat): BigRat {
  if (b.num === 0n) {
    throw new RangeError('Division by zero in exact rational arithmetic');
  }
  return bigRat(a.num * b.den, a.den * b.num);
}

/** Negate an exact rational. */
export function bigRatNeg(a: BigRat): BigRat {
  return { num: -a.num, den: a.den };
}

/** Raise an exact rational to a small integer power. */
export function bigRatPow(a: BigRat, exp: number): BigRat {
  if (!Number.isInteger(exp)) {
    throw new RangeError('bigRatPow requires an integer exponent');
  }
  if (exp === 0) return { num: 1n, den: 1n };
  if (exp < 0) {
    if (a.num === 0n) throw new RangeError('Division by zero in exact rational power');
    return bigRatPow({ num: a.den, den: a.num }, -exp);
  }
  let baseNum = a.num;
  let baseDen = a.den;
  let resNum = 1n;
  let resDen = 1n;
  let e = exp;
  while (e > 0) {
    if ((e & 1) === 1) {
      resNum *= baseNum;
      resDen *= baseDen;
    }
    e >>= 1;
    if (e > 0) {
      baseNum *= baseNum;
      baseDen *= baseDen;
    }
  }
  return bigRat(resNum, resDen);
}

/** Convert an exact rational to its IEEE-754 number value. */
export function bigRatToNumber(r: BigRat): number {
  return Number(r.num) / Number(r.den);
}

/** Format an exact rational as a string (`3`, `-2/5`). */
export function formatBigRat(r: BigRat): string {
  return r.den === 1n ? r.num.toString() : `${r.num.toString()}/${r.den.toString()}`;
}

/** Check whether two exact rationals are equal. */
export function bigRatEquals(a: BigRat, b: BigRat): boolean {
  return a.num === b.num && a.den === b.den;
}

// =============================================================================
// AST Constructors
// =============================================================================

/** Construct an integer or floating-point `NumExpr`. */
export function numExpr(value: number, exact?: BigRat, raw?: string): NumExpr {
  if (exact !== undefined) {
    return { kind: 'num', value: bigRatToNumber(exact), exact };
  }
  if (Number.isSafeInteger(value)) {
    return { kind: 'num', value, exact: { num: BigInt(value), den: 1n } };
  }
  return raw !== undefined ? { kind: 'num', value, raw } : { kind: 'num', value };
}

/** Construct an exact rational `NumExpr` from a `BigRat`. */
export function ratExpr(r: BigRat): NumExpr {
  return { kind: 'num', value: bigRatToNumber(r), exact: bigRat(r.num, r.den) };
}

/** Construct a symbol node. */
export function symExpr(name: string): SymbolAstExpr {
  return { kind: 'sym', name };
}

/** Construct a function call node. */
export function callExpr(fn: string, args: Expr[]): CallExpr {
  return { kind: 'call', fn, args };
}

/** Construct a unary negation node. */
export function negExpr(arg: Expr): NegExpr {
  return { kind: 'neg', arg };
}

/** Construct a sum node (flattening nested sums). */
export function addExpr(terms: Expr[]): Expr {
  const flat: Expr[] = [];
  for (const t of terms) {
    if (t.kind === 'add') {
      flat.push(...t.terms);
    } else {
      flat.push(t);
    }
  }
  if (flat.length === 0) return numExpr(0);
  if (flat.length === 1) return flat[0];
  return { kind: 'add', terms: flat };
}

/** Construct a product node (flattening nested products). */
export function mulExpr(factors: Expr[]): Expr {
  const flat: Expr[] = [];
  for (const f of factors) {
    if (f.kind === 'mul') {
      flat.push(...f.factors);
    } else {
      flat.push(f);
    }
  }
  if (flat.length === 0) return numExpr(1);
  if (flat.length === 1) return flat[0];
  return { kind: 'mul', factors: flat };
}

/** Construct a quotient node. */
export function divExpr(num: Expr, den: Expr): DivExpr {
  return { kind: 'div', num, den };
}

/** Construct a power node. */
export function powExpr(base: Expr, exp: Expr): PowExpr {
  return { kind: 'pow', base, exp };
}

/** Extract an exact rational from a numeric or unary-negated/rational AST node, or null. */
export function extractExactRat(expr: Expr): BigRat | null {
  if (expr.kind === 'num') {
    return expr.exact ?? null;
  }
  if (expr.kind === 'neg') {
    const inner = extractExactRat(expr.arg);
    return inner === null ? null : bigRatNeg(inner);
  }
  if (expr.kind === 'div') {
    const n = extractExactRat(expr.num);
    const d = extractExactRat(expr.den);
    if (n !== null && d !== null && d.num !== 0n) {
      return bigRatDiv(n, d);
    }
  }
  return null;
}

/** Extract a safe integer from an AST node, or null. */
export function extractInteger(expr: Expr): number | null {
  const r = extractExactRat(expr);
  if (r !== null && r.den === 1n) {
    const n = Number(r.num);
    if (Number.isSafeInteger(n)) return n;
  }
  if (expr.kind === 'num' && Number.isSafeInteger(expr.value)) {
    return expr.value;
  }
  return null;
}

/** True when `expr` is numerically exact 0. */
export function isZeroExpr(expr: Expr): boolean {
  if (expr.kind === 'num') {
    return expr.exact !== undefined ? expr.exact.num === 0n : expr.value === 0;
  }
  return false;
}

/** True when `expr` is numerically exact 1. */
export function isOneExpr(expr: Expr): boolean {
  if (expr.kind === 'num') {
    return expr.exact !== undefined
      ? expr.exact.num === 1n && expr.exact.den === 1n
      : expr.value === 1;
  }
  return false;
}

/** True when `expr` is numerically exact -1. */
export function isNegOneExpr(expr: Expr): boolean {
  if (expr.kind === 'num') {
    return expr.exact !== undefined
      ? expr.exact.num === -1n && expr.exact.den === 1n
      : expr.value === -1;
  }
  if (expr.kind === 'neg') {
    return isOneExpr(expr.arg);
  }
  return false;
}

// =============================================================================
// Recursive-Descent Expression Parser
// =============================================================================

interface Token {
  kind: 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof';
  text: string;
  pos: number;
}

/** Tokenize a mathematical expression string. */
function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen', text: '(', pos: i });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen', text: ')', pos: i });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma', text: ',', pos: i });
      i += 1;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      if (ch === '*' && i + 1 < n && input[i + 1] === '*') {
        tokens.push({ kind: 'op', text: '^', pos: i });
        i += 2;
        continue;
      }
      tokens.push({ kind: 'op', text: ch, pos: i });
      i += 1;
      continue;
    }
    if (
      (ch >= '0' && ch <= '9') ||
      (ch === '.' && i + 1 < n && input[i + 1] >= '0' && input[i + 1] <= '9')
    ) {
      const start = i;
      while (i < n && input[i] >= '0' && input[i] <= '9') i += 1;
      if (i < n && input[i] === '.') {
        i += 1;
        while (i < n && input[i] >= '0' && input[i] <= '9') i += 1;
      }
      if (i < n && (input[i] === 'e' || input[i] === 'E')) {
        let j = i + 1;
        if (j < n && (input[j] === '+' || input[j] === '-')) j += 1;
        if (j < n && input[j] >= '0' && input[j] <= '9') {
          i = j;
          while (i < n && input[i] >= '0' && input[i] <= '9') i += 1;
        }
      }
      tokens.push({ kind: 'num', text: input.slice(start, i), pos: start });
      continue;
    }
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      i += 1;
      while (
        i < n &&
        ((input[i] >= 'a' && input[i] <= 'z') ||
          (input[i] >= 'A' && input[i] <= 'Z') ||
          (input[i] >= '0' && input[i] <= '9') ||
          input[i] === '_')
      ) {
        i += 1;
      }
      tokens.push({ kind: 'ident', text: input.slice(start, i), pos: start });
      continue;
    }
    throw new SyntaxError(`Unexpected character '${ch}' at position ${i} in '${input}'`);
  }
  tokens.push({ kind: 'eof', text: '', pos: n });
  return tokens;
}

/**
 * Parse a mathematical expression string into a strongly-typed {@link Expr} AST.
 *
 * Supports integers, decimals, scientific notation, identifiers, function calls,
 * unary `+/-`, binary `+`, `-`, `*`, `/`, `^` (right-associative, higher
 * precedence than unary minus so `-x^2` parses as `-(x^2)`), `**` as alias for
 * `^`, parentheses, and implicit multiplication (`2x`, `2(x+1)`, `(a)(b)`).
 *
 * @param input - Mathematical expression string
 * @returns Parsed symbolic expression AST
 * @throws TypeError if `input` is not a string
 * @throws SyntaxError if `input` is empty or syntactically invalid
 */
export function parseExpr(input: string): Expr {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected an expression string, got ${typeof input}`);
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    throw new SyntaxError('Expression cannot be empty');
  }
  const tokens = tokenize(trimmed);
  let pos = 0;

  const peek = (): Token => tokens[pos];
  const consume = (): Token => {
    const t = tokens[pos];
    pos += 1;
    return t;
  };

  function parseSum(): Expr {
    const terms: Expr[] = [parseProduct()];
    while (peek().kind === 'op' && (peek().text === '+' || peek().text === '-')) {
      const op = consume().text;
      const right = parseProduct();
      terms.push(op === '+' ? right : negExpr(right));
    }
    return addExpr(terms);
  }

  function canStartImplicitMul(tok: Token): boolean {
    return tok.kind === 'ident' || tok.kind === 'lparen';
  }

  function parseProduct(): Expr {
    let left = parseUnary();
    for (;;) {
      const next = peek();
      if (next.kind === 'op' && next.text === '*') {
        consume();
        const right = parseUnary();
        left = mulExpr([left, right]);
      } else if (next.kind === 'op' && next.text === '/') {
        consume();
        const right = parseUnary();
        left = divExpr(left, right);
      } else if (canStartImplicitMul(next) && (left.kind === 'num' || left.kind === 'pow')) {
        const right = parsePower();
        left = mulExpr([left, right]);
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): Expr {
    if (peek().kind === 'op' && peek().text === '+') {
      consume();
      return parseUnary();
    }
    if (peek().kind === 'op' && peek().text === '-') {
      consume();
      const arg = parseUnary();
      return negExpr(arg);
    }
    return parsePower();
  }

  function parsePower(): Expr {
    const base = parseAtom();
    if (peek().kind === 'op' && peek().text === '^') {
      consume();
      const exp = parseUnary();
      return powExpr(base, exp);
    }
    return base;
  }

  function parseAtom(): Expr {
    const tok = peek();
    if (tok.kind === 'num') {
      consume();
      if (/^\d+$/.test(tok.text)) {
        const bi = BigInt(tok.text);
        return { kind: 'num', value: Number(tok.text), exact: { num: bi, den: 1n } };
      }
      const value = Number(tok.text);
      return { kind: 'num', value, raw: tok.text };
    }
    if (tok.kind === 'ident') {
      consume();
      if (peek().kind === 'lparen') {
        consume();
        const args: Expr[] = [];
        if (peek().kind !== 'rparen') {
          args.push(parseSum());
          while (peek().kind === 'comma') {
            consume();
            args.push(parseSum());
          }
        }
        if (peek().kind !== 'rparen') {
          throw new SyntaxError(`Expected ')' after arguments of '${tok.text}' in '${input}'`);
        }
        consume();
        return callExpr(tok.text, args);
      }
      return symExpr(tok.text);
    }
    if (tok.kind === 'lparen') {
      consume();
      const inner = parseSum();
      if (peek().kind !== 'rparen') {
        throw new SyntaxError(`Unclosed '(' at position ${tok.pos} in '${input}'`);
      }
      consume();
      // Support implicit multiplication after closing paren: (a+b)(c+d)
      if (peek().kind === 'lparen') {
        const right = parseAtom();
        return mulExpr([inner, right]);
      }
      return inner;
    }
    throw new SyntaxError(
      `Unexpected token '${tok.text || 'EOF'}' at position ${tok.pos} in '${input}'`
    );
  }

  const ast = parseSum();
  if (peek().kind !== 'eof') {
    throw new SyntaxError(
      `Unexpected trailing token '${peek().text}' at position ${peek().pos} in '${input}'`
    );
  }
  return ast;
}

/** Try to parse an expression string; returns null on syntax error. */
export function tryParseExpr(input: string): Expr | null {
  try {
    return parseExpr(input);
  } catch {
    return null;
  }
}

// =============================================================================
// Canonical Pretty-Printer
// =============================================================================

const PREC_ADD = 1;
const PREC_MUL = 2;
const PREC_UNARY = 3;
const PREC_POW = 4;
const PREC_ATOM = 5;

function precedence(e: Expr): number {
  switch (e.kind) {
    case 'num':
      if (e.exact !== undefined && e.exact.den !== 1n) return PREC_MUL;
      return e.value < 0 ? PREC_UNARY : PREC_ATOM;
    case 'sym':
    case 'call':
      return PREC_ATOM;
    case 'neg':
      return PREC_UNARY;
    case 'add':
      return PREC_ADD;
    case 'mul':
    case 'div':
      return PREC_MUL;
    case 'pow':
      return PREC_POW;
  }
}

function formatNumberNode(e: NumExpr): string {
  if (e.raw !== undefined) {
    return e.raw;
  }
  if (e.exact !== undefined) {
    return formatBigRat(e.exact);
  }
  if (Object.is(e.value, -0)) return '0';
  return String(e.value);
}

function isNegativeTerm(e: Expr): { neg: true; positive: Expr } | { neg: false } {
  if (e.kind === 'neg') {
    return { neg: true, positive: e.arg };
  }
  if (e.kind === 'num') {
    if (e.exact !== undefined && e.exact.num < 0n) {
      return { neg: true, positive: ratExpr(bigRatNeg(e.exact)) };
    }
    if (e.exact === undefined && e.value < 0) {
      const raw = e.raw?.startsWith('-') ? e.raw.slice(1) : undefined;
      return { neg: true, positive: numExpr(-e.value, undefined, raw) };
    }
  }
  if (e.kind === 'mul' && e.factors.length > 0) {
    const first = e.factors[0];
    const check = isNegativeTerm(first);
    if (check.neg) {
      const rest = e.factors.slice(1);
      const pos = isOneExpr(check.positive) ? mulExpr(rest) : mulExpr([check.positive, ...rest]);
      return { neg: true, positive: pos };
    }
  }
  if (e.kind === 'div') {
    const check = isNegativeTerm(e.num);
    if (check.neg) {
      return { neg: true, positive: divExpr(check.positive, e.den) };
    }
  }
  return { neg: false };
}

/** Options controlling AST rendering style. */
export interface ExprRenderOptions {
  /** Spacing around `*` operator (default `'*'`; pass `' * '` when needed). */
  mulSep?: string;
}

/**
 * Render an {@link Expr} AST into a canonical, evaluable MathTS expression string.
 *
 * @param expr - Symbolic expression AST
 * @param options - Optional rendering preferences
 * @returns Canonical expression string
 */
export function renderExpr(expr: Expr, options?: ExprRenderOptions): string {
  const mulSep = options?.mulSep ?? '*';

  function render(node: Expr, parentPrec: number, isRightChild = false): string {
    switch (node.kind) {
      case 'num': {
        const s = formatNumberNode(node);
        const p = precedence(node);
        if (
          p < parentPrec ||
          (isRightChild && p === parentPrec && node.exact !== undefined && node.exact.den !== 1n)
        ) {
          return `(${s})`;
        }
        return s;
      }
      case 'sym':
        return node.name;
      case 'call':
        return `${node.fn}(${node.args.map((a) => render(a, 0)).join(', ')})`;
      case 'neg': {
        const inner =
          node.arg.kind === 'add' || node.arg.kind === 'neg'
            ? `(${render(node.arg, 0)})`
            : render(node.arg, PREC_UNARY);
        const text = `-${inner}`;
        return PREC_UNARY < parentPrec ? `(${text})` : text;
      }
      case 'add': {
        if (node.terms.length === 0) return '0';
        const parts: string[] = [];
        for (let i = 0; i < node.terms.length; i += 1) {
          const term = node.terms[i];
          if (i === 0) {
            parts.push(render(term, PREC_ADD));
          } else {
            const neg = isNegativeTerm(term);
            if (neg.neg) {
              const pStr =
                neg.positive.kind === 'add'
                  ? `(${render(neg.positive, 0)})`
                  : render(neg.positive, PREC_ADD);
              parts.push(`- ${pStr}`);
            } else {
              parts.push(`+ ${render(term, PREC_ADD)}`);
            }
          }
        }
        const text = parts.join(' ');
        return PREC_ADD < parentPrec || (isRightChild && PREC_ADD === parentPrec)
          ? `(${text})`
          : text;
      }
      case 'mul': {
        if (node.factors.length === 0) return '1';
        if (node.factors.length >= 2 && isNegOneExpr(node.factors[0])) {
          const rest = mulExpr(node.factors.slice(1));
          const inner = rest.kind === 'add' ? `(${render(rest, 0)})` : render(rest, PREC_MUL);
          const text = `-${inner}`;
          return PREC_UNARY < parentPrec ? `(${text})` : text;
        }
        // Check for rational coefficient n/d * rest -> (n*rest)/d when cleaner, or keep n/d*rest
        const rendered = node.factors.map((f, idx) => {
          if (f.kind === 'add') return `(${render(f, 0)})`;
          if (f.kind === 'div') return `(${render(f, 0)})`;
          if (f.kind === 'num' && f.exact !== undefined && f.exact.den !== 1n) {
            return idx === 0 && node.factors.length === 1
              ? formatBigRat(f.exact)
              : `(${formatBigRat(f.exact)})`;
          }
          if (idx > 0 && isNegativeTerm(f).neg) return `(${render(f, 0)})`;
          return render(f, PREC_MUL);
        });
        const text = rendered.join(mulSep);
        return PREC_MUL < parentPrec || (isRightChild && PREC_MUL === parentPrec)
          ? `(${text})`
          : text;
      }
      case 'div': {
        const numStr =
          node.num.kind === 'add' || node.num.kind === 'div'
            ? `(${render(node.num, 0)})`
            : render(node.num, PREC_MUL);
        const denNeedsParens =
          node.den.kind === 'add' ||
          node.den.kind === 'mul' ||
          node.den.kind === 'div' ||
          node.den.kind === 'neg' ||
          (node.den.kind === 'num' &&
            ((node.den.exact !== undefined &&
              (node.den.exact.den !== 1n || node.den.exact.num < 0n)) ||
              node.den.value < 0));
        const denStr = denNeedsParens ? `(${render(node.den, 0)})` : render(node.den, PREC_POW);
        const text = `${numStr}/${denStr}`;
        return PREC_MUL < parentPrec || (isRightChild && PREC_MUL === parentPrec)
          ? `(${text})`
          : text;
      }
      case 'pow': {
        const baseNeedsParens =
          node.base.kind === 'add' ||
          node.base.kind === 'mul' ||
          node.base.kind === 'div' ||
          node.base.kind === 'neg' ||
          node.base.kind === 'pow' ||
          (node.base.kind === 'num' &&
            ((node.base.exact !== undefined &&
              (node.base.exact.den !== 1n || node.base.exact.num < 0n)) ||
              node.base.value < 0));
        const baseStr = baseNeedsParens ? `(${render(node.base, 0)})` : render(node.base, PREC_POW);
        const expNeedsParens =
          node.exp.kind === 'add' ||
          node.exp.kind === 'mul' ||
          node.exp.kind === 'div' ||
          node.exp.kind === 'neg' ||
          (node.exp.kind === 'num' &&
            ((node.exp.exact !== undefined &&
              (node.exp.exact.den !== 1n || node.exp.exact.num < 0n)) ||
              node.exp.value < 0));
        const expStr = expNeedsParens ? `(${render(node.exp, 0)})` : render(node.exp, PREC_POW);
        const text = `${baseStr}^${expStr}`;
        return PREC_POW < parentPrec ? `(${text})` : text;
      }
    }
  }

  return render(expr, 0);
}

// =============================================================================
// Structural Utilities (Equality, Ordering, Size, Variables, Substitution)
// =============================================================================

/** Deep structural equality of two AST nodes. */
export function exprEquals(a: Expr, b: Expr): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'num': {
      const bn = b as NumExpr;
      if (a.exact !== undefined && bn.exact !== undefined) {
        return bigRatEquals(a.exact, bn.exact);
      }
      return a.value === bn.value && a.raw === bn.raw;
    }
    case 'sym':
      return a.name === (b as SymbolAstExpr).name;
    case 'call': {
      const bc = b as CallExpr;
      return (
        a.fn === bc.fn &&
        a.args.length === bc.args.length &&
        a.args.every((arg, i) => exprEquals(arg, bc.args[i]))
      );
    }
    case 'neg':
      return exprEquals(a.arg, (b as NegExpr).arg);
    case 'add': {
      const ba = b as AddExpr;
      return (
        a.terms.length === ba.terms.length && a.terms.every((t, i) => exprEquals(t, ba.terms[i]))
      );
    }
    case 'mul': {
      const bm = b as MulExpr;
      return (
        a.factors.length === bm.factors.length &&
        a.factors.every((f, i) => exprEquals(f, bm.factors[i]))
      );
    }
    case 'div': {
      const bd = b as DivExpr;
      return exprEquals(a.num, bd.num) && exprEquals(a.den, bd.den);
    }
    case 'pow': {
      const bp = b as PowExpr;
      return exprEquals(a.base, bp.base) && exprEquals(a.exp, bp.exp);
    }
  }
}

const KIND_ORDER: Record<Expr['kind'], number> = {
  num: 0,
  sym: 1,
  pow: 2,
  call: 3,
  mul: 4,
  div: 5,
  add: 6,
  neg: 7,
};

/** Total deterministic ordering over AST nodes for canonical term/factor sorting. */
export function exprCompare(a: Expr, b: Expr): number {
  if (a.kind !== b.kind) return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
  switch (a.kind) {
    case 'num': {
      const bn = b as NumExpr;
      if (a.value !== bn.value) return a.value < bn.value ? -1 : 1;
      return (a.raw ?? '').localeCompare(bn.raw ?? '');
    }
    case 'sym':
      return a.name.localeCompare((b as SymbolAstExpr).name);
    case 'call': {
      const bc = b as CallExpr;
      if (a.fn !== bc.fn) return a.fn.localeCompare(bc.fn);
      if (a.args.length !== bc.args.length) return a.args.length - bc.args.length;
      for (let i = 0; i < a.args.length; i += 1) {
        const c = exprCompare(a.args[i], bc.args[i]);
        if (c !== 0) return c;
      }
      return 0;
    }
    case 'neg':
      return exprCompare(a.arg, (b as NegExpr).arg);
    case 'add': {
      const ba = b as AddExpr;
      if (a.terms.length !== ba.terms.length) return a.terms.length - ba.terms.length;
      for (let i = 0; i < a.terms.length; i += 1) {
        const c = exprCompare(a.terms[i], ba.terms[i]);
        if (c !== 0) return c;
      }
      return 0;
    }
    case 'mul': {
      const bm = b as MulExpr;
      if (a.factors.length !== bm.factors.length) return a.factors.length - bm.factors.length;
      for (let i = 0; i < a.factors.length; i += 1) {
        const c = exprCompare(a.factors[i], bm.factors[i]);
        if (c !== 0) return c;
      }
      return 0;
    }
    case 'div': {
      const bd = b as DivExpr;
      const cn = exprCompare(a.num, bd.num);
      return cn !== 0 ? cn : exprCompare(a.den, bd.den);
    }
    case 'pow': {
      const bp = b as PowExpr;
      const cb = exprCompare(a.base, bp.base);
      return cb !== 0 ? cb : exprCompare(a.exp, bp.exp);
    }
  }
}

/** Count total AST nodes (structural size). */
export function exprSize(expr: Expr): number {
  switch (expr.kind) {
    case 'num':
    case 'sym':
      return 1;
    case 'neg':
      return 1 + exprSize(expr.arg);
    case 'call':
      return 1 + expr.args.reduce((acc, a) => acc + exprSize(a), 0);
    case 'add':
      return 1 + expr.terms.reduce((acc, t) => acc + exprSize(t), 0);
    case 'mul':
      return 1 + expr.factors.reduce((acc, f) => acc + exprSize(f), 0);
    case 'div':
      return 1 + exprSize(expr.num) + exprSize(expr.den);
    case 'pow':
      return 1 + exprSize(expr.base) + exprSize(expr.exp);
  }
}

/** Count leaf nodes (numbers, symbols, and function heads). */
export function exprLeafCount(expr: Expr): number {
  switch (expr.kind) {
    case 'num':
    case 'sym':
      return 1;
    case 'neg':
      return 1 + exprLeafCount(expr.arg);
    case 'call':
      return 1 + expr.args.reduce((acc, a) => acc + exprLeafCount(a), 0);
    case 'add':
      return expr.terms.reduce((acc, t) => acc + exprLeafCount(t), 0);
    case 'mul':
      return expr.factors.reduce((acc, f) => acc + exprLeafCount(f), 0);
    case 'div':
      return exprLeafCount(expr.num) + exprLeafCount(expr.den);
    case 'pow':
      return exprLeafCount(expr.base) + exprLeafCount(expr.exp);
  }
}

/** Known mathematical constants that are not free variables. */
export const CONST_SYMBOLS = new Set(['pi', 'e', 'i', 'Infinity', 'NaN', 'true', 'false']);

/** Collect sorted free variable names appearing in an AST. */
export function exprVars(expr: Expr): string[] {
  const vars = new Set<string>();
  function walk(node: Expr): void {
    switch (node.kind) {
      case 'num':
        return;
      case 'sym':
        if (!CONST_SYMBOLS.has(node.name)) vars.add(node.name);
        return;
      case 'neg':
        walk(node.arg);
        return;
      case 'call':
        for (const a of node.args) walk(a);
        return;
      case 'add':
        for (const t of node.terms) walk(t);
        return;
      case 'mul':
        for (const f of node.factors) walk(f);
        return;
      case 'div':
        walk(node.num);
        walk(node.den);
        return;
      case 'pow':
        walk(node.base);
        walk(node.exp);
        return;
    }
  }
  walk(expr);
  return [...vars].sort();
}

/** True when `expr` references symbol `name`. */
export function exprContainsSymbol(expr: Expr, name: string): boolean {
  switch (expr.kind) {
    case 'num':
      return false;
    case 'sym':
      return expr.name === name;
    case 'neg':
      return exprContainsSymbol(expr.arg, name);
    case 'call':
      return expr.args.some((a) => exprContainsSymbol(a, name));
    case 'add':
      return expr.terms.some((t) => exprContainsSymbol(t, name));
    case 'mul':
      return expr.factors.some((f) => exprContainsSymbol(f, name));
    case 'div':
      return exprContainsSymbol(expr.num, name) || exprContainsSymbol(expr.den, name);
    case 'pow':
      return exprContainsSymbol(expr.base, name) || exprContainsSymbol(expr.exp, name);
  }
}

/** Bottom-up AST rewrite pass applying `fn` to every node after rewriting its children. */
export function mapExprBottomUp(expr: Expr, fn: (node: Expr) => Expr): Expr {
  let mapped: Expr;
  switch (expr.kind) {
    case 'num':
    case 'sym':
      mapped = expr;
      break;
    case 'neg':
      mapped = negExpr(mapExprBottomUp(expr.arg, fn));
      break;
    case 'call':
      mapped = callExpr(
        expr.fn,
        expr.args.map((a) => mapExprBottomUp(a, fn))
      );
      break;
    case 'add':
      mapped = addExpr(expr.terms.map((t) => mapExprBottomUp(t, fn)));
      break;
    case 'mul':
      mapped = mulExpr(expr.factors.map((f) => mapExprBottomUp(f, fn)));
      break;
    case 'div':
      mapped = divExpr(mapExprBottomUp(expr.num, fn), mapExprBottomUp(expr.den, fn));
      break;
    case 'pow':
      mapped = powExpr(mapExprBottomUp(expr.base, fn), mapExprBottomUp(expr.exp, fn));
      break;
  }
  return fn(mapped);
}

/** Substitute symbols according to `env` throughout `expr`. */
export function substituteExpr(expr: Expr, env: ReadonlyMap<string, Expr>): Expr {
  return mapExprBottomUp(expr, (node) => {
    if (node.kind === 'sym') {
      const replacement = env.get(node.name);
      if (replacement !== undefined) return replacement;
    }
    return node;
  });
}

/**
 * Evaluate an AST node numerically under real variable bindings `scope`.
 * Returns `NaN` for unknown symbols, complex values, or unsupported calls.
 */
export function evalExprReal(expr: Expr, scope: Record<string, number> = {}): number {
  switch (expr.kind) {
    case 'num':
      return expr.value;
    case 'sym': {
      if (Object.hasOwn(scope, expr.name)) return scope[expr.name];
      if (expr.name === 'pi') return Math.PI;
      if (expr.name === 'e') return Math.E;
      if (expr.name === 'Infinity') return Infinity;
      return NaN;
    }
    case 'neg':
      return -evalExprReal(expr.arg, scope);
    case 'add': {
      let s = 0;
      for (const t of expr.terms) s += evalExprReal(t, scope);
      return s;
    }
    case 'mul': {
      let p = 1;
      for (const f of expr.factors) p *= evalExprReal(f, scope);
      return p;
    }
    case 'div':
      return evalExprReal(expr.num, scope) / evalExprReal(expr.den, scope);
    case 'pow':
      return Math.pow(evalExprReal(expr.base, scope), evalExprReal(expr.exp, scope));
    case 'call': {
      const a = expr.args.map((arg) => evalExprReal(arg, scope));
      if (a.length === 1) {
        const x = a[0];
        switch (expr.fn) {
          case 'sin':
            return Math.sin(x);
          case 'cos':
            return Math.cos(x);
          case 'tan':
            return Math.tan(x);
          case 'cot':
            return 1 / Math.tan(x);
          case 'sec':
            return 1 / Math.cos(x);
          case 'csc':
            return 1 / Math.sin(x);
          case 'asin':
            return Math.asin(x);
          case 'acos':
            return Math.acos(x);
          case 'atan':
            return Math.atan(x);
          case 'sinh':
            return Math.sinh(x);
          case 'cosh':
            return Math.cosh(x);
          case 'tanh':
            return Math.tanh(x);
          case 'coth':
            return 1 / Math.tanh(x);
          case 'sech':
            return 1 / Math.cosh(x);
          case 'csch':
            return 1 / Math.sinh(x);
          case 'asinh':
            return Math.asinh(x);
          case 'acosh':
            return Math.acosh(x);
          case 'atanh':
            return Math.atanh(x);
          case 'exp':
            return Math.exp(x);
          case 'log':
          case 'ln':
            return Math.log(x);
          case 'log2':
            return Math.log2(x);
          case 'log10':
            return Math.log10(x);
          case 'sqrt':
            return Math.sqrt(x);
          case 'cbrt':
            return Math.cbrt(x);
          case 'abs':
            return Math.abs(x);
          case 'floor':
            return Math.floor(x);
          case 'ceil':
            return Math.ceil(x);
          case 'round':
            return Math.round(x);
          case 'fix':
          case 'trunc':
            return Math.trunc(x);
          case 'frac':
            return x - Math.trunc(x);
          case 'sign':
            return Math.sign(x);
          default:
            return NaN;
        }
      }
      if (a.length === 2) {
        switch (expr.fn) {
          case 'atan2':
            return Math.atan2(a[0], a[1]);
          case 'log':
            return Math.log(a[0]) / Math.log(a[1]);
          case 'min':
            return Math.min(a[0], a[1]);
          case 'max':
            return Math.max(a[0], a[1]);
          case 'pow':
            return Math.pow(a[0], a[1]);
          default:
            return NaN;
        }
      }
      return NaN;
    }
  }
}

// =============================================================================
// Relation Splitting (`=`, `==`, `!=`, `<`, `<=`, `>`, `>=`)
// =============================================================================

/**
 * Split a top-level relational expression (`lhs op rhs`) at parenthesis depth 0.
 *
 * Returns `null` when no top-level relational operator exists, or throws if
 * multiple top-level relational operators appear (use {@link parseChainedRelations}
 * for chained relations like `a < x < b`).
 */
export function parseRelation(expr: string): ParsedRelation | null {
  const parts = parseChainedRelations(expr);
  if (parts.ops.length === 0) return null;
  if (parts.ops.length > 1) {
    throw new Error(
      `Expected a single relational operator in '${expr}', found ${parts.ops.length}`
    );
  }
  return {
    op: parts.ops[0],
    lhs: parts.sides[0],
    rhs: parts.sides[1],
  };
}

/**
 * Split a chained relational expression (`a < x <= b` or `a = b = c`) at top-level
 * parenthesis depth 0 into its sides and operators.
 */
export function parseChainedRelations(expr: string): { sides: string[]; ops: RelationOp[] } {
  const sides: string[] = [];
  const ops: RelationOp[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < expr.length) {
    const c = expr[i];
    if (c === '(' || c === '[' || c === '{') {
      depth += 1;
      i += 1;
      continue;
    }
    if (c === ')' || c === ']' || c === '}') {
      depth -= 1;
      i += 1;
      continue;
    }
    if (depth === 0) {
      const two = expr.slice(i, i + 2);
      if (two === '==' || two === '!=' || two === '<=' || two === '>=') {
        sides.push(expr.slice(start, i).trim());
        ops.push(two);
        i += 2;
        start = i;
        continue;
      }
      if (c === '=' || c === '<' || c === '>') {
        sides.push(expr.slice(start, i).trim());
        ops.push(c);
        i += 1;
        start = i;
        continue;
      }
    }
    i += 1;
  }
  sides.push(expr.slice(start).trim());
  return { sides, ops };
}
