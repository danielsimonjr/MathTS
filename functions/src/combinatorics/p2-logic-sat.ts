/**
 * Boolean logic connectives, SAT model counting/enumeration, and unateness testing
 * for `#1664` (`FN-COMB-1-p2`):
 *
 * - `Majority` (`majority`)
 * - `Xnor` (`xnor`)
 * - `SatisfiabilityCount` (`satisfiabilityCount`)
 * - `SatisfiabilityInstances` (`satisfiabilityInstances`)
 * - `UnateQ` (`unateQ`)
 *
 * Interoperates seamlessly with `#1663`'s `BooleanExprNode` and `BooleanFunctionObject`
 * as well as formula strings (`'(a || b) && (!a || c)'`), JavaScript Boolean predicates,
 * and DIMACS-style CNF clause arrays (`[[1, -2], [2, 3]]`).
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

/** Boolean AST node compatible with `#1663` `BooleanExprNode`. */
export type CombP2BooleanAstNode =
  | { readonly op: 'const'; readonly value: boolean }
  | { readonly op: 'var'; readonly name: string }
  | { readonly op: 'not'; readonly arg: CombP2BooleanAstNode }
  | {
      readonly op:
        'and' | 'or' | 'xor' | 'xnor' | 'nand' | 'nor' | 'implies' | 'equivalent' | 'majority';
      readonly args: readonly CombP2BooleanAstNode[];
    };

/** Structural subset of `#1663` `BooleanFunctionObject`. */
export interface CombP2BooleanFunctionLike {
  /** Discriminant tag. */
  readonly type: 'BooleanFunction';
  /** Number of Boolean arguments. */
  readonly arity: number;
  /** Evaluate the Boolean function on `arity` booleans. */
  evaluate(...args: readonly boolean[]): boolean;
}

/** Input accepted by {@link satisfiabilityCount}, {@link satisfiabilityInstances}, and {@link unateQ}. */
export type CombP2BooleanFormulaInput =
  | boolean
  | string
  | CombP2BooleanAstNode
  | CombP2BooleanFunctionLike
  | ((...bits: boolean[]) => boolean)
  | readonly (readonly number[])[];

/** Options for {@link unateQ}. */
export interface CombP2UnateOptions {
  /**
   * Required monotonicity polarity:
   * - `'any'` (default, Wolfram `UnateQ`): each variable is individually either positive-unate or negative-unate.
   * - `'positive'`: monotone non-decreasing in every variable (`x_i = 0 => 1` never flips `true -> false`).
   * - `'negative'`: monotone non-increasing in every variable (`x_i = 0 => 1` never flips `false -> true`).
   */
  readonly polarity?: 'any' | 'positive' | 'negative';
}

/** Type-aware truthiness matching `functions/src/typed/logical.ts` and `#1663`. */
function p2IsTruthy(x: unknown): boolean {
  if (x === null || x === undefined) return false;
  if (typeof x === 'boolean') return x;
  if (typeof x === 'number') return x !== 0 && !Number.isNaN(x);
  if (typeof x === 'bigint') return x !== 0n;
  if (isUnitValue(x)) {
    const rec = x as { readonly value: unknown };
    return p2IsTruthy(rec.value);
  }
  if (isFraction(x)) {
    const f: Fraction = x;
    return f.numerator !== 0n;
  }
  if (isComplex(x)) {
    const c: Complex = x;
    return c.re !== 0 || c.im !== 0;
  }
  if (isBigNumber(x)) {
    const b: BigNumber = x;
    return !b.isZero() && !b.isNaN();
  }
  return Boolean(x);
}

/**
 * Logical XNOR (negated parity, `not(xor(...args))`), matching Wolfram `Xnor[e1, e2, ...]`.
 *
 * Returns `true` if an **even** number of arguments are truthy (`0, 2, 4, ...`), and `false`
 * if an odd number are truthy. On 0 arguments returns `true`; on 2 arguments returns `a === b`.
 *
 * @param args - Zero or more Boolean or numeric values.
 * @returns `true` iff an even number of arguments are truthy.
 */
export function xnor(...args: readonly unknown[]): boolean {
  let odd = false;
  for (let i = 0; i < args.length; i++) {
    if (p2IsTruthy(args[i])) odd = !odd;
  }
  return !odd;
}

