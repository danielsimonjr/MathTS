/**
 * Boolean algebra, logical connectives, truth tables, normal forms (DNF/CNF/ANF/NAND/NOR/ESOP),
 * Quine-McCluskey minimization, SAT/tautology checking, and piecewise expansion (#1663).
 *
 * Truth-table ordering follows Wolfram Language convention by default:
 * row `0` is `(true, true, ..., true)` (minterm `2^n - 1`) down to row `2^n - 1` which is
 * `(false, false, ..., false)` (minterm `0`). Minterm/maxterm indices follow standard binary
 * numbering where `m = 0` is `(false, ..., false)` and `m = 2^n - 1` is `(true, ..., true)`,
 * matching both Wolfram `BooleanMinterms` / `BooleanMaxterms` / `BooleanFunction` and SymPy
 * `SOPform` / `POSform`.
 *
 * @packageDocumentation
 */

import {
  isBigNumber,
  isComplex,
  isFraction,
  isUnitValue,
  type BigNumber,
  type Complex,
  type Fraction,
} from '@danielsimonjr/mathts-core';

/** Maximum number of Boolean variables permitted for truth-table operations. */
export const MAX_BOOLEAN_VARIABLES = 20;

/** Supported target normal forms for {@link booleanConvert} and {@link booleanMinimize}. */
export type BooleanNormalForm =
  'DNF' | 'CNF' | 'ANF' | 'NAND' | 'NOR' | 'AND' | 'OR' | 'ESOP' | 'BFF';

/** Abstract syntax tree node for a Boolean formula. */
export type BooleanExprNode =
  | { readonly op: 'const'; readonly value: boolean }
  | { readonly op: 'var'; readonly name: string }
  | { readonly op: 'not'; readonly arg: BooleanExprNode }
  | {
      readonly op: 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'implies' | 'equivalent';
      readonly args: readonly BooleanExprNode[];
    };

/** Structured Boolean function returned by {@link booleanFunction}, {@link booleanCountingFunction}, and {@link booleanConsecutiveFunction}. */
export interface BooleanFunctionObject {
  /** Discriminant tag. */
  readonly type: 'BooleanFunction';
  /** Number of Boolean arguments (`0 <= arity <= 20`). */
  readonly arity: number;
  /** Non-negative exact Wolfram rule index in `[0, 2^(2^arity) - 1]`. */
  readonly index: bigint;
  /** Evaluate the Boolean function on `arity` boolean arguments. */
  evaluate(...args: readonly boolean[]): boolean;
  /** Return the truth table (length `2^arity`) in Wolfram order (`(true,...,true)` first). */
  truthTable(order?: 'wolfram' | 'ascending'): boolean[];
  /** Convert to a minimized DNF {@link BooleanExprNode} over `vars` (default `x0..x{n-1}`). */
  toExpr(vars?: readonly string[]): BooleanExprNode;
}

/** Input accepted by Boolean algebra analysis and conversion functions. */
export type BooleanExprInput =
  string | boolean | BooleanExprNode | BooleanFunctionObject | ((...bits: boolean[]) => boolean);

/** Options for {@link booleanTable}. */
export interface BooleanTableOptions {
  /**
   * Row ordering: `'wolfram'` (default: `(true,...,true)` down to `(false,...,false)`)
   * or `'ascending'` (`(false,...,false)` up to `(true,...,true)`, matching SymPy `truth_table`).
   */
  order?: 'wolfram' | 'ascending';
}

// =============================================================================
// Truthiness & 6 Logical Connectives (Rows 13, 17, 20, 22, 42, 57)
// =============================================================================

/** Type-aware truthiness matching `functions/src/typed/logical.ts`. */
export function isLogicalTruthy(x: unknown): boolean {
  if (x === null || x === undefined) return false;
  if (typeof x === 'boolean') return x;
  if (typeof x === 'number') return x !== 0 && !Number.isNaN(x);
  if (typeof x === 'bigint') return x !== 0n;
  if (isUnitValue(x)) return isLogicalTruthy((x as { value: unknown }).value);
  if (isFraction(x)) return (x as Fraction).numerator !== 0n;
  if (isComplex(x)) {
    const c = x as Complex;
    return c.re !== 0 || c.im !== 0;
  }
  if (isBigNumber(x)) {
    const b = x as BigNumber;
    return !b.isZero() && !b.isNaN();
  }
  return Boolean(x);
}

/**
 * Logical NAND (Wolfram `Nand`): returns `true` if at least one argument is falsy,
 * and `false` if all arguments are truthy.
 *
 * @param args - Truthy/falsy operands
 * @returns `!(args[0] && args[1] && ...)`
 */
export function nand(...args: readonly unknown[]): boolean {
  for (let i = 0; i < args.length; i++) {
    if (!isLogicalTruthy(args[i])) return true;
  }
  return false;
}

/**
 * Logical NOR (Wolfram `Nor`): returns `true` if all arguments are falsy,
 * and `false` if at least one argument is truthy.
 *
 * @param args - Truthy/falsy operands
 * @returns `!(args[0] || args[1] || ...)`
 */
export function nor(...args: readonly unknown[]): boolean {
  for (let i = 0; i < args.length; i++) {
    if (isLogicalTruthy(args[i])) return false;
  }
  return true;
}

/**
 * Logical implication `p -> q` (Wolfram `Implies`): returns `false` only when
 * `p` is truthy and `q` is falsy.
 *
 * @param p - Antecedent
 * @param q - Consequent
 * @returns `!p || q`
 */
export function implies(p: unknown, q: unknown): boolean {
  return !isLogicalTruthy(p) || isLogicalTruthy(q);
}

/**
 * Logical equivalence (biconditional, Wolfram `Equivalent`): returns `true` if
 * all arguments share the same truth value (all truthy or all falsy).
 *
 * @param args - Truthy/falsy operands
 * @returns `true` if all operands have equal truth value
 */
export function equivalent(...args: readonly unknown[]): boolean {
  if (args.length <= 1) return true;
  const first = isLogicalTruthy(args[0]);
  for (let i = 1; i < args.length; i++) {
    if (isLogicalTruthy(args[i]) !== first) return false;
  }
  return true;
}

/**
 * Logical conjunction (n-ary AND, Wolfram `Conjunction`): returns `true` if every
 * argument is truthy (vacuously `true` with 0 arguments).
 *
 * @param args - Truthy/falsy operands
 * @returns `args[0] && args[1] && ...`
 */
export function conjunction(...args: readonly unknown[]): boolean {
  for (let i = 0; i < args.length; i++) {
    if (!isLogicalTruthy(args[i])) return false;
  }
  return true;
}

/**
 * Logical disjunction (n-ary OR, Wolfram `Disjunction`): returns `true` if at least
 * one argument is truthy (`false` with 0 arguments).
 *
 * @param args - Truthy/falsy operands
 * @returns `args[0] || args[1] || ...`
 */
export function disjunction(...args: readonly unknown[]): boolean {
  for (let i = 0; i < args.length; i++) {
    if (isLogicalTruthy(args[i])) return true;
  }
  return false;
}

// =============================================================================
// Boolean Expression Parser, Type Guards, and Bit-Sliced Evaluator
// =============================================================================

function isBooleanFunctionObject(value: unknown): value is BooleanFunctionObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'BooleanFunction' &&
    typeof (value as { arity?: unknown }).arity === 'number' &&
    typeof (value as { index?: unknown }).index === 'bigint'
  );
}

function isBooleanExprNode(value: unknown): value is BooleanExprNode {
  if (typeof value !== 'object' || value === null) return false;
  const op = (value as { op?: unknown }).op;
  if (op === 'const') return typeof (value as { value?: unknown }).value === 'boolean';
  if (op === 'var') return typeof (value as { name?: unknown }).name === 'string';
  if (op === 'not') return isBooleanExprNode((value as { arg?: unknown }).arg);
  if (
    op === 'and' ||
    op === 'or' ||
    op === 'xor' ||
    op === 'nand' ||
    op === 'nor' ||
    op === 'implies' ||
    op === 'equivalent'
  ) {
    const args = (value as { args?: unknown }).args;
    return Array.isArray(args) && args.every(isBooleanExprNode);
  }
  return false;
}

interface BoolToken {
  kind: 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';
  text: string;
}

function tokenizeBooleanExpr(src: string): BoolToken[] {
  const tokens: BoolToken[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const three = src.slice(i, i + 3);
    if (three === '<->' || three === '<=>') {
      tokens.push({ kind: 'op', text: '<->' });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '&&' || two === '/\\') {
      tokens.push({ kind: 'op', text: '&&' });
      i += 2;
      continue;
    }
    if (two === '||' || two === '\\/') {
      tokens.push({ kind: 'op', text: '||' });
      i += 2;
      continue;
    }
    if (two === '->' || two === '=>') {
      tokens.push({ kind: 'op', text: '->' });
      i += 2;
      continue;
    }
    if (ch === '&' || ch === '∧') {
      tokens.push({ kind: 'op', text: '&&' });
      i++;
      continue;
    }
    if (ch === '|' || ch === '∨') {
      tokens.push({ kind: 'op', text: '||' });
      i++;
      continue;
    }
    if (ch === '^' || ch === '⊕') {
      tokens.push({ kind: 'op', text: '^' });
      i++;
      continue;
    }
    if (ch === '!' || ch === '~' || ch === '¬') {
      tokens.push({ kind: 'op', text: '!' });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen', text: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen', text: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma', text: ',' });
      i++;
      continue;
    }
    if (ch === '0' || ch === '1') {
      tokens.push({ kind: 'ident', text: ch });
      i++;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < src.length && /[A-Za-z0-9_]/.test(src[i] as string)) i++;
      tokens.push({ kind: 'ident', text: src.slice(start, i) });
      continue;
    }
    throw new SyntaxError(`Boolean expression: unexpected character '${ch}' in '${src}'`);
  }
  return tokens;
}

