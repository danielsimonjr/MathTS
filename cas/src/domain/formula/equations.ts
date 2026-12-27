/**
 * Equation & inequality manipulation, interval membership, and region
 * predicates for `@danielsimonjr/mathts-functions` (#1618):
 * - `lhs`, `rhs` (MATLAB)
 * - `addSides`, `subtractSides`, `multiplySides`, `divideSides`, `applySides` (Mathematica)
 * - `between` (Mathematica `Between`)
 * - `strictInequalities`, `isStrictInequality` (Mathematica `StrictInequalities`)
 * - `regionFunction` (Mathematica `RegionFunction`)
 *
 * @packageDocumentation
 */

import {
  type RelationOp,
  evalExprReal,
  exprVars,
  parseChainedRelations,
  parseExpr,
  parseRelation,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type AssumptionInput,
  inferSign,
} from '../../../../functions/src/typed/algebra/assumptions-store.js';
import { simplifyExprAst } from '../../../../functions/src/typed/algebra/symbolic-simplify.js';

// =============================================================================
// Rows 14 & 16: lhs / rhs (MATLAB)
// =============================================================================

function requireRelation(fnName: string, eq: string) {
  if (typeof eq !== 'string') {
    throw new TypeError(`${fnName} expects a relational expression string, got ${typeof eq}`);
  }
  const rel = parseRelation(eq);
  if (rel === null) {
    throw new Error(`${fnName}: '${eq}' is not an equation or inequality`);
  }
  return rel;
}

/**
 * Extract the left-hand side of an equation or inequality string
 * (MATLAB `lhs(eq)`).
 *
 * @param eq - Equation or inequality string (`'a = b'`, `'a == b'`, `'x < 3'`, etc.)
 * @returns Left-hand side expression string
 */
export function lhs(eq: string): string {
  return requireRelation('lhs', eq).lhs;
}

/**
 * Extract the right-hand side of an equation or inequality string
 * (MATLAB `rhs(eq)`).
 *
 * @param eq - Equation or inequality string (`'a = b'`, `'a == b'`, `'x < 3'`, etc.)
 * @returns Right-hand side expression string
 */
export function rhs(eq: string): string {
  return requireRelation('rhs', eq).rhs;
}

// =============================================================================
// Rows 22, 23, 27, 41, 60: AddSides / SubtractSides / MultiplySides / DivideSides / ApplySides
// =============================================================================

function isInequalityOp(op: RelationOp): boolean {
  return op === '<' || op === '<=' || op === '>' || op === '>=';
}

function flipInequality(op: RelationOp): RelationOp {
  switch (op) {
    case '<':
      return '>';
    case '<=':
      return '>=';
    case '>':
      return '<';
    case '>=':
      return '<=';
    default:
      return op;
  }
}

function combineAddOps(op1: RelationOp, op2: RelationOp): RelationOp {
  if (op1 === '=' || op1 === '==') return op2;
  if (op2 === '=' || op2 === '==') return op1;
  if ((op1 === '<' || op1 === '<=') && (op2 === '<' || op2 === '<=')) {
    return op1 === '<' || op2 === '<' ? '<' : '<=';
  }
  if ((op1 === '>' || op1 === '>=') && (op2 === '>' || op2 === '>=')) {
    return op1 === '>' || op2 === '>' ? '>' : '>=';
  }
  throw new Error(`Cannot add relations with incompatible operators '${op1}' and '${op2}'`);
}

function simplifySide(expr: string, assumptions?: AssumptionInput): string {
  return simplifyExprAst(expr, assumptions !== undefined ? { assumptions } : undefined);
}

/**
 * Add an expression to both sides of an equation or inequality, or add two
 * equations / same-direction inequalities side-by-side (Mathematica `AddSides`).
 *
 * @param eq1 - Equation or inequality string
 * @param eq2OrTerm - Expression to add to both sides, or a second equation/inequality
 * @returns Resulting simplified equation or inequality string
 */
export function addSides(eq1: string, eq2OrTerm: string): string {
  const r1 = requireRelation('addSides', eq1);
  if (typeof eq2OrTerm !== 'string') {
    throw new TypeError(`addSides expects a string second argument, got ${typeof eq2OrTerm}`);
  }
  const r2 = parseRelation(eq2OrTerm);
  if (r2 !== null) {
    const op = combineAddOps(r1.op, r2.op);
    const left = simplifySide(`(${r1.lhs}) + (${r2.lhs})`);
    const right = simplifySide(`(${r1.rhs}) + (${r2.rhs})`);
    return `${left} ${op} ${right}`;
  }
  const left = simplifySide(`(${r1.lhs}) + (${eq2OrTerm})`);
  const right = simplifySide(`(${r1.rhs}) + (${eq2OrTerm})`);
  return `${left} ${r1.op} ${right}`;
}