/**
 * Logical majority function, matching Wolfram `Majority[e1, e2, ..., en]`.
 *
 * Returns `true` iff **strictly more than half** (`trueCount > n / 2`) of the arguments
 * are truthy. On 0 arguments returns `false`.
 *
 * @param args - Zero or more Boolean or numeric values.
 * @returns `true` iff strictly more than `args.length / 2` arguments are truthy.
 */
export function majority(...args: readonly unknown[]): boolean {
  const n = args.length;
  if (n === 0) return false;
  let countTrue = 0;
  for (let i = 0; i < n; i++) {
    if (p2IsTruthy(args[i])) countTrue++;
  }
  return countTrue * 2 > n;
}

// =============================================================================
// Boolean Formula Parser & Evaluator (String / AST / BooleanFunction / CNF)
// =============================================================================

interface P2BoolToken {
  readonly kind: 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';
  readonly value: string;
}

function p2TokenizeBool(src: string): P2BoolToken[] {
  const tokens: P2BoolToken[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === '(' || ch === '[') {
      tokens.push({ kind: 'lparen', value: ch });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      tokens.push({ kind: 'rparen', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma', value: ch });
      i++;
      continue;
    }
    // Multi-character operators
    if (src.startsWith('<->', i) || src.startsWith('<=>', i)) {
      tokens.push({ kind: 'op', value: '<->' });
      i += 3;
      continue;
    }
    if (src.startsWith('->', i) || src.startsWith('=>', i)) {
      tokens.push({ kind: 'op', value: '->' });
      i += 2;
      continue;
    }
    if (src.startsWith('&&', i) || src.startsWith('/\\', i)) {
      tokens.push({ kind: 'op', value: '&&' });
      i += 2;
      continue;
    }
    if (src.startsWith('||', i) || src.startsWith('\\/', i)) {
      tokens.push({ kind: 'op', value: '||' });
      i += 2;
      continue;
    }
    if (ch === '!' || ch === '~' || ch === '¬') {
      tokens.push({ kind: 'op', value: '!' });
      i++;
      continue;
    }
    if (ch === '&' || ch === '∧') {
      tokens.push({ kind: 'op', value: '&&' });
      i++;
      continue;
    }
    if (ch === '|' || ch === '∨') {
      tokens.push({ kind: 'op', value: '||' });
      i++;
      continue;
    }
    if (ch === '^' || ch === '⊕' || ch === '⊻') {
      tokens.push({ kind: 'op', value: '^' });
      i++;
      continue;
    }
    if (/[A-Za-z_0-9]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z_0-9]/.test(src[j])) j++;
      tokens.push({ kind: 'ident', value: src.slice(i, j) });
      i = j;
      continue;
    }
    throw new RangeError(`Boolean expression syntax error: unexpected character '${ch}' at ${i}`);
  }
  return tokens;
}