/** Parse a Boolean formula string into a {@link BooleanExprNode}. */
function parseBooleanString(src: string): BooleanExprNode {
  const tokens = tokenizeBooleanExpr(src);
  if (tokens.length === 0) {
    throw new SyntaxError('Boolean expression: empty string');
  }
  let pos = 0;

  const peek = (): BoolToken | undefined => tokens[pos];
  const isWordOp = (tok: BoolToken | undefined, word: string): boolean =>
    tok !== undefined &&
    tok.kind === 'ident' &&
    tok.text.toLowerCase() === word &&
    tokens[pos + 1]?.kind !== 'lparen';

  function parseEquiv(): BooleanExprNode {
    const items = [parseImplies()];
    while (peek()?.text === '<->' || isWordOp(peek(), 'equivalent') || isWordOp(peek(), 'iff')) {
      pos++;
      items.push(parseImplies());
    }
    return items.length === 1 ? (items[0] as BooleanExprNode) : { op: 'equivalent', args: items };
  }

  function parseImplies(): BooleanExprNode {
    const left = parseOr();
    if (peek()?.text === '->' || isWordOp(peek(), 'implies')) {
      pos++;
      const right = parseImplies();
      return { op: 'implies', args: [left, right] };
    }
    return left;
  }

  function parseOr(): BooleanExprNode {
    const items = [parseXor()];
    while (peek()?.text === '||' || isWordOp(peek(), 'or')) {
      pos++;
      items.push(parseXor());
    }
    return items.length === 1 ? (items[0] as BooleanExprNode) : { op: 'or', args: items };
  }

  function parseXor(): BooleanExprNode {
    const items = [parseAnd()];
    while (peek()?.text === '^' || isWordOp(peek(), 'xor')) {
      pos++;
      items.push(parseAnd());
    }
    return items.length === 1 ? (items[0] as BooleanExprNode) : { op: 'xor', args: items };
  }

  function parseAnd(): BooleanExprNode {
    const items = [parseUnary()];
    while (peek()?.text === '&&' || isWordOp(peek(), 'and')) {
      pos++;
      items.push(parseUnary());
    }
    return items.length === 1 ? (items[0] as BooleanExprNode) : { op: 'and', args: items };
  }

  function parseUnary(): BooleanExprNode {
    if (peek()?.text === '!' || isWordOp(peek(), 'not')) {
      pos++;
      return { op: 'not', arg: parseUnary() };
    }
    return parsePrimary();
  }

  function parsePrimary(): BooleanExprNode {
    const tok = peek();
    if (!tok) {
      throw new SyntaxError(`Boolean expression: unexpected end of input in '${src}'`);
    }
    if (tok.kind === 'lparen') {
      pos++;
      const inner = parseEquiv();
      if (peek()?.kind !== 'rparen') {
        throw new SyntaxError(`Boolean expression: missing ')' in '${src}'`);
      }
      pos++;
      return inner;
    }
    if (tok.kind === 'ident') {
      pos++;
      const lower = tok.text.toLowerCase();
      if (peek()?.kind === 'lparen') {
        pos++;
        const args: BooleanExprNode[] = [];
        if (peek()?.kind !== 'rparen') {
          args.push(parseEquiv());
          while (peek()?.kind === 'comma') {
            pos++;
            args.push(parseEquiv());
          }
        }
        if (peek()?.kind !== 'rparen') {
          throw new SyntaxError(`Boolean expression: missing ')' after call '${tok.text}'`);
        }
        pos++;
        if (lower === 'not') {
          if (args.length !== 1) {
            throw new SyntaxError('Boolean expression: Not expects exactly 1 argument');
          }
          return { op: 'not', arg: args[0] as BooleanExprNode };
        }
        if (lower === 'and' || lower === 'conjunction') return { op: 'and', args };
        if (lower === 'or' || lower === 'disjunction') return { op: 'or', args };
        if (lower === 'xor') return { op: 'xor', args };
        if (lower === 'nand') return { op: 'nand', args };
        if (lower === 'nor') return { op: 'nor', args };
        if (lower === 'implies') {
          if (args.length !== 2) {
            throw new SyntaxError('Boolean expression: Implies expects exactly 2 arguments');
          }
          return { op: 'implies', args };
        }
        if (lower === 'equivalent') return { op: 'equivalent', args };
        throw new SyntaxError(`Boolean expression: unknown operator '${tok.text}'`);
      }
      if (lower === 'true' || tok.text === '1') return { op: 'const', value: true };
      if (lower === 'false' || tok.text === '0') return { op: 'const', value: false };
      return { op: 'var', name: tok.text };
    }
    throw new SyntaxError(`Boolean expression: unexpected token '${tok.text}' in '${src}'`);
  }

  const ast = parseEquiv();
  if (pos !== tokens.length) {
    throw new SyntaxError(`Boolean expression: unexpected trailing token '${tokens[pos]?.text}'`);
  }
  return ast;
}

/** Collect variable names from a {@link BooleanExprNode}. */
function collectVarsFromAst(node: BooleanExprNode, out: Set<string>): void {
  if (node.op === 'var') {
    out.add(node.name);
    return;
  }
  if (node.op === 'not') {
    collectVarsFromAst(node.arg, out);
    return;
  }
  if (node.op !== 'const') {
    for (let i = 0; i < node.args.length; i++) {
      collectVarsFromAst(node.args[i] as BooleanExprNode, out);
    }
  }
}

/** Validate variable count against {@link MAX_BOOLEAN_VARIABLES}. */
function assertVarCap(count: number, fnName: string): void {
  if (!Number.isSafeInteger(count) || count < 0 || count > MAX_BOOLEAN_VARIABLES) {
    throw new RangeError(
      `${fnName}: number of Boolean variables (${count}) must be an integer between 0 and ${MAX_BOOLEAN_VARIABLES}`
    );
  }
}

/** Validate an explicit variable list. */
function validateVarsList(vars: readonly string[], fnName: string): string[] {
  if (!Array.isArray(vars)) {
    throw new TypeError(`${fnName}: vars must be an array of variable names`);
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (let i = 0; i < vars.length; i++) {
    const v = vars[i];
    if (typeof v !== 'string' || v.length === 0) {
      throw new TypeError(`${fnName}: variable names must be non-empty strings`);
    }
    if (seen.has(v)) {
      throw new RangeError(`${fnName}: duplicate variable name '${v}'`);
    }
    seen.add(v);
    out.push(v);
  }
  assertVarCap(out.length, fnName);
  return out;
}

/** Default variable names `['x0', 'x1', ..., 'x{n-1}']`. */
function defaultVarNames(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `x${i}`);
}

/**
 * Evaluate a {@link BooleanExprNode} across all `2^n` minterm assignments simultaneously
 * using 32-bit bit-sliced words.
 *
 * Bit `m & 31` of word `m >>> 5` holds the truth value on minterm `m` (`0 <= m < 2^n`),
 * where `vars[j]` has value `((m >> (n - 1 - j)) & 1) === 1`.
 */
function evalAstBitSliced(
  node: BooleanExprNode,
  varIndex: Map<string, number>,
  n: number
): Uint32Array {
  const numRows = 1 << n;
  const numWords = Math.max(1, numRows >>> 5);
  const tailMask = n < 5 ? ((1 << numRows) - 1) >>> 0 : 0xffffffff;

  function evalNode(cur: BooleanExprNode): Uint32Array {
    if (cur.op === 'const') {
      const out = new Uint32Array(numWords);
      if (cur.value) {
        out.fill(0xffffffff);
        out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      }
      return out;
    }
    if (cur.op === 'var') {
      const idx = varIndex.get(cur.name);
      if (idx === undefined) {
        throw new RangeError(`Boolean evaluation: variable '${cur.name}' not in variable list`);
      }
      const bitPos = n - 1 - idx; // 0 is LSB (last var), n-1 is MSB (first var)
      const out = new Uint32Array(numWords);
      if (bitPos < 5) {
        let word = 0;
        const limit = Math.min(32, numRows);
        for (let b = 0; b < limit; b++) {
          if (((b >> bitPos) & 1) === 1) word |= 1 << b;
        }
        out.fill(word >>> 0);
        out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      } else {
        const wordBit = bitPos - 5;
        for (let w = 0; w < numWords; w++) {
          out[w] = ((w >> wordBit) & 1) === 1 ? 0xffffffff : 0;
        }
      }
      return out;
    }
    if (cur.op === 'not') {
      const a = evalNode(cur.arg);
      const out = new Uint32Array(numWords);
      for (let w = 0; w < numWords; w++) out[w] = ~(a[w] as number);
      out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      return out;
    }
    if (cur.op === 'and') {
      const out = new Uint32Array(numWords);
      out.fill(0xffffffff);
      out[numWords - 1] = tailMask;
      for (let i = 0; i < cur.args.length; i++) {
        const v = evalNode(cur.args[i] as BooleanExprNode);
        for (let w = 0; w < numWords; w++) out[w] = (out[w] as number) & (v[w] as number);
      }
      return out;
    }
    if (cur.op === 'or') {
      const out = new Uint32Array(numWords);
      for (let i = 0; i < cur.args.length; i++) {
        const v = evalNode(cur.args[i] as BooleanExprNode);
        for (let w = 0; w < numWords; w++) out[w] = (out[w] as number) | (v[w] as number);
      }
      return out;
    }
    if (cur.op === 'xor') {
      const out = new Uint32Array(numWords);
      for (let i = 0; i < cur.args.length; i++) {
        const v = evalNode(cur.args[i] as BooleanExprNode);
        for (let w = 0; w < numWords; w++) out[w] = (out[w] as number) ^ (v[w] as number);
      }
      return out;
    }
    if (cur.op === 'nand') {
      const out = new Uint32Array(numWords);
      out.fill(0xffffffff);
      out[numWords - 1] = tailMask;
      for (let i = 0; i < cur.args.length; i++) {
        const v = evalNode(cur.args[i] as BooleanExprNode);
        for (let w = 0; w < numWords; w++) out[w] = (out[w] as number) & (v[w] as number);
      }
      for (let w = 0; w < numWords; w++) out[w] = ~(out[w] as number);
      out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      return out;
    }
    if (cur.op === 'nor') {
      const out = new Uint32Array(numWords);
      for (let i = 0; i < cur.args.length; i++) {
        const v = evalNode(cur.args[i] as BooleanExprNode);
        for (let w = 0; w < numWords; w++) out[w] = (out[w] as number) | (v[w] as number);
      }
      for (let w = 0; w < numWords; w++) out[w] = ~(out[w] as number);
      out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      return out;
    }
    if (cur.op === 'implies') {
      if (cur.args.length !== 2) {
        throw new RangeError('Boolean evaluation: implies requires exactly 2 operands');
      }
      const a = evalNode(cur.args[0] as BooleanExprNode);
      const b = evalNode(cur.args[1] as BooleanExprNode);
      const out = new Uint32Array(numWords);
      for (let w = 0; w < numWords; w++) out[w] = ~(a[w] as number) | (b[w] as number);
      out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
      return out;
    }
    // equivalent: true iff all operands equal
    if (cur.args.length <= 1) {
      const out = new Uint32Array(numWords);
      out.fill(0xffffffff);
      out[numWords - 1] = tailMask;
      return out;
    }
    const first = evalNode(cur.args[0] as BooleanExprNode);
    const out = new Uint32Array(numWords);
    out.fill(0xffffffff);
    out[numWords - 1] = tailMask;
    for (let i = 1; i < cur.args.length; i++) {
      const v = evalNode(cur.args[i] as BooleanExprNode);
      for (let w = 0; w < numWords; w++) {
        out[w] = (out[w] as number) & ~((first[w] as number) ^ (v[w] as number));
      }
    }
    out[numWords - 1] = (out[numWords - 1] as number) & tailMask;
    return out;
  }

  return evalNode(node);
}

/** Convert a bit-sliced `Uint32Array` (ascending minterm order) to an exact `bigint` in O(2^n). */
function bitsToBigInt(bits: Uint32Array, numRows: number): bigint {
  const numWords = Math.max(1, Math.ceil(numRows / 32));
  let firstNonZero = numWords - 1;
  while (firstNonZero >= 0 && (bits[firstNonZero] ?? 0) === 0) firstNonZero--;
  if (firstNonZero < 0) return 0n;
  const chunks: string[] = [(bits[firstNonZero] as number).toString(16)];
  for (let w = firstNonZero - 1; w >= 0; w--) {
    chunks.push((bits[w] as number).toString(16).padStart(8, '0'));
  }
  return BigInt('0x' + chunks.join(''));
}

/** Convert an exact `bigint` rule index into a bit-sliced `Uint32Array` in O(2^n). */
function bigIntToBits(index: bigint, numRows: number): Uint32Array {
  const numWords = Math.max(1, Math.ceil(numRows / 32));
  const bits = new Uint32Array(numWords);
  if (index === 0n) return bits;
  const hex = index.toString(16);
  let w = 0;
  for (let end = hex.length; end > 0 && w < numWords; end -= 8, w++) {
    const start = Math.max(0, end - 8);
    bits[w] = Number.parseInt(hex.slice(start, end), 16) >>> 0;
  }
  return bits;
}