/**
 * Subtract an expression from both sides of an equation or inequality, or
 * subtract two equations / opposite-direction inequalities side-by-side
 * (Mathematica `SubtractSides`).
 *
 * @param eq1 - Equation or inequality string
 * @param eq2OrTerm - Expression to subtract from both sides, or a second equation/inequality
 * @returns Resulting simplified equation or inequality string
 */
export function subtractSides(eq1: string, eq2OrTerm: string): string {
  const r1 = requireRelation('subtractSides', eq1);
  if (typeof eq2OrTerm !== 'string') {
    throw new TypeError(`subtractSides expects a string second argument, got ${typeof eq2OrTerm}`);
  }
  const r2 = parseRelation(eq2OrTerm);
  if (r2 !== null) {
    const op = combineAddOps(r1.op, flipInequality(r2.op));
    const left = simplifySide(`(${r1.lhs}) - (${r2.lhs})`);
    const right = simplifySide(`(${r1.rhs}) - (${r2.rhs})`);
    return `${left} ${op} ${right}`;
  }
  const left = simplifySide(`(${r1.lhs}) - (${eq2OrTerm})`);
  const right = simplifySide(`(${r1.rhs}) - (${eq2OrTerm})`);
  return `${left} ${r1.op} ${right}`;
}

/**
 * Multiply both sides of an equation or inequality by an expression (or
 * multiply two equations side-by-side) (Mathematica `MultiplySides`).
 *
 * When multiplying an inequality by a negative number or an expression
 * assumed negative, the inequality direction is reversed automatically.
 *
 * @param eq1 - Equation or inequality string
 * @param eq2OrFactor - Factor expression or second equation
 * @param assumptions - Optional assumptions used to determine factor sign for inequalities
 * @returns Resulting simplified equation or inequality string
 */
export function multiplySides(
  eq1: string,
  eq2OrFactor: string,
  assumptions?: AssumptionInput
): string {
  const r1 = requireRelation('multiplySides', eq1);
  if (typeof eq2OrFactor !== 'string') {
    throw new TypeError(
      `multiplySides expects a string second argument, got ${typeof eq2OrFactor}`
    );
  }
  const r2 = parseRelation(eq2OrFactor);
  if (r2 !== null) {
    if (isInequalityOp(r1.op) || isInequalityOp(r2.op)) {
      throw new Error(
        'multiplySides: side-by-side multiplication of inequalities requires sign verification on both sides'
      );
    }
    const left = simplifySide(`(${r1.lhs})*(${r2.lhs})`, assumptions);
    const right = simplifySide(`(${r1.rhs})*(${r2.rhs})`, assumptions);
    return `${left} ${r1.op} ${right}`;
  }

  let op = r1.op;
  if (isInequalityOp(op)) {
    const factorAst = parseExpr(eq2OrFactor);
    const sign = inferSign(factorAst, assumptions);
    if (sign === 'zero') {
      throw new Error('multiplySides: cannot multiply an inequality by zero');
    }
    if (sign === 'negative') {
      op = flipInequality(op);
    } else if (sign !== 'positive') {
      throw new Error(
        `multiplySides: cannot determine sign of '${eq2OrFactor}' for inequality (pass assumptions)`
      );
    }
  }

  const left = simplifySide(`(${r1.lhs})*(${eq2OrFactor})`, assumptions);
  const right = simplifySide(`(${r1.rhs})*(${eq2OrFactor})`, assumptions);
  return `${left} ${op} ${right}`;
}

/**
 * Divide both sides of an equation or inequality by a nonzero expression (or
 * divide two equations side-by-side) (Mathematica `DivideSides`).
 *
 * Reverses inequality direction when dividing by a negative number or an
 * expression assumed negative; throws on division by zero.
 *
 * @param eq1 - Equation or inequality string
 * @param eq2OrDivisor - Divisor expression or second equation
 * @param assumptions - Optional assumptions used to determine divisor sign for inequalities
 * @returns Resulting simplified equation or inequality string
 */