/** Parse a Boolean expression string into a {@link CombP2BooleanAstNode}. */
function p2ParseBoolString(src: string): CombP2BooleanAstNode {
  const tokens = p2TokenizeBool(src);
  if (tokens.length === 0) {
    throw new RangeError('Boolean expression cannot be empty');
  }
  let pos = 0;

  const peek = (): P2BoolToken | undefined => tokens[pos];
  const next = (): P2BoolToken => {
    const t = tokens[pos++];
    if (t === undefined) throw new RangeError('Unexpected end of Boolean expression');
    return t;
  };

  const isWordOp = (t: P2BoolToken | undefined, word: string): boolean =>
    t !== undefined && t.kind === 'ident' && t.value.toLowerCase() === word;

  const parseEquiv = (): CombP2BooleanAstNode => {
    let left = parseImplies();
    while (peek()?.kind === 'op' && peek()?.value === '<->') {
      next();
      const right = parseImplies();
      left = { op: 'equivalent', args: [left, right] };
    }
    return left;
  };

  const parseImplies = (): CombP2BooleanAstNode => {
    const left = parseOr();
    if (peek()?.kind === 'op' && peek()?.value === '->') {
      next();
      const right = parseImplies(); // right-associative
      return { op: 'implies', args: [left, right] };
    }
    return left;
  };

  const parseOr = (): CombP2BooleanAstNode => {
    let left = parseXor();
    while ((peek()?.kind === 'op' && peek()?.value === '||') || isWordOp(peek(), 'or')) {
      next();
      const right = parseXor();
      left = { op: 'or', args: [left, right] };
    }
    return left;
  };

  const parseXor = (): CombP2BooleanAstNode => {
    let left = parseAnd();
    while ((peek()?.kind === 'op' && peek()?.value === '^') || isWordOp(peek(), 'xor')) {
      next();
      const right = parseAnd();
      left = { op: 'xor', args: [left, right] };
    }
    return left;
  };

  const parseAnd = (): CombP2BooleanAstNode => {
    let left = parseUnary();
    while ((peek()?.kind === 'op' && peek()?.value === '&&') || isWordOp(peek(), 'and')) {
      next();
      const right = parseUnary();
      left = { op: 'and', args: [left, right] };
    }
    return left;
  };

  const parseUnary = (): CombP2BooleanAstNode => {
    if (
      (peek()?.kind === 'op' && peek()?.value === '!') ||
      (isWordOp(peek(), 'not') && tokens[pos + 1]?.kind !== 'lparen')
    ) {
      next();
      return { op: 'not', arg: parseUnary() };
    }
    return parsePrimary();
  };

  const parsePrimary = (): CombP2BooleanAstNode => {
    const tok = peek();
    if (tok === undefined) throw new RangeError('Unexpected end of Boolean expression');
    if (tok.kind === 'lparen') {
      next();
      const inner = parseEquiv();
      const close = next();
      if (close.kind !== 'rparen') throw new RangeError('Expected closing parenthesis');
      return inner;
    }
    if (tok.kind === 'ident') {
      next();
      const lower = tok.value.toLowerCase();
      // Function-call syntax: And(...), Or(...), Not(...), Xor(...), Xnor(...), Nand(...), Nor(...), Implies(...), Equivalent(...), Majority(...)
      if (peek()?.kind === 'lparen') {
        next();
        const args: CombP2BooleanAstNode[] = [];
        if (peek()?.kind !== 'rparen') {
          args.push(parseEquiv());
          while (peek()?.kind === 'comma') {
            next();
            args.push(parseEquiv());
          }
        }
        const close = next();
        if (close.kind !== 'rparen') throw new RangeError('Expected closing parenthesis in call');
        if (lower === 'not') {
          if (args.length !== 1) throw new RangeError('Not() expects exactly 1 argument');
          return { op: 'not', arg: args[0] };
        }
        if (
          lower === 'and' ||
          lower === 'or' ||
          lower === 'xor' ||
          lower === 'xnor' ||
          lower === 'nand' ||
          lower === 'nor' ||
          lower === 'implies' ||
          lower === 'equivalent' ||
          lower === 'majority'
        ) {
          return { op: lower, args };
        }
        throw new RangeError(`Unknown Boolean function '${tok.value}'`);
      }
      if (lower === 'true' || tok.value === '1') return { op: 'const', value: true };
      if (lower === 'false' || tok.value === '0') return { op: 'const', value: false };
      return { op: 'var', name: tok.value };
    }
    throw new RangeError(`Unexpected token '${tok.value}' in Boolean expression`);
  };

  const ast = parseEquiv();
  if (pos < tokens.length) {
    throw new RangeError(`Unexpected trailing token '${tokens[pos].value}' in Boolean expression`);
  }
  return ast;
}

/** Collect distinct variable names appearing in an AST in first-encounter order. */
function p2CollectAstVars(node: CombP2BooleanAstNode, seen: Set<string>, out: string[]): void {
  if (node.op === 'const') return;
  if (node.op === 'var') {
    if (!seen.has(node.name)) {
      seen.add(node.name);
      out.push(node.name);
    }
    return;
  }
  if (node.op === 'not') {
    p2CollectAstVars(node.arg, seen, out);
    return;
  }
  for (let i = 0; i < node.args.length; i++) {
    p2CollectAstVars(node.args[i], seen, out);
  }
}