/** Resolve any {@link BooleanExprInput} into `{ vars, bits }` (bit-sliced ascending minterm table). */
export function resolveToBits(
  expr: BooleanExprInput,
  explicitVars: readonly string[] | undefined,
  fnName: string
): { vars: string[]; bits: Uint32Array } {
  if (typeof expr === 'boolean') {
    const vars = explicitVars ? validateVarsList(explicitVars, fnName) : [];
    const ast: BooleanExprNode = { op: 'const', value: expr };
    const map = new Map(vars.map((v, i) => [v, i]));
    return { vars, bits: evalAstBitSliced(ast, map, vars.length) };
  }
  if (typeof expr === 'string') {
    const ast = parseBooleanString(expr);
    const found = new Set<string>();
    collectVarsFromAst(ast, found);
    const vars = explicitVars ? validateVarsList(explicitVars, fnName) : [...found].sort();
    assertVarCap(vars.length, fnName);
    const map = new Map(vars.map((v, i) => [v, i]));
    for (const v of found) {
      if (!map.has(v)) {
        throw new RangeError(`${fnName}: expression references variable '${v}' not in vars`);
      }
    }
    return { vars, bits: evalAstBitSliced(ast, map, vars.length) };
  }
  if (isBooleanExprNode(expr)) {
    const found = new Set<string>();
    collectVarsFromAst(expr, found);
    const vars = explicitVars ? validateVarsList(explicitVars, fnName) : [...found].sort();
    assertVarCap(vars.length, fnName);
    const map = new Map(vars.map((v, i) => [v, i]));
    for (const v of found) {
      if (!map.has(v)) {
        throw new RangeError(`${fnName}: expression references variable '${v}' not in vars`);
      }
    }
    return { vars, bits: evalAstBitSliced(expr, map, vars.length) };
  }
  if (isBooleanFunctionObject(expr)) {
    const n = expr.arity;
    assertVarCap(n, fnName);
    const vars = explicitVars ? validateVarsList(explicitVars, fnName) : defaultVarNames(n);
    if (vars.length !== n) {
      throw new RangeError(
        `${fnName}: BooleanFunction arity (${n}) does not match vars length (${vars.length})`
      );
    }
    const numRows = 1 << n;
    return { vars, bits: bigIntToBits(expr.index, numRows) };
  }
  if (typeof expr === 'function') {
    const vars = explicitVars
      ? validateVarsList(explicitVars, fnName)
      : defaultVarNames(expr.length);
    const n = vars.length;
    assertVarCap(n, fnName);
    const numRows = 1 << n;
    const numWords = Math.max(1, numRows >>> 5);
    const bits = new Uint32Array(numWords);
    const argBuf = new Array<boolean>(n);
    for (let m = 0; m < numRows; m++) {
      for (let j = 0; j < n; j++) {
        argBuf[j] = ((m >> (n - 1 - j)) & 1) === 1;
      }
      if (expr(...argBuf)) {
        bits[m >>> 5] = (bits[m >>> 5] as number) | (1 << (m & 31));
      }
    }
    return { vars, bits };
  }
  throw new TypeError(
    `${fnName}: expr must be a Boolean expression string, BooleanExprNode, BooleanFunctionObject, boolean, or predicate function`
  );
}

/** Extract minterm list (`0 <= m < 2^n`) where truth bit is `targetBit` (`0` or `1`). */
function extractMinterms(bits: Uint32Array, n: number, targetBit: 0 | 1): number[] {
  const numRows = 1 << n;
  const out: number[] = [];
  for (let m = 0; m < numRows; m++) {
    const bit = ((bits[m >>> 5] as number) >>> (m & 31)) & 1;
    if (bit === targetBit) out.push(m);
  }
  return out;
}

// =============================================================================
// Quine-McCluskey + Exact Petrick / Branch-and-Bound Minimization
// =============================================================================

interface Implicant {
  bits: number;
  mask: number; // 1 = don't-care bit
}