export function divideSides(
  eq1: string,
  eq2OrDivisor: string,
  assumptions?: AssumptionInput
): string {
  const r1 = requireRelation('divideSides', eq1);
  if (typeof eq2OrDivisor !== 'string') {
    throw new TypeError(`divideSides expects a string second argument, got ${typeof eq2OrDivisor}`);
  }
  const r2 = parseRelation(eq2OrDivisor);
  if (r2 !== null) {
    if (isInequalityOp(r1.op) || isInequalityOp(r2.op)) {
      throw new Error(
        'divideSides: side-by-side division of inequalities requires sign verification'
      );
    }
    const left = simplifySide(`(${r1.lhs})/(${r2.lhs})`, assumptions);
    const right = simplifySide(`(${r1.rhs})/(${r2.rhs})`, assumptions);
    return `${left} ${r1.op} ${right}`;
  }

  const divAst = parseExpr(eq2OrDivisor);
  const sign = inferSign(divAst, assumptions);
  if (sign === 'zero') {
    throw new RangeError('divideSides: division by zero');
  }

  let op = r1.op;
  if (isInequalityOp(op)) {
    if (sign === 'negative') {
      op = flipInequality(op);
    } else if (sign !== 'positive') {
      throw new Error(
        `divideSides: cannot determine sign of '${eq2OrDivisor}' for inequality (pass assumptions)`
      );
    }
  }

  const left = simplifySide(`(${r1.lhs})/(${eq2OrDivisor})`, assumptions);
  const right = simplifySide(`(${r1.rhs})/(${eq2OrDivisor})`, assumptions);
  return `${left} ${op} ${right}`;
}

/**
 * Apply a function (by function name string such as `'exp'` / `'sin'` or a
 * transformation callback `(side: string) => string`) to every side of an
 * equation or chained relation, simplifying each side (Mathematica `ApplySides`).
 *
 * @param fn - Function name string or callback transforming each side
 * @param eq - Equation or relational expression string
 * @returns Transformed equation or relation string
 */
export function applySides(fn: string | ((side: string) => string), eq: string): string {
  if (typeof eq !== 'string') {
    throw new TypeError(`applySides expects a relational string, got ${typeof eq}`);
  }
  if (typeof fn !== 'string' && typeof fn !== 'function') {
    throw new TypeError('applySides expects a function name string or callback');
  }
  const { sides, ops } = parseChainedRelations(eq);
  if (ops.length === 0) {
    throw new Error(`applySides: '${eq}' is not an equation or inequality`);
  }
  const applyOne = (side: string): string => {
    const raw = typeof fn === 'function' ? fn(side) : `${fn}(${side})`;
    return simplifyExprAst(raw);
  };
  const transformed = sides.map(applyOne);
  let out = transformed[0];
  for (let i = 0; i < ops.length; i += 1) {
    out += ` ${ops[i]} ${transformed[i + 1]}`;
  }
  return out;
}

// =============================================================================
// Row 24: between (Mathematica `Between`)
// =============================================================================

/** Closed numeric interval `[min, max]`. */
export type ClosedInterval = readonly [number, number];

function isIntervalTuple(v: unknown): v is ClosedInterval {
  return Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number';
}

function isIntervalList(v: unknown): v is readonly ClosedInterval[] {
  return Array.isArray(v) && v.length > 0 && v.every((item) => isIntervalTuple(item));
}

function checkNumericBetween(x: number, intervals: readonly ClosedInterval[]): boolean {
  if (Number.isNaN(x)) return false;
  for (const [lo, hi] of intervals) {
    if (Number.isNaN(lo) || Number.isNaN(hi)) continue;
    if (lo <= x && x <= hi) return true;
  }
  return false;
}

/**
 * Test whether a numeric value lies within `[min, max]` (or any interval in a
 * list of closed intervals), return a curried predicate in 1-argument operator
 * form, or construct a symbolic inequality string for a symbolic expression
 * (Mathematica `Between`).
 */
export function between(bounds: ClosedInterval | readonly ClosedInterval[]): (x: number) => boolean;
export function between(x: number, bounds: ClosedInterval | readonly ClosedInterval[]): boolean;
export function between(expr: string, bounds: readonly [number | string, number | string]): string;
export function between(
  first: number | string | ClosedInterval | readonly ClosedInterval[],
  second?: ClosedInterval | readonly ClosedInterval[] | readonly [number | string, number | string]
): boolean | string | ((x: number) => boolean) {
  // 1-arg curried operator form: between([min, max]) or between([[a1, b1], [a2, b2]])
  if (second === undefined) {
    if (isIntervalTuple(first)) {
      const tuple: ClosedInterval = [first[0], first[1]];
      return (x: number): boolean => {
        if (typeof x !== 'number') throw new TypeError('between predicate expects a number');
        return checkNumericBetween(x, [tuple]);
      };
    }
    if (isIntervalList(first)) {
      const list: ClosedInterval[] = first.map(([a, b]) => [a, b]);
      return (x: number): boolean => {
        if (typeof x !== 'number') throw new TypeError('between predicate expects a number');
        return checkNumericBetween(x, list);
      };
    }
    throw new TypeError('between expects (x, [min, max]) or ([min, max])');
  }

  if (typeof first === 'number') {
    if (isIntervalTuple(second)) {
      return checkNumericBetween(first, [second]);
    }
    if (isIntervalList(second)) {
      return checkNumericBetween(first, second);
    }
    throw new TypeError('between expects bounds as [min, max] or Array<[min, max]>');
  }

  if (typeof first === 'string') {
    if (!Array.isArray(second) || second.length !== 2) {
      throw new TypeError('between expects a [min, max] bounds tuple for symbolic expressions');
    }
    const [lo, hi] = second;
    return `${String(lo)} <= ${first.trim()} && ${first.trim()} <= ${String(hi)}`;
  }

  throw new TypeError(`between expects a number, string, or interval tuple, got ${typeof first}`);
}