/** Evaluate a {@link CombP2BooleanAstNode} under a variable-to-bit index map + bitmask/array. */
function p2EvalAst(
  node: CombP2BooleanAstNode,
  varIndex: ReadonlyMap<string, number>,
  bits: readonly boolean[]
): boolean {
  switch (node.op) {
    case 'const':
      return node.value;
    case 'var': {
      const idx = varIndex.get(node.name);
      return idx !== undefined ? bits[idx] : false;
    }
    case 'not':
      return !p2EvalAst(node.arg, varIndex, bits);
    case 'and':
      for (let i = 0; i < node.args.length; i++) {
        if (!p2EvalAst(node.args[i], varIndex, bits)) return false;
      }
      return true;
    case 'or':
      for (let i = 0; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits)) return true;
      }
      return false;
    case 'xor': {
      let parity = false;
      for (let i = 0; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits)) parity = !parity;
      }
      return parity;
    }
    case 'xnor': {
      let parity = false;
      for (let i = 0; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits)) parity = !parity;
      }
      return !parity;
    }
    case 'nand':
      for (let i = 0; i < node.args.length; i++) {
        if (!p2EvalAst(node.args[i], varIndex, bits)) return true;
      }
      return false;
    case 'nor':
      for (let i = 0; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits)) return false;
      }
      return true;
    case 'implies': {
      if (node.args.length !== 2) {
        throw new RangeError('Implies expects 2 arguments');
      }
      return !p2EvalAst(node.args[0], varIndex, bits) || p2EvalAst(node.args[1], varIndex, bits);
    }
    case 'equivalent': {
      if (node.args.length <= 1) return true;
      const first = p2EvalAst(node.args[0], varIndex, bits);
      for (let i = 1; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits) !== first) return false;
      }
      return true;
    }
    case 'majority': {
      if (node.args.length === 0) return false;
      let ct = 0;
      for (let i = 0; i < node.args.length; i++) {
        if (p2EvalAst(node.args[i], varIndex, bits)) ct++;
      }
      return ct * 2 > node.args.length;
    }
  }
}

/** Check if an unknown value is a DIMACS CNF clause list `number[][]` (1-based signed integers). */
function p2IsCnfClauses(value: unknown): value is readonly (readonly number[])[] {
  if (!Array.isArray(value)) return false;
  for (let i = 0; i < value.length; i++) {
    const clause = value[i];
    if (!Array.isArray(clause)) return false;
    for (let j = 0; j < clause.length; j++) {
      const lit = clause[j];
      if (typeof lit !== 'number' || !Number.isSafeInteger(lit) || lit === 0) return false;
    }
  }
  return true;
}

/** Check if an unknown value is structurally a {@link CombP2BooleanFunctionLike}. */
function p2IsBoolFuncLike(value: unknown): value is CombP2BooleanFunctionLike {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return (
    rec.type === 'BooleanFunction' &&
    typeof rec.arity === 'number' &&
    Number.isSafeInteger(rec.arity) &&
    rec.arity >= 0 &&
    typeof rec.evaluate === 'function'
  );
}

/** Check if an unknown value is structurally a {@link CombP2BooleanAstNode}. */
function p2IsBoolAstNode(value: unknown): value is CombP2BooleanAstNode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return typeof rec.op === 'string';
}

interface P2NormalizedFormula {
  readonly numVars: number;
  readonly evalBits: (bits: readonly boolean[]) => boolean;
  readonly cnf?: readonly (readonly number[])[];
}