/** Number of 1-bits of a 32-bit word. */
export function popcount32(x: number): number {
  let v = x >>> 0;
  v = v - ((v >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function implicantCovers(imp: Implicant, minterm: number): boolean {
  return (minterm & ~imp.mask) === imp.bits;
}

function implicantLiteralCount(imp: Implicant, n: number): number {
  return n - popcount32(imp.mask);
}

/** Compute prime implicants via Quine-McCluskey merging. */
function computePrimeImplicants(minterms: readonly number[]): Implicant[] {
  const MAX_WORK = 250_000;
  let current: Implicant[] = minterms.map((m) => ({ bits: m, mask: 0 }));
  const primes: Implicant[] = [];
  const primeKeys = new Set<string>();
  let totalSteps = 0;

  while (current.length > 0) {
    // Group by (mask, popcount(bits))
    const byMask = new Map<number, Map<number, number[]>>();
    for (let i = 0; i < current.length; i++) {
      const imp = current[i] as Implicant;
      let groups = byMask.get(imp.mask);
      if (!groups) {
        groups = new Map();
        byMask.set(imp.mask, groups);
      }
      const pc = popcount32(imp.bits);
      let bucket = groups.get(pc);
      if (!bucket) {
        bucket = [];
        groups.set(pc, bucket);
      }
      bucket.push(i);
    }

    const used = new Uint8Array(current.length);
    const next: Implicant[] = [];
    const nextSeen = new Set<string>();

    for (const [mask, groups] of byMask) {
      for (const [pc, idxsA] of groups) {
        const idxsB = groups.get(pc + 1);
        if (!idxsB) continue;
        for (let ai = 0; ai < idxsA.length; ai++) {
          const iA = idxsA[ai] as number;
          const bitsA = (current[iA] as Implicant).bits;
          for (let bi = 0; bi < idxsB.length; bi++) {
            totalSteps++;
            if (totalSteps > MAX_WORK) {
              throw new RangeError(
                'booleanMinimize: Quine-McCluskey prime implicant search exceeded complexity budget'
              );
            }
            const iB = idxsB[bi] as number;
            const bitsB = (current[iB] as Implicant).bits;
            const diff = bitsA ^ bitsB;
            if (diff !== 0 && (diff & (diff - 1)) === 0) {
              used[iA] = 1;
              used[iB] = 1;
              const newBits = bitsA & bitsB;
              const newMask = mask | diff;
              const key = `${newBits}:${newMask}`;
              if (!nextSeen.has(key)) {
                nextSeen.add(key);
                next.push({ bits: newBits, mask: newMask });
              }
            }
          }
        }
      }
    }

    for (let i = 0; i < current.length; i++) {
      if (used[i] === 0) {
        const imp = current[i] as Implicant;
        const key = `${imp.bits}:${imp.mask}`;
        if (!primeKeys.has(key)) {
          primeKeys.add(key);
          primes.push(imp);
        }
      }
    }
    current = next;
  }

  return primes;
}

/** Find a minimum cover of `minterms` using `primes` (essential PIs + exact branch-and-bound). */
function solveMinimumCover(
  minterms: readonly number[],
  primes: readonly Implicant[],
  n: number
): Implicant[] {
  const numM = minterms.length;
  const numP = primes.length;

  // Build coverage sets: coverM[m] = list of prime indices covering minterm m
  const covered = new Uint8Array(numM);
  const chosen = new Set<number>();
  const activePrimes = new Set<number>(Array.from({ length: numP }, (_, i) => i));

  // Precompute coverage bitsets / arrays
  const pCovers: number[][] = Array.from({ length: numP }, (_, pIdx) => {
    const imp = primes[pIdx] as Implicant;
    const list: number[] = [];
    for (let mIdx = 0; mIdx < numM; mIdx++) {
      if (implicantCovers(imp, minterms[mIdx] as number)) list.push(mIdx);
    }
    return list;
  });

  // 1. Iteratively pick essential prime implicants and remove dominated primes
  let changed = true;
  while (changed) {
    changed = false;
    // Essential prime implicants
    for (let mIdx = 0; mIdx < numM; mIdx++) {
      if (covered[mIdx] === 1) continue;
      let uniqueP = -1;
      let count = 0;
      for (const pIdx of activePrimes) {
        if (implicantCovers(primes[pIdx] as Implicant, minterms[mIdx] as number)) {
          uniqueP = pIdx;
          count++;
          if (count > 1) break;
        }
      }
      if (count === 1 && uniqueP !== -1) {
        chosen.add(uniqueP);
        activePrimes.delete(uniqueP);
        for (const cIdx of pCovers[uniqueP] as number[]) covered[cIdx] = 1;
        changed = true;
      }
    }

    // Prune primes that cover nothing uncovered
    for (const pIdx of [...activePrimes]) {
      const rem = (pCovers[pIdx] as number[]).filter((mIdx) => covered[mIdx] === 0);
      if (rem.length === 0) {
        activePrimes.delete(pIdx);
        changed = true;
      }
    }
  }

  // Collect remaining uncovered minterms
  const remainingM: number[] = [];
  for (let mIdx = 0; mIdx < numM; mIdx++) {
    if (covered[mIdx] === 0) remainingM.push(mIdx);
  }
  if (remainingM.length === 0) {
    return [...chosen].map((i) => primes[i] as Implicant);
  }

  // 2. Branch-and-bound on the cyclic core (minimizing term count, tie-break literal count)
  const remPrimes = [...activePrimes];
  const mPos = new Map<number, number>(remainingM.map((m, i) => [m, i]));
  const remPCovers: number[][] = remPrimes.map((pIdx) =>
    (pCovers[pIdx] as number[]).filter((m) => mPos.has(m)).map((m) => mPos.get(m) as number)
  );
  const remPLit: number[] = remPrimes.map((pIdx) =>
    implicantLiteralCount(primes[pIdx] as Implicant, n)
  );
  const mCoveredBy: number[][] = Array.from({ length: remainingM.length }, () => []);
  for (let rp = 0; rp < remPrimes.length; rp++) {
    for (const rm of remPCovers[rp] as number[]) {
      (mCoveredBy[rm] as number[]).push(rp);
    }
  }

  let bestTerms = Infinity;
  let bestLits = Infinity;
  let bestPick: number[] = [];
  let nodes = 0;
  const MAX_BNB_NODES = 100_000;

  const remCovCount = new Int32Array(remainingM.length);
  const curPick: number[] = [];

  function search(uncoveredLeft: number, curTerms: number, curLits: number): void {
    if (curTerms > bestTerms || (curTerms === bestTerms && curLits >= bestLits)) return;
    if (uncoveredLeft === 0) {
      bestTerms = curTerms;
      bestLits = curLits;
      bestPick = curPick.slice();
      return;
    }
    nodes++;
    if (nodes > MAX_BNB_NODES) return;

    // Pick the uncovered minterm with the fewest covering primes (MRV heuristic)
    let pivotM = -1;
    let minOpts = Infinity;
    for (let rm = 0; rm < remainingM.length; rm++) {
      if (remCovCount[rm] === 0) {
        const opts = (mCoveredBy[rm] as number[]).length;
        if (opts < minOpts) {
          minOpts = opts;
          pivotM = rm;
          if (opts <= 2) break;
        }
      }
    }
    if (pivotM === -1) return;

    const candidates = (mCoveredBy[pivotM] as number[]).slice().sort((a, b) => {
      const covDiff = (remPCovers[b] as number[]).length - (remPCovers[a] as number[]).length;
      return covDiff !== 0 ? covDiff : (remPLit[a] as number) - (remPLit[b] as number);
    });

    for (let ci = 0; ci < candidates.length; ci++) {
      const rp = candidates[ci] as number;
      const list = remPCovers[rp] as number[];
      let newlyCovered = 0;
      for (let k = 0; k < list.length; k++) {
        const rm = list[k] as number;
        if (remCovCount[rm] === 0) newlyCovered++;
        remCovCount[rm] = (remCovCount[rm] as number) + 1;
      }
      curPick.push(rp);
      search(uncoveredLeft - newlyCovered, curTerms + 1, curLits + (remPLit[rp] as number));
      curPick.pop();
      for (let k = 0; k < list.length; k++) {
        const rm = list[k] as number;
        remCovCount[rm] = (remCovCount[rm] as number) - 1;
      }
    }
  }

  search(remainingM.length, 0, 0);

  // Fallback greedy cover if branch-and-bound hit budget before completing
  if (bestTerms === Infinity) {
    const greedyCov = new Uint8Array(remainingM.length);
    let left = remainingM.length;
    const picked: number[] = [];
    while (left > 0) {
      let bestRp = -1;
      let bestGain = -1;
      for (let rp = 0; rp < remPrimes.length; rp++) {
        let gain = 0;
        for (const rm of remPCovers[rp] as number[]) {
          if (greedyCov[rm] === 0) gain++;
        }
        if (gain > bestGain) {
          bestGain = gain;
          bestRp = rp;
        }
      }
      if (bestRp === -1) break;
      picked.push(bestRp);
      for (const rm of remPCovers[bestRp] as number[]) {
        if (greedyCov[rm] === 0) {
          greedyCov[rm] = 1;
          left--;
        }
      }
    }
    bestPick = picked;
  }

  const allChosen = [...chosen, ...bestPick.map((rp) => remPrimes[rp] as number)];
  return allChosen.map((i) => primes[i] as Implicant);
}

/** Build a DNF clause node from an implicant (`AND` of literals). */
function implicantToDnfClause(imp: Implicant, vars: readonly string[]): BooleanExprNode {
  const n = vars.length;
  const lits: BooleanExprNode[] = [];
  for (let j = 0; j < n; j++) {
    const bitPos = n - 1 - j;
    if (((imp.mask >> bitPos) & 1) === 1) continue;
    const isPos = ((imp.bits >> bitPos) & 1) === 1;
    const vNode: BooleanExprNode = { op: 'var', name: vars[j] as string };
    lits.push(isPos ? vNode : { op: 'not', arg: vNode });
  }
  if (lits.length === 0) return { op: 'const', value: true };
  if (lits.length === 1) return lits[0] as BooleanExprNode;
  return { op: 'and', args: lits };
}

/** Build a CNF clause node from a maxterm implicant (`OR` of inverted literals). */
function implicantToCnfClause(imp: Implicant, vars: readonly string[]): BooleanExprNode {
  const n = vars.length;
  const lits: BooleanExprNode[] = [];
  for (let j = 0; j < n; j++) {
    const bitPos = n - 1 - j;
    if (((imp.mask >> bitPos) & 1) === 1) continue;
    const isPos = ((imp.bits >> bitPos) & 1) === 1;
    const vNode: BooleanExprNode = { op: 'var', name: vars[j] as string };
    // Maxterm is false at bit=1 -> literal is !v; false at bit=0 -> literal is v
    lits.push(isPos ? { op: 'not', arg: vNode } : vNode);
  }
  if (lits.length === 0) return { op: 'const', value: false };
  if (lits.length === 1) return lits[0] as BooleanExprNode;
  return { op: 'or', args: lits };
}

/** Minimize to DNF AST from bit-sliced truth table. */
function bitsToMinimizedDnf(bits: Uint32Array, vars: readonly string[]): BooleanExprNode {
  const n = vars.length;
  const minterms = extractMinterms(bits, n, 1);
  if (minterms.length === 0) return { op: 'const', value: false };
  if (minterms.length === 1 << n) return { op: 'const', value: true };
  const primes = computePrimeImplicants(minterms);
  const cover = solveMinimumCover(minterms, primes, n);
  cover.sort((a, b) => a.bits - b.bits || a.mask - b.mask);
  const clauses = cover.map((imp) => implicantToDnfClause(imp, vars));
  if (clauses.length === 1) return clauses[0] as BooleanExprNode;
  return { op: 'or', args: clauses };
}

/** Minimize to CNF AST from bit-sliced truth table. */
function bitsToMinimizedCnf(bits: Uint32Array, vars: readonly string[]): BooleanExprNode {
  const n = vars.length;
  const maxterms = extractMinterms(bits, n, 0);
  if (maxterms.length === 0) return { op: 'const', value: true };
  if (maxterms.length === 1 << n) return { op: 'const', value: false };
  const primes = computePrimeImplicants(maxterms);
  const cover = solveMinimumCover(maxterms, primes, n);
  cover.sort((a, b) => a.bits - b.bits || a.mask - b.mask);
  const clauses = cover.map((imp) => implicantToCnfClause(imp, vars));
  if (clauses.length === 1) return clauses[0] as BooleanExprNode;
  return { op: 'and', args: clauses };
}

/** Convert bit-sliced truth table to canonical ANF (Zhegalkin polynomial) via fast Möbius transform. */
function bitsToAnf(bits: Uint32Array, vars: readonly string[]): BooleanExprNode {
  const n = vars.length;
  const size = 1 << n;
  const anf = new Uint8Array(size);
  for (let m = 0; m < size; m++) {
    anf[m] = ((bits[m >>> 5] as number) >>> (m & 31)) & 1;
  }
  for (let bit = 0; bit < n; bit++) {
    const step = 1 << bit;
    for (let mask = 0; mask < size; mask += step << 1) {
      for (let j = 0; j < step; j++) {
        anf[mask + step + j] = (anf[mask + step + j] as number) ^ (anf[mask + j] as number);
      }
    }
  }

  const terms: BooleanExprNode[] = [];
  for (let m = 0; m < size; m++) {
    if (anf[m] === 0) continue;
    if (m === 0) {
      terms.push({ op: 'const', value: true });
      continue;
    }
    const factors: BooleanExprNode[] = [];
    for (let j = 0; j < n; j++) {
      if (((m >> (n - 1 - j)) & 1) === 1) {
        factors.push({ op: 'var', name: vars[j] as string });
      }
    }
    terms.push(
      factors.length === 1 ? (factors[0] as BooleanExprNode) : { op: 'and', args: factors }
    );
  }
  if (terms.length === 0) return { op: 'const', value: false };
  if (terms.length === 1) return terms[0] as BooleanExprNode;
  return { op: 'xor', args: terms };
}

/** Express a minimized DNF using only `nand` operations. */
function dnfToNand(dnf: BooleanExprNode): BooleanExprNode {
  if (dnf.op === 'const' || dnf.op === 'var') return dnf;
  const nandNot = (x: BooleanExprNode): BooleanExprNode => ({ op: 'nand', args: [x, x] });
  const litToNand = (lit: BooleanExprNode): BooleanExprNode =>
    lit.op === 'not' ? nandNot(lit.arg) : lit;
  const clauseNegatedToNand = (clause: BooleanExprNode): BooleanExprNode => {
    if (clause.op === 'and') {
      return { op: 'nand', args: clause.args.map(litToNand) };
    }
    if (clause.op === 'not') return clause.arg;
    return nandNot(clause);
  };
  if (dnf.op === 'or') {
    return { op: 'nand', args: dnf.args.map(clauseNegatedToNand) };
  }
  if (dnf.op === 'and') {
    const inner: BooleanExprNode = { op: 'nand', args: dnf.args.map(litToNand) };
    return nandNot(inner);
  }
  if (dnf.op === 'not') return nandNot(dnf.arg);
  return dnf;
}

/** Express a minimized CNF using only `nor` operations. */
function cnfToNor(cnf: BooleanExprNode): BooleanExprNode {
  if (cnf.op === 'const' || cnf.op === 'var') return cnf;
  const norNot = (x: BooleanExprNode): BooleanExprNode => ({ op: 'nor', args: [x, x] });
  const litToNor = (lit: BooleanExprNode): BooleanExprNode =>
    lit.op === 'not' ? norNot(lit.arg) : lit;
  const clauseNegatedToNor = (clause: BooleanExprNode): BooleanExprNode => {
    if (clause.op === 'or') {
      return { op: 'nor', args: clause.args.map(litToNor) };
    }
    if (clause.op === 'not') return clause.arg;
    return norNot(clause);
  };
  if (cnf.op === 'and') {
    return { op: 'nor', args: cnf.args.map(clauseNegatedToNor) };
  }
  if (cnf.op === 'or') {
    const inner: BooleanExprNode = { op: 'nor', args: cnf.args.map(litToNor) };
    return norNot(inner);
  }
  if (cnf.op === 'not') return norNot(cnf.arg);
  return cnf;
}

/** Rewrite an OR/AND AST using only AND + NOT (`De Morgan`). */
function toAndNotOnly(node: BooleanExprNode): BooleanExprNode {
  if (node.op === 'const' || node.op === 'var') return node;
  if (node.op === 'not') return { op: 'not', arg: toAndNotOnly(node.arg) };
  if (node.op === 'and') return { op: 'and', args: node.args.map(toAndNotOnly) };
  if (node.op === 'or') {
    return {
      op: 'not',
      arg: {
        op: 'and',
        args: node.args.map((a) => {
          const t = toAndNotOnly(a);
          return t.op === 'not' ? t.arg : { op: 'not', arg: t };
        }),
      },
    };
  }
  return node;
}

/** Rewrite an OR/AND AST using only OR + NOT (`De Morgan`). */
function toOrNotOnly(node: BooleanExprNode): BooleanExprNode {
  if (node.op === 'const' || node.op === 'var') return node;
  if (node.op === 'not') return { op: 'not', arg: toOrNotOnly(node.arg) };
  if (node.op === 'or') return { op: 'or', args: node.args.map(toOrNotOnly) };
  if (node.op === 'and') {
    return {
      op: 'not',
      arg: {
        op: 'or',
        args: node.args.map((a) => {
          const t = toOrNotOnly(a);
          return t.op === 'not' ? t.arg : { op: 'not', arg: t };
        }),
      },
    };
  }
  return node;
}

// =============================================================================
// Public Boolean Algebra Exports (Rows 6-9, 26, 29, 37-41)
// =============================================================================

/**
 * Extract the sorted list of distinct variable names occurring in a Boolean expression
 * (Wolfram `BooleanVariables`).
 *
 * @param expr - Boolean expression string, AST node, `BooleanFunctionObject`, or boolean constant
 * @returns Sorted array of distinct variable names
 * @throws TypeError if `expr` is not a valid Boolean expression
 */
export function booleanVariables(expr: BooleanExprInput): string[] {
  if (typeof expr === 'boolean') return [];
  if (typeof expr === 'string') {
    const ast = parseBooleanString(expr);
    const set = new Set<string>();
    collectVarsFromAst(ast, set);
    return [...set].sort();
  }
  if (isBooleanExprNode(expr)) {
    const set = new Set<string>();
    collectVarsFromAst(expr, set);
    return [...set].sort();
  }
  if (isBooleanFunctionObject(expr)) {
    return defaultVarNames(expr.arity);
  }
  if (typeof expr === 'function') {
    return defaultVarNames(expr.length);
  }
  throw new TypeError('booleanVariables: invalid Boolean expression input');
}

/**
 * Compute the truth table of a Boolean expression (Wolfram `BooleanTable`).
 *
 * By default (`order: 'wolfram'`), row `0` corresponds to all variables `true` and row
 * `2^n - 1` corresponds to all variables `false`. Pass `{ order: 'ascending' }` for
 * `(false, ..., false)` first (SymPy `truth_table` order).
 *
 * @param expr - Boolean expression string, AST node, `BooleanFunctionObject`, boolean, or callback
 * @param vars - Optional explicit ordered variable list
 * @param options - Optional `{ order }` (`'wolfram'` or `'ascending'`)
 * @returns Boolean truth-table vector of length `2^vars.length`
 * @throws RangeError if the number of variables exceeds {@link MAX_BOOLEAN_VARIABLES} (20)
 * @throws TypeError if inputs have invalid types
 */
export function booleanTable(
  expr: BooleanExprInput,
  vars?: readonly string[],
  options?: BooleanTableOptions
): boolean[] {
  const { vars: resolvedVars, bits } = resolveToBits(expr, vars, 'booleanTable');
  const order = options?.order ?? 'wolfram';
  if (order !== 'wolfram' && order !== 'ascending') {
    throw new RangeError(`booleanTable: invalid order '${String(order)}'`);
  }
  const n = resolvedVars.length;
  const numRows = 1 << n;
  const out = new Array<boolean>(numRows);
  if (order === 'ascending') {
    for (let m = 0; m < numRows; m++) {
      out[m] = (((bits[m >>> 5] as number) >>> (m & 31)) & 1) === 1;
    }
  } else {
    for (let i = 0; i < numRows; i++) {
      const m = numRows - 1 - i;
      out[i] = (((bits[m >>> 5] as number) >>> (m & 31)) & 1) === 1;
    }
  }
  return out;
}

/** Build a {@link BooleanFunctionObject} from an exact rule index and arity. */
function makeBooleanFunctionObject(index: bigint, arity: number): BooleanFunctionObject {
  const numRows = 1 << arity;
  const maxIndex = (1n << BigInt(numRows)) - 1n;
  if (index < 0n || index > maxIndex) {
    throw new RangeError(`booleanFunction: index ${index} out of range [0, 2^(2^${arity}) - 1]`);
  }
  return {
    type: 'BooleanFunction',
    arity,
    index,
    evaluate(...args: readonly boolean[]): boolean {
      if (args.length !== arity) {
        throw new RangeError(`BooleanFunction: expected ${arity} arguments, got ${args.length}`);
      }
      let m = 0;
      for (let j = 0; j < arity; j++) {
        m = (m << 1) | (isLogicalTruthy(args[j]) ? 1 : 0);
      }
      return ((index >> BigInt(m)) & 1n) === 1n;
    },
    truthTable(order: 'wolfram' | 'ascending' = 'wolfram'): boolean[] {
      const bits = bigIntToBits(index, numRows);
      const out = new Array<boolean>(numRows);
      if (order === 'ascending') {
        for (let m = 0; m < numRows; m++) {
          out[m] = (((bits[m >>> 5] as number) >>> (m & 31)) & 1) === 1;
        }
      } else {
        for (let i = 0; i < numRows; i++) {
          const m = numRows - 1 - i;
          out[i] = (((bits[m >>> 5] as number) >>> (m & 31)) & 1) === 1;
        }
      }
      return out;
    },
    toExpr(vars?: readonly string[]): BooleanExprNode {
      const resolvedVars = vars
        ? validateVarsList(vars, 'BooleanFunction.toExpr')
        : defaultVarNames(arity);
      if (resolvedVars.length !== arity) {
        throw new RangeError(
          `BooleanFunction.toExpr: expected ${arity} variables, got ${resolvedVars.length}`
        );
      }
      const { bits } = resolveToBits(this, resolvedVars, 'BooleanFunction.toExpr');
      return bitsToMinimizedDnf(bits, resolvedVars);
    },
  };
}

/**
 * Construct a Boolean function from a rule index, truth table, or rule list
 * (Wolfram `BooleanFunction`).
 *
 * - `booleanFunction(k, n)`: the `k`-th `n`-variable Boolean function (`0 <= k < 2^(2^n)`),
 *   where bit `m` of `k` gives the output on binary input `m` (`m = 0` is all-false,
 *   `m = 2^n - 1` is all-true).
 * - `booleanFunction(truthValues)`: from a `boolean[]` of length `2^n` (Wolfram order:
 *   index 0 is `(true, ..., true)`).
 * - `booleanFunction(rules)`: from an array of `[inputs, output]` pairs.
 *
 * @param spec - Exact integer/bigint rule index, truth-value vector, or `[inputs, output]` rules
 * @param arity - Required when `spec` is an integer/bigint index (`0 <= arity <= 20`)
 * @returns Structured {@link BooleanFunctionObject}
 * @throws TypeError if `spec` has an invalid type
 * @throws RangeError if `arity > 20`, truth table length is not a power of 2, or index is out of range
 */
export function booleanFunction(
  spec: number | bigint | readonly boolean[] | readonly (readonly [readonly boolean[], boolean])[],
  arity?: number
): BooleanFunctionObject {
  if (typeof spec === 'number' || typeof spec === 'bigint') {
    if (arity === undefined) {
      throw new TypeError('booleanFunction: arity is required when constructing from an index');
    }
    if (typeof arity !== 'number' || !Number.isSafeInteger(arity)) {
      throw new RangeError('booleanFunction: arity must be a non-negative integer');
    }
    assertVarCap(arity, 'booleanFunction');
    if (typeof spec === 'number' && !Number.isSafeInteger(spec)) {
      throw new RangeError('booleanFunction: numeric index must be a safe non-negative integer');
    }
    const idx = typeof spec === 'bigint' ? spec : BigInt(spec);
    return makeBooleanFunctionObject(idx, arity);
  }

  if (Array.isArray(spec)) {
    if (spec.length === 0) {
      throw new RangeError('booleanFunction: truth table or rules list must be non-empty');
    }
    // Check if rule pairs `[boolean[], boolean][]`
    if (Array.isArray(spec[0])) {
      const rules = spec as readonly (readonly [readonly boolean[], boolean])[];
      const firstTuple = rules[0]?.[0];
      if (!Array.isArray(firstTuple)) {
        throw new TypeError('booleanFunction: rules must be [boolean[], boolean] pairs');
      }
      const n = arity ?? firstTuple.length;
      assertVarCap(n, 'booleanFunction');
      const numRows = 1 << n;
      const bits = new Uint32Array(Math.max(1, Math.ceil(numRows / 32)));
      for (let i = 0; i < rules.length; i++) {
        const pair = rules[i];
        if (!Array.isArray(pair) || pair.length !== 2 || !Array.isArray(pair[0])) {
          throw new TypeError(`booleanFunction: invalid rule at index ${i}`);
        }
        const inputs = pair[0];
        if (inputs.length !== n) {
          throw new RangeError(`booleanFunction: rule ${i} input length must equal ${n}`);
        }
        let m = 0;
        for (let j = 0; j < n; j++) {
          m = (m << 1) | (isLogicalTruthy(inputs[j]) ? 1 : 0);
        }
        const w = m >>> 5;
        const bit = 1 << (m & 31);
        if (isLogicalTruthy(pair[1])) {
          bits[w] = (bits[w] as number) | bit;
        } else {
          bits[w] = (bits[w] as number) & ~bit;
        }
      }
      return makeBooleanFunctionObject(bitsToBigInt(bits, numRows), n);
    }

    // Truth table array (length 2^n, Wolfram order: index 0 = all true)
    const table = spec as readonly boolean[];
    const len = table.length;
    if ((len & (len - 1)) !== 0) {
      throw new RangeError(`booleanFunction: truth table length (${len}) must be a power of 2`);
    }
    let n = 0;
    let tmp = len;
    while (tmp > 1) {
      tmp >>= 1;
      n++;
    }
    assertVarCap(n, 'booleanFunction');
    const bits = new Uint32Array(Math.max(1, Math.ceil(len / 32)));
    for (let i = 0; i < len; i++) {
      if (isLogicalTruthy(table[i])) {
        const m = len - 1 - i;
        bits[m >>> 5] = (bits[m >>> 5] as number) | (1 << (m & 31));
      }
    }
    return makeBooleanFunctionObject(bitsToBigInt(bits, len), n);
  }

  throw new TypeError('booleanFunction: invalid specification');
}

/** Parse a minterm/maxterm specification (integer index or bit-vector) into an integer bitmask. */
function parseTermIndex(
  entry: number | readonly (0 | 1 | boolean)[],
  n: number,
  fnName: string
): number {
  const maxVal = (1 << n) - 1;
  if (typeof entry === 'number') {
    if (!Number.isSafeInteger(entry) || entry < 0 || entry > maxVal) {
      throw new RangeError(`${fnName}: term index ${entry} out of range [0, ${maxVal}]`);
    }
    return entry;
  }
  if (Array.isArray(entry)) {
    if (entry.length !== n) {
      throw new RangeError(`${fnName}: bit vector length (${entry.length}) must equal ${n}`);
    }
    let mask = 0;
    for (let j = 0; j < n; j++) {
      const b = entry[j];
      if (b !== 0 && b !== 1 && typeof b !== 'boolean') {
        throw new TypeError(`${fnName}: bit vector entries must be 0, 1, or boolean`);
      }
      mask = (mask << 1) | (b === 1 || b === true ? 1 : 0);
    }
    return mask;
  }
  throw new TypeError(`${fnName}: each term must be an integer index or bit vector`);
}

/**
 * Construct the canonical DNF (sum of minterms) for the specified minterm indices or
 * bit vectors over `vars` (Wolfram `BooleanMinterms`).
 *
 * Minterm `0` corresponds to all variables `false` (`!x0 && ... && !x{n-1}`), and
 * minterm `2^n - 1` corresponds to all variables `true` (`x0 && ... && x{n-1}`).
 *
 * @param indices - Array of minterm indices (`0..2^n - 1`) or binary vectors of length `n`
 * @param vars - Ordered variable names
 * @returns Canonical DNF {@link BooleanExprNode}
 * @throws TypeError if `indices` or `vars` have invalid types
 * @throws RangeError if `vars.length > 20` or any index is out of range
 */
export function booleanMinterms(
  indices: readonly (number | readonly (0 | 1 | boolean)[])[],
  vars: readonly string[]
): BooleanExprNode {
  if (!Array.isArray(indices)) {
    throw new TypeError('booleanMinterms: indices must be an array');
  }
  const cleanVars = validateVarsList(vars, 'booleanMinterms');
  const n = cleanVars.length;
  if (indices.length === 0) return { op: 'const', value: false };

  const unique = new Set<number>();
  for (let i = 0; i < indices.length; i++) {
    unique.add(
      parseTermIndex(indices[i] as number | readonly (0 | 1 | boolean)[], n, 'booleanMinterms')
    );
  }
  const sorted = [...unique].sort((a, b) => a - b);
  const clauses = sorted.map((m) => implicantToDnfClause({ bits: m, mask: 0 }, cleanVars));
  return clauses.length === 1 ? (clauses[0] as BooleanExprNode) : { op: 'or', args: clauses };
}

/**
 * Construct the canonical CNF (product of maxterms) for the specified maxterm indices or
 * bit vectors over `vars` (Wolfram `BooleanMaxterms`).
 *
 * Maxterm `m` is the unique clause that evaluates to `false` on binary assignment `m`.
 *
 * @param indices - Array of maxterm indices (`0..2^n - 1`) or binary vectors of length `n`
 * @param vars - Ordered variable names
 * @returns Canonical CNF {@link BooleanExprNode}
 * @throws TypeError if `indices` or `vars` have invalid types
 * @throws RangeError if `vars.length > 20` or any index is out of range
 */
export function booleanMaxterms(
  indices: readonly (number | readonly (0 | 1 | boolean)[])[],
  vars: readonly string[]
): BooleanExprNode {
  if (!Array.isArray(indices)) {
    throw new TypeError('booleanMaxterms: indices must be an array');
  }
  const cleanVars = validateVarsList(vars, 'booleanMaxterms');
  const n = cleanVars.length;
  if (indices.length === 0) return { op: 'const', value: true };

  const unique = new Set<number>();
  for (let i = 0; i < indices.length; i++) {
    unique.add(
      parseTermIndex(indices[i] as number | readonly (0 | 1 | boolean)[], n, 'booleanMaxterms')
    );
  }
  const sorted = [...unique].sort((a, b) => a - b);
  const clauses = sorted.map((m) => implicantToCnfClause({ bits: m, mask: 0 }, cleanVars));
  return clauses.length === 1 ? (clauses[0] as BooleanExprNode) : { op: 'and', args: clauses };
}

/** Parse a Wolfram count/run spec (`k` -> threshold, `[k]` -> exact, `[lo, hi]` -> range, `[[k1, k2, ...]]` -> set). */
function parseCountSpec(
  spec: number | readonly number[] | readonly (readonly number[])[],
  n: number,
  mode: 'atMost' | 'atLeast',
  fnName: string
): (val: number) => boolean {
  if (typeof spec === 'number') {
    if (!Number.isSafeInteger(spec) || spec < 0) {
      throw new RangeError(`${fnName}: k must be a non-negative integer`);
    }
    return mode === 'atMost' ? (v) => v <= spec : (v) => v >= spec;
  }
  if (Array.isArray(spec)) {
    if (spec.length === 1 && Array.isArray(spec[0])) {
      const allowed = new Set<number>();
      for (const x of spec[0]) {
        if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0) {
          throw new RangeError(`${fnName}: set counts must be non-negative integers`);
        }
        allowed.add(x);
      }
      return (v) => allowed.has(v);
    }
    if (spec.length === 1 && typeof spec[0] === 'number') {
      const k = spec[0];
      if (!Number.isSafeInteger(k) || k < 0) {
        throw new RangeError(`${fnName}: exact count must be a non-negative integer`);
      }
      return (v) => v === k;
    }
    if (spec.length === 2 && typeof spec[0] === 'number' && typeof spec[1] === 'number') {
      const [lo, hi] = spec;
      if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || lo < 0 || hi < 0) {
        throw new RangeError(`${fnName}: range bounds must be non-negative integers`);
      }
      return (v) => v >= lo && v <= hi;
    }
    throw new RangeError(
      `${fnName}: spec array must be [k], [kMin, kMax], or [[k1, k2, ...]] (n=${n})`
    );
  }
  throw new TypeError(`${fnName}: spec must be a number or specification array`);
}

/**
 * Construct a symmetric Boolean counting function on `n` variables (Wolfram `BooleanCountingFunction`).
 *
 * - `booleanCountingFunction(k, n)`: `true` iff **at most `k`** variables are `true`.
 * - `booleanCountingFunction([k], n)`: `true` iff **exactly `k`** variables are `true`.
 * - `booleanCountingFunction([kMin, kMax], n)`: `true` iff between `kMin` and `kMax` (inclusive) variables are `true`.
 * - `booleanCountingFunction([[k1, k2, ...]], n)`: `true` iff the count of `true` variables is in `{k1, k2, ...}`.
 *
 * @param spec - Count threshold, exact count `[k]`, range `[kMin, kMax]`, or explicit set `[[...]]`
 * @param n - Number of Boolean variables (`0 <= n <= 20`)
 * @returns Resulting {@link BooleanFunctionObject}
 * @throws RangeError if `n` is out of `[0, 20]` or `spec` contains invalid bounds
 * @throws TypeError if `spec` or `n` has an invalid type
 */
export function booleanCountingFunction(
  spec: number | readonly number[] | readonly (readonly number[])[],
  n: number
): BooleanFunctionObject {
  if (typeof n !== 'number' || !Number.isSafeInteger(n)) {
    throw new RangeError('booleanCountingFunction: n must be a non-negative integer');
  }
  assertVarCap(n, 'booleanCountingFunction');
  const pred = parseCountSpec(spec, n, 'atMost', 'booleanCountingFunction');
  const numRows = 1 << n;
  const bits = new Uint32Array(Math.max(1, Math.ceil(numRows / 32)));
  for (let m = 0; m < numRows; m++) {
    if (pred(popcount32(m))) {
      bits[m >>> 5] = (bits[m >>> 5] as number) | (1 << (m & 31));
    }
  }
  return makeBooleanFunctionObject(bitsToBigInt(bits, numRows), n);
}

/** Compute the length of the longest run of consecutive 1-bits in the lowest `n` bits of `m`. */
function maxConsecutiveOnes(m: number, n: number): number {
  let best = 0;
  let cur = 0;
  for (let i = 0; i < n; i++) {
    if (((m >> i) & 1) === 1) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return best;
}

/**
 * Construct a Boolean function testing runs of consecutive `true` inputs on `n` variables
 * (Wolfram `BooleanConsecutiveFunction`).
 *
 * - `booleanConsecutiveFunction(k, n)`: `true` iff there is a run of **at least `k`** consecutive `true` inputs.
 * - `booleanConsecutiveFunction([k], n)`: `true` iff the longest consecutive `true` run has length **exactly `k`**.
 * - `booleanConsecutiveFunction([kMin, kMax], n)`: `true` iff the longest run length is in `[kMin, kMax]`.
 * - `booleanConsecutiveFunction([[k1, k2, ...]], n)`: `true` iff the longest run length is in `{k1, k2, ...}`.
 *
 * @param spec - Run-length threshold `k`, exact `[k]`, range `[kMin, kMax]`, or explicit set `[[...]]`
 * @param n - Number of Boolean variables (`0 <= n <= 20`)
 * @returns Resulting {@link BooleanFunctionObject}
 * @throws RangeError if `n` is out of `[0, 20]` or `spec` is invalid
 * @throws TypeError if `spec` or `n` has an invalid type
 */
export function booleanConsecutiveFunction(
  spec: number | readonly number[] | readonly (readonly number[])[],
  n: number
): BooleanFunctionObject {
  if (typeof n !== 'number' || !Number.isSafeInteger(n)) {
    throw new RangeError('booleanConsecutiveFunction: n must be a non-negative integer');
  }
  assertVarCap(n, 'booleanConsecutiveFunction');
  const pred = parseCountSpec(spec, n, 'atLeast', 'booleanConsecutiveFunction');
  const numRows = 1 << n;
  const bits = new Uint32Array(Math.max(1, Math.ceil(numRows / 32)));
  for (let m = 0; m < numRows; m++) {
    if (pred(maxConsecutiveOnes(m, n))) {
      bits[m >>> 5] = (bits[m >>> 5] as number) | (1 << (m & 31));
    }
  }
  return makeBooleanFunctionObject(bitsToBigInt(bits, numRows), n);
}

/**
 * Convert a Boolean expression into a specified normal form (Wolfram `BooleanConvert`).
 *
 * Supported forms: `'DNF'` (default), `'CNF'`, `'ANF'` (algebraic normal form / Zhegalkin
 * polynomial), `'NAND'`, `'NOR'`, `'AND'`, `'OR'`, `'ESOP'`, `'BFF'`.
 *
 * @param expr - Input Boolean expression
 * @param form - Target normal form (default `'DNF'`)
 * @param vars - Optional explicit variable ordering
 * @returns Equivalent {@link BooleanExprNode} in the requested normal form
 * @throws RangeError if variable count exceeds 20 or `form` is unknown
 * @throws TypeError if `expr` is invalid
 */
export function booleanConvert(
  expr: BooleanExprInput,
  form: BooleanNormalForm = 'DNF',
  vars?: readonly string[]
): BooleanExprNode {
  const upper = typeof form === 'string' ? form.toUpperCase() : '';
  const { vars: resolvedVars, bits } = resolveToBits(expr, vars, 'booleanConvert');
  switch (upper) {
    case 'DNF':
    case 'BFF':
      return bitsToMinimizedDnf(bits, resolvedVars);
    case 'CNF':
      return bitsToMinimizedCnf(bits, resolvedVars);
    case 'ANF':
    case 'ESOP':
      return bitsToAnf(bits, resolvedVars);
    case 'NAND':
      return dnfToNand(bitsToMinimizedDnf(bits, resolvedVars));
    case 'NOR':
      return cnfToNor(bitsToMinimizedCnf(bits, resolvedVars));
    case 'AND':
      return toAndNotOnly(bitsToMinimizedDnf(bits, resolvedVars));
    case 'OR':
      return toOrNotOnly(bitsToMinimizedCnf(bits, resolvedVars));
    default:
      throw new RangeError(
        `booleanConvert: unsupported form '${String(form)}' (expected DNF, CNF, ANF, NAND, NOR, AND, OR, ESOP, or BFF)`
      );
  }
}

/**
 * Minimize a Boolean expression using Quine-McCluskey prime-implicant generation and
 * exact minimum-cover selection (Wolfram `BooleanMinimize`).
 *
 * Worst-case complexity is exponential in the number of variables (`O(3^n)` prime implicants);
 * variable count is capped at {@link MAX_BOOLEAN_VARIABLES} (20).
 *
 * @param expr - Input Boolean expression
 * @param form - Target normal form: `'DNF'` (default), `'CNF'`, `'ANF'`, `'NAND'`, or `'NOR'`
 * @param vars - Optional explicit variable ordering
 * @returns Minimized equivalent {@link BooleanExprNode}
 * @throws RangeError if variable count exceeds 20 or `form` is unsupported
 * @throws TypeError if `expr` is invalid
 */
export function booleanMinimize(
  expr: BooleanExprInput,
  form: 'DNF' | 'CNF' | 'ANF' | 'NAND' | 'NOR' = 'DNF',
  vars?: readonly string[]
): BooleanExprNode {
  const upper = typeof form === 'string' ? form.toUpperCase() : '';
  if (
    upper !== 'DNF' &&
    upper !== 'CNF' &&
    upper !== 'ANF' &&
    upper !== 'NAND' &&
    upper !== 'NOR'
  ) {
    throw new RangeError(
      `booleanMinimize: unsupported form '${String(form)}' (expected DNF, CNF, ANF, NAND, or NOR)`
    );
  }
  return booleanConvert(expr, upper, vars);
}

/**
 * Return `true` if there exists at least one truth assignment satisfying `expr`
 * (Wolfram `SatisfiableQ`).
 *
 * @param expr - Boolean expression
 * @param vars - Optional explicit variable list
 * @returns `true` if `expr` is satisfiable, `false` if it is a contradiction
 * @throws RangeError if variable count exceeds 20
 * @throws TypeError if `expr` is invalid
 */
export function satisfiableQ(expr: BooleanExprInput, vars?: readonly string[]): boolean {
  const { bits } = resolveToBits(expr, vars, 'satisfiableQ');
  for (let w = 0; w < bits.length; w++) {
    if ((bits[w] as number) !== 0) return true;
  }
  return false;
}

/**
 * Return `true` if `expr` evaluates to `true` under every truth assignment
 * (Wolfram `TautologyQ`).
 *
 * @param expr - Boolean expression
 * @param vars - Optional explicit variable list
 * @returns `true` if `expr` is a tautology
 * @throws RangeError if variable count exceeds 20
 * @throws TypeError if `expr` is invalid
 */
export function tautologyQ(expr: BooleanExprInput, vars?: readonly string[]): boolean {
  const { vars: resolvedVars, bits } = resolveToBits(expr, vars, 'tautologyQ');
  const n = resolvedVars.length;
  const numRows = 1 << n;
  const lastMask = n < 5 ? ((1 << numRows) - 1) >>> 0 : 0xffffffff;
  for (let w = 0; w < bits.length - 1; w++) {
    if ((bits[w] as number) !== 0xffffffff) return false;
  }
  return (bits[bits.length - 1] as number) >>> 0 === lastMask;
}

// =============================================================================
// PiecewiseExpand (Row 25)
// =============================================================================

/** Atomic comparison predicate on an expression in a {@link PiecewiseNode}. */
export interface ComparisonAtom {
  /** Left-hand expression string (e.g. `'x'`). */
  readonly lhs: string;
  /** Comparison operator. */
  readonly op: '<' | '<=' | '>' | '>=' | '==' | '!=';
  /** Right-hand expression string or numeric threshold (e.g. `'0'`). */
  readonly rhs: string;
}

/** Piecewise branch condition (conjunction of atomic comparisons or boolean constant). */
export type PiecewiseCondition = boolean | string | ComparisonAtom | readonly ComparisonAtom[];

/** Piecewise value expression supported by {@link piecewiseExpand}. */
export type PiecewiseExpr =
  | number
  | string
  | PiecewiseNode
  | {
      readonly op:
        'add' | 'sub' | 'mul' | 'div' | 'neg' | 'abs' | 'sign' | 'unitStep' | 'min' | 'max';
      readonly args: readonly PiecewiseExpr[];
    };

/** Single branch of a {@link PiecewiseNode}. */
export interface PiecewiseBranch {
  /** Value expression active when `condition` holds. */
  readonly value: PiecewiseExpr;
  /** Guard condition for this branch. */
  readonly condition: PiecewiseCondition;
}

/** Structured piecewise function input for {@link piecewiseExpand}. */
export interface PiecewiseNode {
  /** Discriminant tag. */
  readonly type: 'Piecewise';
  /** Ordered list of `(value, condition)` branches. */
  readonly pieces: readonly PiecewiseBranch[];
  /** Fallback value when none of the branch conditions hold (defaults to `0`). */
  readonly defaultValue?: PiecewiseExpr;
}

/** Normalized flat branch produced by {@link piecewiseExpand}. */
export interface ExpandedPiecewiseBranch {
  /** Flat scalar expression string (no nested `Piecewise` or `abs`/`min`/`max`). */
  readonly value: string;
  /** Conjunction of atomic comparison constraints (`[]` means unconditionally true). */
  readonly conditions: readonly ComparisonAtom[];
  /** Human-readable guard string (e.g. `'x >= 0 && x < 2'`, `'true'`). */
  readonly conditionText: string;
}

/** Result returned by {@link piecewiseExpand}. */
export interface PiecewiseExpandResult {
  /** Discriminant tag. */
  readonly type: 'Piecewise';
  /** Flat, pruned list of mutually ordered branches. */
  readonly pieces: readonly ExpandedPiecewiseBranch[];
  /** Default fallback value expression string. */
  readonly defaultValue: string;
  /** Numerically evaluate the expanded piecewise function at a variable assignment. */
  evaluate(env: Readonly<Record<string, number>>): number;
}

/** Options for {@link piecewiseExpand}. */
export interface PiecewiseExpandOptions {
  /** Additional global assumptions (e.g. `['x >= 0']`) used to prune unreachable branches. */
  assumptions?: readonly (string | ComparisonAtom)[];
}

function isPiecewiseNode(v: unknown): v is PiecewiseNode {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as { type?: unknown }).type === 'Piecewise' &&
    Array.isArray((v as { pieces?: unknown }).pieces)
  );
}