// =============================================================================
// Row 59: strictInequalities / isStrictInequality (Mathematica)
// =============================================================================

/**
 * Convert between strict (`<`, `>`) and non-strict (`<=`, `>=`) inequalities
 * throughout a symbolic relational or compound boolean expression string
 * (Mathematica `StrictInequalities` option/helper).
 *
 * @param expr - Inequality or compound boolean expression string
 * @param strict - When `true` (default), converts `<=`/`>=` to `<`/`>`; when `false`, relaxes `<`/`>` to `<=`/`>=`
 * @returns Rewritten inequality expression string
 */
export function strictInequalities(expr: string, strict = true): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`strictInequalities expects a string expression, got ${typeof expr}`);
  }
  if (typeof strict !== 'boolean') {
    throw new TypeError(`strictInequalities expects a boolean strict flag, got ${typeof strict}`);
  }
  if (strict) {
    return expr.replace(/<=/g, '<').replace(/>=/g, '>');
  }
  // Relax strict `<` / `>` without doubling existing `<=` / `>=`
  return expr.replace(/<(?!=)/g, '<=').replace(/>(?!=)/g, '>=');
}

/**
 * Return `true` iff every relational operator in `expr` is a strict inequality
 * (`<` or `>`).
 *
 * @param expr - Relational or compound boolean expression string
 * @returns `true` if `expr` contains at least one `<`/`>` and no `<=`/`>=`/`=`/`==`
 */
export function isStrictInequality(expr: string): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`isStrictInequality expects a string expression, got ${typeof expr}`);
  }
  const parts = expr.split(/&&|\|\|/);
  let foundAny = false;
  for (const part of parts) {
    const cleaned = part.trim().replace(/^!\s*/, '');
    const { ops } = parseChainedRelations(cleaned);
    for (const op of ops) {
      foundAny = true;
      if (op !== '<' && op !== '>') return false;
    }
  }
  return foundAny;
}

// =============================================================================
// Row 58: regionFunction (Mathematica `RegionFunction`)
// =============================================================================

/** Callable region membership predicate returned by {@link regionFunction}. */
export interface RegionPredicate {
  /** Test whether the point `coords` lies inside the region. */
  (...coords: number[]): boolean;
  /** Original symbolic expression (or `'<function>'` for JS callbacks). */
  readonly expression: string;
  /** Ordered coordinate variable names bound to positional arguments. */
  readonly variables: readonly string[];
  /** Filter an array of coordinate tuples to those lying inside the region. */
  filter(points: readonly (readonly number[])[]): number[][];
}

function compareValues(op: RelationOp, a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  switch (op) {
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    case '>=':
      return a >= b;
    case '=':
    case '==':
      return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
    case '!=':
      return Math.abs(a - b) > 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
  }
}