/** Normalize any supported Boolean formula representation into `(numVars, evalBits, cnf?)`. */
function p2NormalizeFormula(
  expr: CombP2BooleanFormulaInput,
  vars: readonly string[] | number | undefined,
  fnName: string
): P2NormalizedFormula {
  if (typeof expr === 'boolean') {
    const numVars = vars === undefined ? 0 : typeof vars === 'number' ? vars : vars.length;
    if (!Number.isSafeInteger(numVars) || numVars < 0 || numVars > 24) {
      throw new RangeError(`${fnName}: variable count must be in [0, 24]`);
    }
    return { numVars, evalBits: () => expr };
  }

  if (p2IsCnfClauses(expr)) {
    let maxVar = 0;
    for (let i = 0; i < expr.length; i++) {
      for (let j = 0; j < expr[i].length; j++) {
        const v = Math.abs(expr[i][j]);
        if (v > maxVar) maxVar = v;
      }
    }
    let numVars = maxVar;
    if (vars !== undefined) {
      numVars = typeof vars === 'number' ? vars : vars.length;
      if (!Number.isSafeInteger(numVars) || numVars < maxVar) {
        throw new RangeError(
          `${fnName}: variable count (${numVars}) must be >= max CNF literal (${maxVar})`
        );
      }
    }
    const evalBits = (bits: readonly boolean[]): boolean => {
      for (let i = 0; i < expr.length; i++) {
        const cl = expr[i];
        let sat = false;
        for (let j = 0; j < cl.length; j++) {
          const lit = cl[j];
          const val = bits[Math.abs(lit) - 1];
          if (lit > 0 ? val : !val) {
            sat = true;
            break;
          }
        }
        if (!sat) return false;
      }
      return true;
    };
    return { numVars, evalBits, cnf: expr };
  }

  if (p2IsBoolFuncLike(expr)) {
    const arity = expr.arity;
    if (vars !== undefined) {
      const n = typeof vars === 'number' ? vars : vars.length;
      if (n !== arity) {
        throw new RangeError(
          `${fnName}: variable count (${n}) must match BooleanFunction arity (${arity})`
        );
      }
    }
    return { numVars: arity, evalBits: (bits) => expr.evaluate(...bits) };
  }

  if (typeof expr === 'function') {
    const numVars =
      vars === undefined ? expr.length : typeof vars === 'number' ? vars : vars.length;
    if (!Number.isSafeInteger(numVars) || numVars < 0 || numVars > 22) {
      throw new RangeError(`${fnName}: variable count must be in [0, 22]`);
    }
    return { numVars, evalBits: (bits) => Boolean(expr(...bits)) };
  }

  let ast: CombP2BooleanAstNode;
  if (typeof expr === 'string') {
    ast = p2ParseBoolString(expr);
  } else if (p2IsBoolAstNode(expr)) {
    ast = expr;
  } else {
    throw new TypeError(
      `${fnName}: expr must be a Boolean string, AST node, BooleanFunction, predicate, boolean, or CNF clause array`
    );
  }

  const varList: string[] = [];
  if (Array.isArray(vars)) {
    for (let i = 0; i < vars.length; i++) {
      if (typeof vars[i] !== 'string') {
        throw new TypeError(`${fnName}: vars entries must be strings`);
      }
      varList.push(vars[i]);
    }
  } else if (vars === undefined) {
    p2CollectAstVars(ast, new Set<string>(), varList);
  } else {
    throw new TypeError(
      `${fnName}: vars must be an array of variable names for formula expressions`
    );
  }

  const varIndex = new Map<string, number>();
  for (let i = 0; i < varList.length; i++) varIndex.set(varList[i], i);

  return {
    numVars: varList.length,
    evalBits: (bits) => p2EvalAst(ast, varIndex, bits),
  };
}

/** Fast DPLL solver with unit propagation for DIMACS CNF (handles large variable counts cleanly). */
function p2DpllCnf(
  numVars: number,
  clauses: readonly (readonly number[])[],
  maxModels: number
): { readonly models: boolean[][]; readonly exactCount: number | null } {
  // Assignment: 0 = unassigned, 1 = true, -1 = false (1-indexed 1..numVars).
  const assign = new Int8Array(numVars + 1);
  const models: boolean[][] = [];
  let totalCount = 0;
  const countAll = maxModels === Infinity;

  // Clean recursive DPLL with proper branch-point undo.
  const solve = (trail: number[]): void => {
    if (!countAll && models.length >= maxModels) return;

    const entryTrailLen = trail.length;
    let conflict = false;
    let propagated = true;
    while (propagated && !conflict) {
      propagated = false;
      for (let i = 0; i < clauses.length; i++) {
        const cl = clauses[i];
        let sat = false;
        let unassignedCount = 0;
        let lastLit = 0;
        for (let j = 0; j < cl.length; j++) {
          const lit = cl[j];
          const v = assign[Math.abs(lit)];
          if (v === 0) {
            unassignedCount++;
            lastLit = lit;
          } else if ((lit > 0 && v === 1) || (lit < 0 && v === -1)) {
            sat = true;
            break;
          }
        }
        if (sat) continue;
        if (unassignedCount === 0) {
          conflict = true;
          break;
        }
        if (unassignedCount === 1) {
          const vr = Math.abs(lastLit);
          assign[vr] = lastLit > 0 ? 1 : -1;
          trail.push(vr);
          propagated = true;
        }
      }
    }

    if (!conflict) {
      let branchVar = 0;
      for (let v = 1; v <= numVars; v++) {
        if (assign[v] === 0) {
          branchVar = v;
          break;
        }
      }
      if (branchVar === 0) {
        totalCount++;
        if (models.length < maxModels) {
          const sol = new Array<boolean>(numVars);
          for (let v = 1; v <= numVars; v++) sol[v - 1] = assign[v] === 1;
          models.push(sol);
        }
      } else {
        const branchTrailLen = trail.length;
        assign[branchVar] = 1;
        trail.push(branchVar);
        solve(trail);
        while (trail.length > branchTrailLen) {
          const popped = trail.pop();
          if (popped !== undefined) assign[popped] = 0;
        }

        if (countAll || models.length < maxModels) {
          assign[branchVar] = -1;
          trail.push(branchVar);
          solve(trail);
          while (trail.length > branchTrailLen) {
            const popped = trail.pop();
            if (popped !== undefined) assign[popped] = 0;
          }
        }
      }
    }

    while (trail.length > entryTrailLen) {
      const popped = trail.pop();
      if (popped !== undefined) assign[popped] = 0;
    }
  };

  solve([]);
  return { models, exactCount: countAll ? totalCount : null };
}