function isComparisonAtom(v: unknown): v is ComparisonAtom {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as { lhs?: unknown; op?: unknown; rhs?: unknown };
  return (
    typeof o.lhs === 'string' &&
    typeof o.rhs === 'string' &&
    (o.op === '<' ||
      o.op === '<=' ||
      o.op === '>' ||
      o.op === '>=' ||
      o.op === '==' ||
      o.op === '!=')
  );
}

function isTextSpace(ch: string): boolean {
  return /\s/.test(ch);
}

/** Split on `tokens`, dropping the whitespace that touches each token. */
function splitSpacedTokens(text: string, tokens: readonly string[]): string[] {
  const parts: string[] = [];
  let start = 0;
  let i = 0;
  while (i < text.length) {
    let matched = 0;
    for (const token of tokens) {
      if (text.startsWith(token, i)) {
        matched = token.length;
        break;
      }
    }
    if (matched === 0) {
      i++;
      continue;
    }
    let left = i;
    while (left > start && isTextSpace(text[left - 1]!)) left--;
    let right = i + matched;
    while (right < text.length && isTextSpace(text[right]!)) right++;
    parts.push(text.slice(start, left));
    start = right;
    i = right;
  }
  parts.push(text.slice(start));
  return parts;
}

/** First comparison operator, with the whitespace beside it left out of both sides. */
function splitComparison(
  text: string,
  ops: readonly string[]
): { lhs: string; op: string; rhs: string } | null {
  for (let i = 0; i < text.length; i++) {
    let op = '';
    for (const candidate of ops) {
      if (text.startsWith(candidate, i)) {
        op = candidate;
        break;
      }
    }
    if (op === '') continue;
    let left = i;
    while (left > 0 && isTextSpace(text[left - 1]!)) left--;
    let right = i + op.length;
    while (right < text.length && isTextSpace(text[right]!)) right++;
    // Each side needs one character. When a side is only the spaces beside the
    // operator, that side keeps its first or last space and the caller trims it.
    if (i === 0 || i + op.length === text.length) return null;
    const lhs = left === 0 ? text.slice(0, 1) : text.slice(0, left);
    const rhs = right === text.length ? text.slice(text.length - 1) : text.slice(right);
    return { lhs, op, rhs };
  }
  return null;
}