/** Parse a boolean combination (`||`, `&&`, `!`, parentheses, chained relations) into an evaluator. */
function compileRegionExpression(
  spec: string,
  explicitVars?: readonly string[]
): { evalScope: (scope: Record<string, number>) => boolean; vars: string[] } {
  const discovered = new Set<string>();

  function splitTopLevelBool(src: string, sep: '&&' | '||'): string[] {
    const out: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < src.length; i += 1) {
      const c = src[i];
      if (c === '(') depth += 1;
      else if (c === ')') depth -= 1;
      else if (depth === 0 && src.slice(i, i + 2) === sep) {
        out.push(src.slice(start, i).trim());
        i += 1;
        start = i + 1;
      }
    }
    out.push(src.slice(start).trim());
    return out;
  }

  function stripOuterParens(src: string): string {
    let s = src.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      let depth = 0;
      let wrapsWhole = true;
      for (let i = 0; i < s.length; i += 1) {
        if (s[i] === '(') depth += 1;
        else if (s[i] === ')') depth -= 1;
        if (depth === 0 && i < s.length - 1) {
          wrapsWhole = false;
          break;
        }
      }
      if (!wrapsWhole) break;
      s = s.slice(1, -1).trim();
    }
    return s;
  }

  function compileNode(raw: string): (scope: Record<string, number>) => boolean {
    const s = stripOuterParens(raw);
    if (s === 'true') return () => true;
    if (s === 'false') return () => false;

    const orParts = splitTopLevelBool(s, '||');
    if (orParts.length > 1) {
      const subs = orParts.map(compileNode);
      return (scope) => subs.some((fn) => fn(scope));
    }

    const andParts = splitTopLevelBool(s, '&&');
    if (andParts.length > 1) {
      const subs = andParts.map(compileNode);
      return (scope) => subs.every((fn) => fn(scope));
    }

    if (s.startsWith('!')) {
      const sub = compileNode(s.slice(1));
      return (scope) => !sub(scope);
    }

    const { sides, ops } = parseChainedRelations(s);
    if (ops.length === 0) {
      throw new SyntaxError(`regionFunction: expected a relational condition in '${raw}'`);
    }
    const sideAsts = sides.map((side) => {
      const ast = parseExpr(side);
      for (const v of exprVars(ast)) discovered.add(v);
      return ast;
    });
    return (scope) => {
      const vals = sideAsts.map((ast) => evalExprReal(ast, scope));
      for (let i = 0; i < ops.length; i += 1) {
        if (!compareValues(ops[i], vals[i], vals[i + 1])) return false;
      }
      return true;
    };
  }

  const evalScope = compileNode(spec);
  const vars =
    explicitVars !== undefined
      ? [...explicitVars]
      : [...discovered].sort((a, b) => {
          // Conventional coordinate ordering: x, y, z first, then alphabetical
          const order = ['x', 'y', 'z', 't', 'r', 'theta', 'phi'];
          const ia = order.indexOf(a);
          const ib = order.indexOf(b);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.localeCompare(b);
        });
  return { evalScope, vars };
}

/**
 * Construct a callable region membership predicate from a symbolic inequality /
 * boolean condition string (e.g. `'x^2 + y^2 <= 1'`, `'x > 0 && y > 0 && x + y < 1'`)
 * or a JavaScript predicate callback (Mathematica `RegionFunction`).
 *
 * @param spec - Symbolic region inequality string or boolean predicate function
 * @param vars - Optional ordered coordinate variable names (defaults to `x, y, z, ...`)
 * @returns Callable {@link RegionPredicate} with `.expression`, `.variables`, and `.filter(points)`
 */
export function regionFunction(
  spec: string | ((...coords: number[]) => boolean),
  vars?: readonly string[]
): RegionPredicate {
  if (typeof spec === 'function') {
    const varNames = vars !== undefined ? [...vars] : [];
    const pred = ((...coords: number[]): boolean => {
      if (coords.some((c) => typeof c !== 'number' || !Number.isFinite(c))) return false;
      return Boolean(spec(...coords));
    }) as RegionPredicate;
    Object.defineProperties(pred, {
      expression: { value: '<function>', enumerable: true },
      variables: { value: Object.freeze(varNames), enumerable: true },
      filter: {
        value: (points: readonly (readonly number[])[]): number[][] =>
          points.filter((pt) => pred(...pt)).map((pt) => [...pt]),
        enumerable: true,
      },
    });
    return pred;
  }

  if (typeof spec !== 'string') {
    throw new TypeError(
      `regionFunction expects a condition string or function, got ${typeof spec}`
    );
  }
  const { evalScope, vars: boundVars } = compileRegionExpression(spec, vars);
  const pred = ((...coords: number[]): boolean => {
    if (coords.length < boundVars.length) return false;
    const scope: Record<string, number> = {};
    for (let i = 0; i < boundVars.length; i += 1) {
      const c = coords[i];
      if (typeof c !== 'number' || !Number.isFinite(c)) return false;
      scope[boundVars[i]] = c;
    }
    return evalScope(scope);
  }) as RegionPredicate;
  Object.defineProperties(pred, {
    expression: { value: spec.trim(), enumerable: true },
    variables: { value: Object.freeze(boundVars), enumerable: true },
    filter: {
      value: (points: readonly (readonly number[])[]): number[][] =>
        points.filter((pt) => pred(...pt)).map((pt) => [...pt]),
      enumerable: true,
    },
  });
  return pred;
}