/**
 * Count the exact number of truth assignments satisfying the Boolean formula `expr`,
 * matching Wolfram `SatisfiabilityCount[expr, vars?]`.
 *
 * Accepts Boolean formula strings (`'(a || b) && (!a || c)'`), `#1663` `BooleanExprNode`
 * ASTs, `BooleanFunctionObject`, JS predicates, Boolean constants, or DIMACS CNF clause arrays.
 *
 * @param expr - Boolean formula or CNF clause list.
 * @param vars - Optional ordered list of variable names (or variable count for CNF/predicates).
 * @returns Exact non-negative integer count of satisfying truth assignments.
 * @throws TypeError if `expr` or `vars` has an invalid type.
 * @throws RangeError if formula syntax is invalid or variable count exceeds exhaustive guard (`20` for general formulas, `30` for CNF).
 */
export function satisfiabilityCount(
  expr: CombP2BooleanFormulaInput,
  vars?: readonly string[] | number
): number {
  const norm = p2NormalizeFormula(expr, vars, 'satisfiabilityCount');
  const n = norm.numVars;

  if (norm.cnf !== undefined && n > 14) {
    if (n > 30) {
      throw new RangeError(
        `satisfiabilityCount: CNF variable count (${n}) exceeds exact model-counting guard (30)`
      );
    }
    const { exactCount } = p2DpllCnf(n, norm.cnf, Infinity);
    return exactCount ?? 0;
  }

  if (n > 20) {
    throw new RangeError(
      `satisfiabilityCount: variable count (${n}) exceeds truth-table counting guard (20)`
    );
  }
  const total = 1 << n;
  const bits = new Array<boolean>(n);
  let count = 0;
  for (let mask = 0; mask < total; mask++) {
    for (let i = 0; i < n; i++) {
      bits[i] = ((mask >> (n - 1 - i)) & 1) === 1;
    }
    if (norm.evalBits(bits)) count++;
  }
  return count;
}

/**
 * Find up to `count` (default `1`, pass `Infinity` or `'All'` for all) truth assignments
 * satisfying the Boolean formula `expr`, matching Wolfram `SatisfiabilityInstances[expr, vars?, m?]`.
 *
 * Assignments are returned in Wolfram truth-table order (`(true, ..., true)` first down to
 * `(false, ..., false)`), where each instance is a `boolean[]` aligned with `vars`.
 *
 * @param expr - Boolean formula or DIMACS CNF clause list.
 * @param vars - Optional ordered list of variable names (or variable count for CNF/predicates).
 * @param count - Maximum number of satisfying assignments to return (`1` default, or `Infinity` / `'All'`).
 * @returns Array of satisfying truth-value tuples `boolean[][]` (`[]` if unsatisfiable).
 */