/** Parse a condition string like `'x >= 0 && x < 2'` into conjunction of atoms (or `false`). */
function parseConditionToAtoms(cond: PiecewiseCondition): ComparisonAtom[] | false {
  if (typeof cond === 'boolean') return cond ? [] : false;
  if (isComparisonAtom(cond)) return [cond];
  if (Array.isArray(cond)) {
    const out: ComparisonAtom[] = [];
    for (const item of cond) {
      if (!isComparisonAtom(item)) {
        throw new TypeError('piecewiseExpand: condition array must contain ComparisonAtom entries');
      }
      out.push(item);
    }
    return out;
  }
  if (typeof cond !== 'string') {
    throw new TypeError('piecewiseExpand: invalid condition');
  }
  const trimmed = cond.trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'true') return [];
  if (trimmed.toLowerCase() === 'false') return false;

  const parts = splitSpacedTokens(trimmed, ['&&', '/\\']);
  const atoms: ComparisonAtom[] = [];
  for (const part of parts) {
    const m = splitComparison(part.trim(), ['<=', '>=', '==', '!=', '<', '>']);
    if (!m) {
      throw new SyntaxError(`piecewiseExpand: cannot parse condition '${part}'`);
    }
    atoms.push({
      lhs: m.lhs.trim(),
      op: m.op as ComparisonAtom['op'],
      rhs: m.rhs.trim(),
    });
  }
  return atoms;
}

/** Negate a single atomic comparison. */
function negateAtom(a: ComparisonAtom): ComparisonAtom {
  const flip: Record<ComparisonAtom['op'], ComparisonAtom['op']> = {
    '<': '>=',
    '<=': '>',
    '>': '<=',
    '>=': '<',
    '==': '!=',
    '!=': '==',
  };
  return { lhs: a.lhs, op: flip[a.op], rhs: a.rhs };
}

/** Check whether a conjunction of simple variable-vs-number interval atoms is provably unsatisfiable. */
function isAtomsSatisfiable(atoms: readonly ComparisonAtom[]): boolean {
  // Track real-line bounds for each variable name `var <op> numericConst`
  interface Bound {
    lo: number;
    loInclusive: boolean;
    hi: number;
    hiInclusive: boolean;
    neq: Set<number>;
  }
  const bounds = new Map<string, Bound>();
  const getBound = (name: string): Bound => {
    let b = bounds.get(name);
    if (!b) {
      b = { lo: -Infinity, loInclusive: false, hi: Infinity, hiInclusive: false, neq: new Set() };
      bounds.set(name, b);
    }
    return b;
  };

  for (const a of atoms) {
    const lNum = Number(a.lhs);
    const rNum = Number(a.rhs);
    const lIsNum =
      a.lhs.length > 0 &&
      Number.isFinite(lNum) &&
      !Number.isNaN(lNum) &&
      /^[+-]?(\d+(?:\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(a.lhs);
    const rIsNum =
      a.rhs.length > 0 &&
      Number.isFinite(rNum) &&
      !Number.isNaN(rNum) &&
      /^[+-]?(\d+(?:\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(a.rhs);

    if (lIsNum && rIsNum) {
      const ok =
        a.op === '<'
          ? lNum < rNum
          : a.op === '<='
            ? lNum <= rNum
            : a.op === '>'
              ? lNum > rNum
              : a.op === '>='
                ? lNum >= rNum
                : a.op === '=='
                  ? lNum === rNum
                  : lNum !== rNum;
      if (!ok) return false;
      continue;
    }

    let varName: string | null = null;
    let op = a.op;
    let c = 0;
    if (!lIsNum && rIsNum) {
      varName = a.lhs;
      c = rNum;
    } else if (lIsNum && !rIsNum) {
      varName = a.rhs;
      c = lNum;
      const swap: Record<ComparisonAtom['op'], ComparisonAtom['op']> = {
        '<': '>',
        '<=': '>=',
        '>': '<',
        '>=': '<=',
        '==': '==',
        '!=': '!=',
      };
      op = swap[a.op];
    }

    if (varName !== null) {
      const b = getBound(varName);
      if (op === '>' || op === '>=') {
        const inc = op === '>=';
        if (c > b.lo || (c === b.lo && !inc)) {
          b.lo = c;
          b.loInclusive = inc;
        }
      } else if (op === '<' || op === '<=') {
        const inc = op === '<=';
        if (c < b.hi || (c === b.hi && !inc)) {
          b.hi = c;
          b.hiInclusive = inc;
        }
      } else if (op === '==') {
        if (c > b.lo || (c === b.lo && !b.loInclusive)) {
          b.lo = c;
          b.loInclusive = true;
        }
        if (c < b.hi || (c === b.hi && !b.hiInclusive)) {
          b.hi = c;
          b.hiInclusive = true;
        }
      } else if (op === '!=') {
        b.neq.add(c);
      }
    }
  }

  for (const b of bounds.values()) {
    if (b.lo > b.hi) return false;
    if (b.lo === b.hi) {
      if (!b.loInclusive || !b.hiInclusive) return false;
      if (b.neq.has(b.lo)) return false;
    }
  }
  return true;
}

/** Deduplicate atoms preserving order. */
function dedupAtoms(atoms: readonly ComparisonAtom[]): ComparisonAtom[] {
  const seen = new Set<string>();
  const out: ComparisonAtom[] = [];
  for (const a of atoms) {
    const key = `${a.lhs} ${a.op} ${a.rhs}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(a);
    }
  }
  return out;
}

function formatAtoms(atoms: readonly ComparisonAtom[]): string {
  if (atoms.length === 0) return 'true';
  return atoms.map((a) => `${a.lhs} ${a.op} ${a.rhs}`).join(' && ');
}

/** Evaluate a simple scalar arithmetic expression (`+`, `-`, `*`, `/`, `^`, variables, numbers). */
function evalSimpleExpr(src: string, env: Readonly<Record<string, number>>): number {
  const tokens: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('+-*/^()'.includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/\d/.test(ch) || ch === '.') {
      const start = i;
      while (i < src.length && /[\d.]/.test(src[i] as string)) i++;
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        i++;
        if (i < src.length && (src[i] === '+' || src[i] === '-')) i++;
        while (i < src.length && /\d/.test(src[i] as string)) i++;
      }
      tokens.push(src.slice(start, i));
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < src.length && /[A-Za-z0-9_]/.test(src[i] as string)) i++;
      tokens.push(src.slice(start, i));
      continue;
    }
    throw new SyntaxError(`piecewiseExpand.evaluate: unexpected character '${ch}' in '${src}'`);
  }

  let pos = 0;
  function parseAdd(): number {
    let left = parseMul();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseMul();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  function parseMul(): number {
    let left = parsePow();
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parsePow();
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }
  function parsePow(): number {
    const base = parseUnary();
    if (pos < tokens.length && tokens[pos] === '^') {
      pos++;
      return base ** parsePow();
    }
    return base;
  }
  function parseUnary(): number {
    if (tokens[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (tokens[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    if (tokens[pos] === '(') {
      pos++;
      const v = parseAdd();
      if (tokens[pos] !== ')') throw new SyntaxError(`piecewiseExpand.evaluate: missing ')'`);
      pos++;
      return v;
    }
    const tok = tokens[pos++];
    if (tok === undefined) throw new SyntaxError('piecewiseExpand.evaluate: unexpected end');
    if (/^[A-Za-z_]/.test(tok)) {
      if (!(tok in env)) {
        throw new ReferenceError(`piecewiseExpand.evaluate: missing variable '${tok}'`);
      }
      return env[tok] as number;
    }
    return Number(tok);
  }

  return parseAdd();
}

function evalAtoms(
  atoms: readonly ComparisonAtom[],
  env: Readonly<Record<string, number>>
): boolean {
  for (const a of atoms) {
    const l = evalSimpleExpr(a.lhs, env);
    const r = evalSimpleExpr(a.rhs, env);
    const ok =
      a.op === '<'
        ? l < r
        : a.op === '<='
          ? l <= r
          : a.op === '>'
            ? l > r
            : a.op === '>='
              ? l >= r
              : a.op === '=='
                ? l === r
                : l !== r;
    if (!ok) return false;
  }
  return true;
}

interface InternalBranch {
  value: string;
  conditions: ComparisonAtom[];
}

function combineScalarExpr(op: 'add' | 'sub' | 'mul' | 'div', a: string, b: string): string {
  const numA = Number(a);
  const numB = Number(b);
  const isNumA = /^[+-]?(\d+(?:\.\d*)?|\.\d+)$/.test(a);
  const isNumB = /^[+-]?(\d+(?:\.\d*)?|\.\d+)$/.test(b);
  if (isNumA && isNumB) {
    if (op === 'add') return String(numA + numB);
    if (op === 'sub') return String(numA - numB);
    if (op === 'mul') return String(numA * numB);
    if (op === 'div' && numB !== 0) return String(numA / numB);
  }
  if (op === 'add') {
    if (a === '0') return b;
    if (b === '0') return a;
    return `(${a} + ${b})`;
  }
  if (op === 'sub') {
    if (b === '0') return a;
    if (a === '0') return `-(${b})`;
    if (a === b) return '0';
    return `(${a} - ${b})`;
  }
  if (op === 'mul') {
    if (a === '0' || b === '0') return '0';
    if (a === '1') return b;
    if (b === '1') return a;
    if (a === '-1') return `-(${b})`;
    if (b === '-1') return `-(${a})`;
    return `(${a} * ${b})`;
  }
  if (b === '1') return a;
  if (a === '0') return '0';
  return `(${a} / ${b})`;
}

function expandToBranches(
  expr: PiecewiseExpr,
  assumptions: readonly ComparisonAtom[]
): InternalBranch[] {
  if (typeof expr === 'number') {
    if (!Number.isFinite(expr)) {
      throw new RangeError('piecewiseExpand: numeric constants must be finite');
    }
    return [{ value: String(expr), conditions: [...assumptions] }];
  }
  if (typeof expr === 'string') {
    return [{ value: expr.trim(), conditions: [...assumptions] }];
  }
  if (isPiecewiseNode(expr)) {
    const out: InternalBranch[] = [];
    // Track negation of single-atom previous branches to make branches mutually exclusive
    const prevNegations: ComparisonAtom[] = [];
    let canNegateCleanly = true;

    for (const branch of expr.pieces) {
      const parsed = parseConditionToAtoms(branch.condition);
      if (parsed === false) continue;
      const condAtoms = dedupAtoms([
        ...assumptions,
        ...(canNegateCleanly ? prevNegations : []),
        ...parsed,
      ]);
      if (isAtomsSatisfiable(condAtoms)) {
        const sub = expandToBranches(branch.value, condAtoms);
        for (const s of sub) out.push(s);
      }
      if (parsed.length === 1) {
        prevNegations.push(negateAtom(parsed[0] as ComparisonAtom));
      } else if (parsed.length === 0) {
        // Unconditional branch: nothing after it is reachable
        return out;
      } else {
        canNegateCleanly = false;
      }
    }

    const defVal = expr.defaultValue ?? 0;
    const defCond = dedupAtoms([...assumptions, ...(canNegateCleanly ? prevNegations : [])]);
    if (isAtomsSatisfiable(defCond)) {
      const subDef = expandToBranches(defVal, defCond);
      for (const s of subDef) out.push(s);
    }
    return out;
  }

  if (typeof expr === 'object' && expr !== null && 'op' in expr && Array.isArray(expr.args)) {
    const { op, args } = expr;
    if (op === 'neg') {
      if (args.length !== 1) throw new RangeError('piecewiseExpand: neg expects 1 argument');
      return expandToBranches(args[0] as PiecewiseExpr, assumptions).map((b) => ({
        value: combineScalarExpr('mul', '-1', b.value),
        conditions: b.conditions,
      }));
    }
    if (op === 'abs') {
      if (args.length !== 1) throw new RangeError('piecewiseExpand: abs expects 1 argument');
      const inner = expandToBranches(args[0] as PiecewiseExpr, assumptions);
      const out: InternalBranch[] = [];
      for (const b of inner) {
        const posC = dedupAtoms([...b.conditions, { lhs: b.value, op: '>=', rhs: '0' }]);
        if (isAtomsSatisfiable(posC)) out.push({ value: b.value, conditions: posC });
        const negC = dedupAtoms([...b.conditions, { lhs: b.value, op: '<', rhs: '0' }]);
        if (isAtomsSatisfiable(negC)) {
          out.push({ value: combineScalarExpr('mul', '-1', b.value), conditions: negC });
        }
      }
      return out;
    }
    if (op === 'sign') {
      if (args.length !== 1) throw new RangeError('piecewiseExpand: sign expects 1 argument');
      const inner = expandToBranches(args[0] as PiecewiseExpr, assumptions);
      const out: InternalBranch[] = [];
      for (const b of inner) {
        const gt = dedupAtoms([...b.conditions, { lhs: b.value, op: '>', rhs: '0' }]);
        if (isAtomsSatisfiable(gt)) out.push({ value: '1', conditions: gt });
        const lt = dedupAtoms([...b.conditions, { lhs: b.value, op: '<', rhs: '0' }]);
        if (isAtomsSatisfiable(lt)) out.push({ value: '-1', conditions: lt });
        const eq = dedupAtoms([...b.conditions, { lhs: b.value, op: '==', rhs: '0' }]);
        if (isAtomsSatisfiable(eq)) out.push({ value: '0', conditions: eq });
      }
      return out;
    }
    if (op === 'unitStep') {
      if (args.length !== 1) throw new RangeError('piecewiseExpand: unitStep expects 1 argument');
      const inner = expandToBranches(args[0] as PiecewiseExpr, assumptions);
      const out: InternalBranch[] = [];
      for (const b of inner) {
        const ge = dedupAtoms([...b.conditions, { lhs: b.value, op: '>=', rhs: '0' }]);
        if (isAtomsSatisfiable(ge)) out.push({ value: '1', conditions: ge });
        const lt = dedupAtoms([...b.conditions, { lhs: b.value, op: '<', rhs: '0' }]);
        if (isAtomsSatisfiable(lt)) out.push({ value: '0', conditions: lt });
      }
      return out;
    }
    if (op === 'min' || op === 'max') {
      if (args.length !== 2) throw new RangeError(`piecewiseExpand: ${op} expects 2 arguments`);
      const leftB = expandToBranches(args[0] as PiecewiseExpr, assumptions);
      const rightB = expandToBranches(args[1] as PiecewiseExpr, assumptions);
      const out: InternalBranch[] = [];
      for (const lb of leftB) {
        for (const rb of rightB) {
          const cmpOp: ComparisonAtom['op'] = op === 'min' ? '<=' : '>=';
          const altOp: ComparisonAtom['op'] = op === 'min' ? '>' : '<';
          const c1 = dedupAtoms([
            ...lb.conditions,
            ...rb.conditions,
            { lhs: lb.value, op: cmpOp, rhs: rb.value },
          ]);
          if (isAtomsSatisfiable(c1)) out.push({ value: lb.value, conditions: c1 });
          const c2 = dedupAtoms([
            ...lb.conditions,
            ...rb.conditions,
            { lhs: lb.value, op: altOp, rhs: rb.value },
          ]);
          if (isAtomsSatisfiable(c2)) out.push({ value: rb.value, conditions: c2 });
        }
      }
      return out;
    }
    if (op === 'add' || op === 'sub' || op === 'mul' || op === 'div') {
      if (args.length !== 2) throw new RangeError(`piecewiseExpand: ${op} expects 2 arguments`);
      const leftB = expandToBranches(args[0] as PiecewiseExpr, assumptions);
      const rightB = expandToBranches(args[1] as PiecewiseExpr, assumptions);
      const out: InternalBranch[] = [];
      for (const lb of leftB) {
        for (const rb of rightB) {
          const combined = dedupAtoms([...lb.conditions, ...rb.conditions]);
          if (!isAtomsSatisfiable(combined)) continue;
          out.push({
            value: combineScalarExpr(op, lb.value, rb.value),
            conditions: combined,
          });
        }
      }
      return out;
    }
  }

  throw new TypeError('piecewiseExpand: invalid piecewise expression');
}

/**
 * Expand nested `Piecewise` expressions and piecewise operators (`abs`, `sign`, `unitStep`,
 * `min`, `max`, and arithmetic combinations) into a single flat normalized piecewise form
 * (Wolfram `PiecewiseExpand`).
 *
 * Prunes provably unsatisfiable interval branches and returns an evaluator method `.evaluate(env)`
 * for exact numerical verification at sample points.
 *
 * @param expr - Piecewise expression tree, scalar constant, or expression string
 * @param options - Optional `{ assumptions }` constraints applied globally
 * @returns Normalized flat {@link PiecewiseExpandResult}
 * @throws TypeError if `expr` or `options` has an invalid type
 * @throws RangeError if a numeric constant is non-finite or an operator has invalid arity
 */
export function piecewiseExpand(
  expr: PiecewiseExpr,
  options?: PiecewiseExpandOptions
): PiecewiseExpandResult {
  const assumptions: ComparisonAtom[] = [];
  if (options !== undefined) {
    if (typeof options !== 'object' || options === null) {
      throw new TypeError('piecewiseExpand: options must be an object');
    }
    if (options.assumptions !== undefined) {
      if (!Array.isArray(options.assumptions)) {
        throw new TypeError('piecewiseExpand: options.assumptions must be an array');
      }
      for (const a of options.assumptions) {
        const parsed = parseConditionToAtoms(a);
        if (parsed === false) {
          return {
            type: 'Piecewise',
            pieces: [],
            defaultValue: '0',
            evaluate: () => 0,
          };
        }
        for (const atom of parsed) assumptions.push(atom);
      }
    }
  }

  const rawBranches = expandToBranches(expr, assumptions);
  const pieces: ExpandedPiecewiseBranch[] = rawBranches.map((b) => ({
    value: b.value,
    conditions: b.conditions,
    conditionText: formatAtoms(b.conditions),
  }));

  const defaultValue = '0';

  return {
    type: 'Piecewise',
    pieces,
    defaultValue,
    evaluate(env: Readonly<Record<string, number>>): number {
      for (let i = 0; i < pieces.length; i++) {
        const br = pieces[i] as ExpandedPiecewiseBranch;
        if (evalAtoms(br.conditions, env)) {
          return evalSimpleExpr(br.value, env);
        }
      }
      return evalSimpleExpr(defaultValue, env);
    },
  };
}