export function satisfiabilityInstances(
  expr: CombP2BooleanFormulaInput,
  vars?: readonly string[] | number,
  count: number | 'All' = 1
): boolean[][] {
  let maxModels: number;
  if (count === 'All' || count === Infinity) {
    maxModels = Infinity;
  } else if (typeof count === 'number') {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(
        `satisfiabilityInstances: count must be a non-negative integer, Infinity, or 'All' (got ${count})`
      );
    }
    maxModels = count;
  } else {
    throw new TypeError("satisfiabilityInstances: count must be a number or 'All'");
  }
  if (maxModels === 0) return [];

  const norm = p2NormalizeFormula(expr, vars, 'satisfiabilityInstances');
  const n = norm.numVars;

  if (norm.cnf !== undefined && (n > 14 || maxModels < 1000)) {
    if (n > 64) {
      throw new RangeError(
        `satisfiabilityInstances: CNF variable count (${n}) exceeds DPLL guard (64)`
      );
    }
    return p2DpllCnf(n, norm.cnf, maxModels).models;
  }

  if (n > 20) {
    throw new RangeError(
      `satisfiabilityInstances: variable count (${n}) exceeds truth-table search guard (20)`
    );
  }

  const total = 1 << n;
  const bits = new Array<boolean>(n);
  const instances: boolean[][] = [];
  // Iterate mask from (2^n - 1) down to 0 so (true, ..., true) is tested first (Wolfram order).
  for (let mask = total - 1; mask >= 0 && instances.length < maxModels; mask--) {
    for (let i = 0; i < n; i++) {
      bits[i] = ((mask >> (n - 1 - i)) & 1) === 1;
    }
    if (norm.evalBits(bits)) {
      instances.push(bits.slice());
    }
  }
  return instances;
}

/**
 * Test whether a Boolean function `expr` is **unate** (monotone in every variable: for each
 * variable `x_i`, either flipping `x_i: false -> true` never changes `f` from `true` to `false`,
 * or it never changes `f` from `false` to `true`), matching Wolfram `UnateQ[expr, vars?]`.
 *
 * Also accepts a raw Boolean truth-table array of length `2^n` (ascending binary index order
 * where bit `n - 1 - i` corresponds to variable `i`).
 *
 * @param expr - Boolean formula, predicate, CNF clause list, or length-`2^n` `boolean[]` truth table.
 * @param vars - Optional variable names or variable count.
 * @param options - Optional `{ polarity?: 'any' | 'positive' | 'negative' }`.
 * @returns `true` iff `expr` is unate (with the requested polarity).
 */
export function unateQ(
  expr: CombP2BooleanFormulaInput | readonly boolean[],
  vars?: readonly string[] | number,
  options: CombP2UnateOptions = {}
): boolean {
  const polarity = options.polarity ?? 'any';
  if (polarity !== 'any' && polarity !== 'positive' && polarity !== 'negative') {
    throw new RangeError(
      `unateQ: polarity must be 'any', 'positive', or 'negative' (got '${String(polarity)}')`
    );
  }

  let table: Uint8Array;
  let n: number;

  if (Array.isArray(expr) && (expr.length === 0 || typeof expr[0] === 'boolean')) {
    const len = expr.length;
    if (len === 0 || (len & (len - 1)) !== 0) {
      throw new RangeError(`unateQ: Boolean truth table length must be a power of 2 (got ${len})`);
    }
    n = Math.round(Math.log2(len));
    table = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      if (typeof expr[i] !== 'boolean') {
        throw new TypeError('unateQ: truth table entries must be booleans');
      }
      table[i] = expr[i] ? 1 : 0;
    }
  } else {
    const norm = p2NormalizeFormula(expr as CombP2BooleanFormulaInput, vars, 'unateQ');
    n = norm.numVars;
    if (n > 20) {
      throw new RangeError(`unateQ: variable count (${n}) exceeds exact truth-table guard (20)`);
    }
    const total = 1 << n;
    table = new Uint8Array(total);
    const bits = new Array<boolean>(n);
    for (let mask = 0; mask < total; mask++) {
      for (let i = 0; i < n; i++) {
        bits[i] = ((mask >> (n - 1 - i)) & 1) === 1;
      }
      table[mask] = norm.evalBits(bits) ? 1 : 0;
    }
  }

  const total = 1 << n;
  for (let i = 0; i < n; i++) {
    const bit = 1 << (n - 1 - i);
    let sawUp = false; // f(..., 0, ...) = 0 and f(..., 1, ...) = 1 (positive dependence)
    let sawDown = false; // f(..., 0, ...) = 1 and f(..., 1, ...) = 0 (negative dependence)
    for (let mask = 0; mask < total; mask++) {
      if ((mask & bit) !== 0) continue;
      const v0 = table[mask];
      const v1 = table[mask | bit];
      if (v0 < v1) sawUp = true;
      else if (v0 > v1) sawDown = true;
      if (sawUp && sawDown) return false;
    }
    if (polarity === 'positive' && sawDown) return false;
    if (polarity === 'negative' && sawUp) return false;
  }
  return true;
}
