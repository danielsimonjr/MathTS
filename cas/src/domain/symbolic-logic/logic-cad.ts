/**
 * Symbolic Boolean algebra, Cylindrical Algebraic Decomposition (CAD),
 * quantifier elimination (`Exists`, `ForAll`), and assumption-aware
 * theorem proving (`isAlways`).
 *
 * Implements Issue #1624 rows 40 (`CylindricalDecomposition`), 46 (`Exists`),
 * 52 (`ForAll`), 66 (`isAlways`), and 79 (`LogicalExpand`).
 *
 * @packageDocumentation
 */

import { isSymValue, type SymValue } from '../../../../functions/src/shared/sym-brand.js';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { symbolicEqual } from '../../../../functions/src/factories/index.js';
import { variables } from '../../../../functions/src/typed/algebra.js';
import { getAssumptionBounds, hasAssumption } from '../symbolic-core/assumptions.js';
import { casDerivative, casSimplify } from '../symbolic-core/batch.js';
import { symScalarSimplify } from '../symbolic-matrix/symbolic-matrix.js';
import { eliminateComplex } from '../cell-decomposition/complex-elimination.js';
import { signHolds } from '../cell-decomposition/polynomial-formula.js';
import { decideOverIntegers, decomposeSystem } from '../cell-decomposition/real-decomposition.js';
import { type BoolNode, negateRelOp, parseBooleanFormula, type RelOp } from './boolean-formula.js';
import { type DomainName, inDomain, Integers, type SymbolicDomain } from './domains.js';

const KNOWN_CONST_SYMBOLS = new Set([
  'pi',
  'PI',
  'e',
  'E',
  'i',
  'I',
  'true',
  'false',
  'True',
  'False',
  'Infinity',
  'Inf',
  'NaN',
]);

// =============================================================================
// LogicalExpand (Row 79)
// =============================================================================

interface Literal {
  atom: string;
  negated: boolean;
}

/** Eliminate `implies`, `iff`, `xor` and push negations to leaves (NNF). */
function toNnf(node: BoolNode): BoolNode {
  switch (node.kind) {
    case 'const':
    case 'atom':
    case 'rel':
      return node;
    case 'implies':
      return toNnf({ kind: 'or', left: { kind: 'not', child: node.left }, right: node.right });
    case 'iff':
      return toNnf({
        kind: 'or',
        left: { kind: 'and', left: node.left, right: node.right },
        right: {
          kind: 'and',
          left: { kind: 'not', child: node.left },
          right: { kind: 'not', child: node.right },
        },
      });
    case 'xor':
      return toNnf({
        kind: 'or',
        left: { kind: 'and', left: node.left, right: { kind: 'not', child: node.right } },
        right: { kind: 'and', left: { kind: 'not', child: node.left }, right: node.right },
      });
    case 'and':
      return { kind: 'and', left: toNnf(node.left), right: toNnf(node.right) };
    case 'or':
      return { kind: 'or', left: toNnf(node.left), right: toNnf(node.right) };
    case 'not': {
      const c = node.child;
      if (c.kind === 'const') return { kind: 'const', value: !c.value };
      if (c.kind === 'not') return toNnf(c.child);
      if (c.kind === 'rel') {
        return { kind: 'rel', lhs: c.lhs, op: negateRelOp(c.op), rhs: c.rhs };
      }
      if (c.kind === 'and') {
        return {
          kind: 'or',
          left: toNnf({ kind: 'not', child: c.left }),
          right: toNnf({ kind: 'not', child: c.right }),
        };
      }
      if (c.kind === 'or') {
        return {
          kind: 'and',
          left: toNnf({ kind: 'not', child: c.left }),
          right: toNnf({ kind: 'not', child: c.right }),
        };
      }
      if (c.kind === 'implies' || c.kind === 'iff' || c.kind === 'xor') {
        return toNnf({ kind: 'not', child: toNnf(c) });
      }
      return { kind: 'not', child: c };
    }
  }
}

/** Convert NNF AST to DNF: array of conjunction clauses (empty array = false, [[]] = true). */
function nnfToDnf(node: BoolNode): Literal[][] {
  if (node.kind === 'const') return node.value ? [[]] : [];
  if (node.kind === 'atom') return [[{ atom: node.text, negated: false }]];
  if (node.kind === 'rel') {
    return [[{ atom: `${node.lhs} ${node.op} ${node.rhs}`, negated: false }]];
  }
  if (node.kind === 'not' && node.child.kind === 'atom') {
    return [[{ atom: node.child.text, negated: true }]];
  }
  if (node.kind === 'or') {
    return simplifyDnf([...nnfToDnf(node.left), ...nnfToDnf(node.right)]);
  }
  if (node.kind === 'and') {
    const left = nnfToDnf(node.left);
    const right = nnfToDnf(node.right);
    const out: Literal[][] = [];
    for (const cl of left) {
      for (const cr of right) {
        const merged = mergeClause(cl, cr);
        if (merged !== null) out.push(merged);
      }
    }
    return simplifyDnf(out);
  }
  return [];
}

function litKey(lit: Literal): string {
  return `${lit.negated ? '!' : ''}${lit.atom}`;
}

function mergeClause(a: readonly Literal[], b: readonly Literal[]): Literal[] | null {
  const byAtom = new Map<string, boolean>();
  for (const lit of [...a, ...b]) {
    const prev = byAtom.get(lit.atom);
    if (prev !== undefined && prev !== lit.negated) {
      // Contradiction: p && !p
      return null;
    }
    byAtom.set(lit.atom, lit.negated);
  }
  return [...byAtom.entries()]
    .sort((x, y) => x[0].localeCompare(y[0]))
    .map(([atom, negated]) => ({ atom, negated }));
}

function clauseSubsumes(smaller: readonly Literal[], larger: readonly Literal[]): boolean {
  if (smaller.length > larger.length) return false;
  const set = new Set(larger.map(litKey));
  return smaller.every((l) => set.has(litKey(l)));
}

function simplifyDnf(clauses: Literal[][]): Literal[][] {
  // Normalize each clause
  const cleaned: Literal[][] = [];
  for (const c of clauses) {
    const m = mergeClause(c, []);
    if (m === null) continue;
    if (m.length === 0) return [[]]; // tautology
    cleaned.push(m);
  }
  // Check pairwise complementary single-literal cancellation: (p && A) || (!p && A) -> A
  let current = cleaned;
  let changed = true;
  while (changed) {
    changed = false;
    // Remove duplicates & subsumed clauses
    const dedup: Literal[][] = [];
    current.sort((a, b) => a.length - b.length);
    for (const c of current) {
      if (!dedup.some((existing) => clauseSubsumes(existing, c))) {
        dedup.push(c);
      }
    }
    current = dedup;
    // Consensus / resolution on pairs differing in exactly 1 literal
    outer: for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        if (current[i].length !== current[j].length) continue;
        let diffAtom: string | null = null;
        let exactMatch = true;
        for (let k = 0; k < current[i].length; k++) {
          const li = current[i][k];
          const lj = current[j][k];
          if (li.atom !== lj.atom) {
            exactMatch = false;
            break;
          }
          if (li.negated !== lj.negated) {
            if (diffAtom !== null) {
              exactMatch = false;
              break;
            }
            diffAtom = li.atom;
          }
        }
        if (exactMatch && diffAtom !== null) {
          const reduced = current[i].filter((l) => l.atom !== diffAtom);
          if (reduced.length === 0) return [[]];
          current = [...current.filter((_, idx) => idx !== i && idx !== j), reduced];
          changed = true;
          break outer;
        }
      }
    }
  }
  return current;
}

function formatDnf(clauses: readonly Literal[][]): string {
  if (clauses.length === 0) return 'false';
  if (clauses.some((c) => c.length === 0)) return 'true';
  return clauses
    .map((c) =>
      c
        .map((l) => {
          if (!l.negated) return l.atom;
          return /^[A-Za-z_][A-Za-z0-9_]*$/.test(l.atom) ? `!${l.atom}` : `!(${l.atom})`;
        })
        .join(' && ')
    )
    .join(' || ');
}

/**
 * Expand a symbolic Boolean expression into simplified Disjunctive Normal Form
 * (Wolfram `LogicalExpand`), applying De Morgan's laws, distributivity of
 * conjunction over disjunction, implication/equivalence elimination, absorption,
 * and complementary cancellation.
 *
 * Supports operators `&&`/`and`, `||`/`or`, `!`/`~`/`not`, `xor`, `=>`/`->`/`implies`,
 * `<=>`/`iff`, constants `true`/`false`, and relational atoms (`x > 0`, `a == b`).
 *
 * @param expr - Boolean expression string or `SymExpr`
 * @returns Simplified DNF boolean formula string (`'true'`, `'false'`, or `'...'`)
 * @throws TypeError when `expr` is empty or not a string/`SymExpr`
 */
export function LogicalExpand(expr: string | SymValue): string {
  const raw = typeof expr === 'string' ? expr : isSymValue(expr) ? expr.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError('LogicalExpand: expected a non-empty boolean expression string or SymExpr');
  }
  const ast = parseBooleanFormula(raw);
  const nnf = toNnf(ast);
  const dnf = nnfToDnf(nnf);
  return formatDnf(dnf);
}

// =============================================================================
// CylindricalDecomposition (Row 40)
// =============================================================================

/** Evaluate a `BoolNode` at a concrete numeric assignment `scope`. */
function evalBoolAtPoint(node: BoolNode, scope: Record<string, number>): boolean {
  switch (node.kind) {
    case 'const':
      return node.value;
    case 'not':
      return !evalBoolAtPoint(node.child, scope);
    case 'and':
      return evalBoolAtPoint(node.left, scope) && evalBoolAtPoint(node.right, scope);
    case 'or':
      return evalBoolAtPoint(node.left, scope) || evalBoolAtPoint(node.right, scope);
    case 'xor':
      return evalBoolAtPoint(node.left, scope) !== evalBoolAtPoint(node.right, scope);
    case 'implies':
      return !evalBoolAtPoint(node.left, scope) || evalBoolAtPoint(node.right, scope);
    case 'iff':
      return evalBoolAtPoint(node.left, scope) === evalBoolAtPoint(node.right, scope);
    case 'atom':
      return Boolean(evaluate(node.text, scope));
    case 'rel': {
      const val = Number(evaluate(`(${node.lhs}) - (${node.rhs})`, scope));
      if (Number.isNaN(val)) return false;
      const scale = Math.max(
        1,
        Math.abs(Number(evaluate(node.lhs, scope))),
        Math.abs(Number(evaluate(node.rhs, scope)))
      );
      return signHolds(node.op, Math.abs(val) <= 1e-9 * scale ? 0 : val > 0 ? 1 : -1);
    }
  }
}

/**
 * The solution set of a system of polynomial inequalities as a cylindrical formula (Wolfram
 * `CylindricalDecomposition[ineqs, vars]`): bounds for the first variable, then bounds for the second
 * one in terms of the first, and so on.
 *
 * The decomposition is exact (projection with McCallum's or Hong's operator, sample points in number
 * fields). A side can have rational functions, roots, absolute values, algebraic numbers, and one of
 * `pi` and `e`. A bound is a rational function, a quadratic formula, or `Root([c0, c1, ...], k)`, the
 * `k`-th real root of `c0 + c1*y + ...`. A relation does not hold where a side is not real.
 *
 * @param formula - Relations joined by `&&`, `||`, `!`, `=>`, `<=>`
 * @param vars - The variable, or the list of variables in the order of the decomposition
 * @returns `'true'`, `'false'`, or a formula
 * @throws TypeError when `formula` or `vars` is invalid
 * @throws RangeError for other functions, names that are not in `vars`, or too many variables
 *
 * @example
 * CylindricalDecomposition('x^3 - x > 0', 'x') // => '-1 < x && x < 0 || x > 1'
 * CylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y'])
 * // => '-1 <= x && x <= 1 && -sqrt(1 - x^2) <= y && y <= sqrt(1 - x^2)'
 */
export function CylindricalDecomposition(
  formula: string | SymValue,
  vars: string | readonly string[]
): string {
  const raw = typeof formula === 'string' ? formula : isSymValue(formula) ? formula.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError('CylindricalDecomposition: formula must be a non-empty string or SymExpr');
  }
  const varList =
    typeof vars === 'string' ? [vars.trim()] : Array.isArray(vars) ? vars.map((v) => v.trim()) : [];
  if (varList.length === 0 || varList.some((v) => v === '')) {
    throw new TypeError(
      'CylindricalDecomposition: vars must be a non-empty variable name or array'
    );
  }
  const exact = decomposeSystem(parseBooleanFormula(raw), varList, [], 'CylindricalDecomposition');
  if (exact === null) throw unsupportedSystem('CylindricalDecomposition');
  return exact;
}

const unsupportedSystem = (caller: string): RangeError =>
  new RangeError(
    `${caller}: needs relations between rational functions, roots and absolute values of the ` +
      'listed variables, with algebraic numbers and at most one of pi and e'
  );

// =============================================================================
// Quantifier Elimination: Exists (Row 46) & ForAll (Row 52)
// =============================================================================

/** Domain accepted by {@link Exists} and {@link ForAll}. */
export type QuantifierDomain =
  'Reals' | 'Integers' | 'Booleans' | 'PositiveReals' | 'Complexes' | SymbolicDomain;

function normalizeQuantifierDomain(domain?: QuantifierDomain): string {
  if (domain === undefined) return 'Reals';
  if (typeof domain === 'object' && domain !== null && typeof domain.name === 'string') {
    return domain.name;
  }
  if (typeof domain === 'string') {
    const map: Record<string, string> = {
      Reals: 'Reals',
      real: 'Reals',
      Integers: 'Integers',
      integer: 'Integers',
      Booleans: 'Booleans',
      boolean: 'Booleans',
      PositiveReals: 'PositiveReals',
      positive: 'PositiveReals',
      Complexes: 'Complexes',
      complex: 'Complexes',
    };
    const res = map[domain.trim()];
    if (res) return res;
  }
  throw new TypeError(`Unsupported quantifier domain '${String(domain)}'`);
}

function collectFormulaVariables(node: BoolNode, out: Set<string>): void {
  if (node.kind === 'atom') {
    try {
      for (const v of variables(node.text)) {
        if (!KNOWN_CONST_SYMBOLS.has(v)) out.add(v);
      }
    } catch {
      if (/^[A-Za-z_]\w*$/.test(node.text) && !KNOWN_CONST_SYMBOLS.has(node.text)) {
        out.add(node.text);
      }
    }
    return;
  }
  if (node.kind === 'rel') {
    for (const side of [node.lhs, node.rhs]) {
      try {
        for (const v of variables(side)) {
          if (!KNOWN_CONST_SYMBOLS.has(v)) out.add(v);
        }
      } catch {
        // Ignore unparseable side
      }
    }
    return;
  }
  if (node.kind === 'not') {
    collectFormulaVariables(node.child, out);
    return;
  }
  if (
    node.kind === 'and' ||
    node.kind === 'or' ||
    node.kind === 'xor' ||
    node.kind === 'implies' ||
    node.kind === 'iff'
  ) {
    collectFormulaVariables(node.left, out);
    collectFormulaVariables(node.right, out);
  }
}

function substituteBoolVar(node: BoolNode, varName: string, val: boolean): BoolNode {
  switch (node.kind) {
    case 'const':
    case 'rel':
      return node;
    case 'atom':
      return node.text === varName ? { kind: 'const', value: val } : node;
    case 'not':
      return { kind: 'not', child: substituteBoolVar(node.child, varName, val) };
    case 'and':
      return {
        kind: 'and',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'or':
      return {
        kind: 'or',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'xor':
      return {
        kind: 'xor',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'implies':
      return {
        kind: 'implies',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'iff':
      return {
        kind: 'iff',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
  }
}

function resolveQuantifier(
  quantifier: 'exists' | 'forall',
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  const raw = typeof formula === 'string' ? formula : isSymValue(formula) ? formula.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError(
      `${quantifier === 'exists' ? 'Exists' : 'ForAll'}: formula must be a non-empty string or SymExpr`
    );
  }
  const qVars =
    typeof vars === 'string' ? [vars.trim()] : Array.isArray(vars) ? vars.map((v) => v.trim()) : [];
  if (qVars.length === 0 || qVars.some((v) => v === '')) {
    throw new TypeError(
      `${quantifier === 'exists' ? 'Exists' : 'ForAll'}: vars must be a non-empty variable name or list`
    );
  }
  const dom = normalizeQuantifierDomain(domain);
  let ast = parseBooleanFormula(raw);

  // Restrict PositiveReals domain by guarding with `v > 0`
  if (dom === 'PositiveReals') {
    let posGuard: BoolNode = { kind: 'rel', lhs: qVars[0], op: '>', rhs: '0' };
    for (let i = 1; i < qVars.length; i++) {
      posGuard = {
        kind: 'and',
        left: posGuard,
        right: { kind: 'rel', lhs: qVars[i], op: '>', rhs: '0' },
      };
    }
    ast =
      quantifier === 'exists'
        ? { kind: 'and', left: posGuard, right: ast }
        : { kind: 'implies', left: posGuard, right: ast };
  }

  // Booleans domain: eliminate by truth-table expansion
  if (dom === 'Booleans') {
    let acc: BoolNode = ast;
    for (const v of qVars) {
      const tBranch = substituteBoolVar(acc, v, true);
      const fBranch = substituteBoolVar(acc, v, false);
      acc =
        quantifier === 'exists'
          ? { kind: 'or', left: tBranch, right: fBranch }
          : { kind: 'and', left: tBranch, right: fBranch };
    }
    const expanded = formatDnf(nnfToDnf(toNnf(acc)));
    if (expanded === 'true') return true;
    if (expanded === 'false') return false;
    return expanded;
  }

  // Collect free variables
  const allVars = new Set<string>();
  collectFormulaVariables(ast, allVars);
  const qSet = new Set(qVars);
  const freeVars = [...allVars].filter((v) => !qSet.has(v));

  const caller = quantifier === 'exists' ? 'Exists' : 'ForAll';
  // Relations over the reals: exact cylindrical decomposition
  if (dom === 'Reals' || dom === 'PositiveReals') {
    const text = decomposeSystem(
      ast,
      [...freeVars, ...qVars],
      qVars.map(() => quantifier),
      caller
    );
    if (text === null) throw unsupportedSystem(caller);
    return text === 'true' ? true : text === 'false' ? false : text;
  }
  if (dom === 'Integers' && qVars.length === 1 && freeVars.length === 0) {
    const truth = decideOverIntegers(ast, qVars[0], quantifier);
    if (truth === null) throw unsupportedSystem(caller);
    return truth;
  }
  if (dom === 'Complexes') {
    const text = eliminateComplex(
      ast,
      freeVars,
      qVars.map((name) => ({ kind: quantifier, name }))
    );
    if (text !== null) return text === 'true' ? true : text === 'false' ? false : text;
  }
  throw new RangeError(
    `${caller}: over ${dom} this supports ` +
      (dom === 'Integers'
        ? 'one variable and no free name'
        : 'polynomial equations and inequations only')
  );
}

/**
 * Decide or eliminate an existential quantifier $\exists x \, P(x)$
 * (Wolfram `Exists[x, expr]`).
 *
 * - For closed sentences (no free parameters), returns `boolean`.
 * - With free names, returns a condition on them without quantifiers (or `boolean` when it is
 *   identically true or false), by an exact cylindrical decomposition over `Reals` and by algebraic
 *   elimination over `Complexes` (equations and inequations).
 * - Supports domains `'Reals'` (default), `'Integers'` / `Integers`,
 *   `'PositiveReals'`, `'Complexes'`, and `'Booleans'`.
 *
 * @param vars - Quantified variable name or array of variable names
 * @param formula - Formula string or `SymExpr`
 * @param domain - Quantification domain (default `'Reals'`)
 * @returns `boolean` for closed sentences, or quantifier-free condition `string`
 * @throws RangeError when the formula has functions that the domain does not support
 */
export function Exists(
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  return resolveQuantifier('exists', vars, formula, domain);
}

/**
 * Decide or eliminate a universal quantifier $\forall x \, P(x)$
 * (Wolfram `ForAll[x, expr]`).
 *
 * - For closed sentences (no free parameters), returns `boolean`.
 * - With free names, returns a condition on them without quantifiers (or `boolean` when it is
 *   identically true or false), by an exact cylindrical decomposition over `Reals` and by algebraic
 *   elimination over `Complexes` (equations and inequations).
 * - Supports domains `'Reals'` (default), `'Integers'` / `Integers`,
 *   `'PositiveReals'`, `'Complexes'`, and `'Booleans'`.
 *
 * @param vars - Quantified variable name or array of variable names
 * @param formula - Formula string or `SymExpr`
 * @param domain - Quantification domain (default `'Reals'`)
 * @returns `boolean` for closed sentences, or quantifier-free condition `string`
 * @throws RangeError when the formula has functions that the domain does not support
 */
export function ForAll(
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  return resolveQuantifier('forall', vars, formula, domain);
}

// =============================================================================
// isAlways (Row 66) — MATLAB Symbolic Theorem Prover Under Assumptions
// =============================================================================

/** Options for {@link isAlways}. */
export interface IsAlwaysOptions {
  /** Behavior when truth cannot be decided: `'false'` (MATLAB default) or `'error'`. */
  readonly unknown?: 'false' | 'error';
}

/** Build a boolean guard string encoding all active `assume(...)` interval bounds for `v`. */
function assumptionGuardForVar(v: string): string | null {
  const parts: string[] = [];
  const bounds = getAssumptionBounds(v);
  if (bounds) {
    if (Number.isFinite(bounds.min)) {
      parts.push(`${v} ${bounds.minInclusive ? '>=' : '>'} ${bounds.min}`);
    }
    if (Number.isFinite(bounds.max)) {
      parts.push(`${v} ${bounds.maxInclusive ? '<=' : '<'} ${bounds.max}`);
    }
  }
  if (
    hasAssumption(v, 'nonzero') &&
    !hasAssumption(v, 'positive') &&
    !hasAssumption(v, 'negative')
  ) {
    parts.push(`${v} != 0`);
  }
  return parts.length > 0 ? parts.join(' && ') : null;
}

/**
 * Decide a formula for all real (or integer) values that the active assumptions allow. Null for a
 * formula that the exact decomposition does not support.
 */
function proveForAll(names: readonly string[], formula: string): boolean | null {
  if (names.length === 0 || names.length > 4) return null;
  const guards = names.map(assumptionGuardForVar).filter((g): g is string => g !== null);
  const guarded = guards.length > 0 ? `(${guards.join(' && ')}) => (${formula})` : formula;
  const integer = names.some((v) => hasAssumption(v, 'integer'));
  if (integer && names.length > 1) {
    // True for all real numbers is true for the integers; false is not decided.
    const real = forAllOrNull(names, guarded, 'Reals');
    return real === true ? true : null;
  }
  return forAllOrNull(names, guarded, integer ? Integers : 'Reals');
}

function forAllOrNull(
  names: readonly string[],
  formula: string,
  domain: QuantifierDomain
): boolean | null {
  try {
    const truth = ForAll(names, formula, domain);
    return typeof truth === 'boolean' ? truth : null;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

/** Sample values consistent with active assumptions on `v` for counterexample detection. */
function sampleValuesForVar(v: string): number[] {
  const b = getAssumptionBounds(v);
  const isInt = hasAssumption(v, 'integer');
  const isEven = hasAssumption(v, 'even');
  const isOdd = hasAssumption(v, 'odd');
  const nonzero = hasAssumption(v, 'nonzero');
  const raw = isInt
    ? [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
    : [-3.5, -2, -1, -0.5, 0, 0.5, 1, 2, 3.5];

  const valid: number[] = [];
  for (const x of raw) {
    if (nonzero && x === 0) continue;
    if (isEven && x % 2 !== 0) continue;
    if (isOdd && Math.abs(x % 2) !== 1) continue;
    if (b) {
      if (Number.isFinite(b.min) && (b.minInclusive ? x < b.min : x <= b.min)) continue;
      if (Number.isFinite(b.max) && (b.maxInclusive ? x > b.max : x >= b.max)) continue;
    }
    valid.push(x);
  }
  if (valid.length === 0 && b) {
    // Construct interior point from finite bounds
    if (Number.isFinite(b.min) && Number.isFinite(b.max)) {
      const mid = 0.5 * (b.min + b.max);
      if (isInt) {
        const k = Math.ceil(b.minInclusive ? b.min : b.min + 1e-9);
        if (b.maxInclusive ? k <= b.max : k < b.max) valid.push(k);
      } else {
        valid.push(mid);
      }
    } else if (Number.isFinite(b.min)) {
      valid.push(isInt ? Math.floor(b.min) + 1 : b.min + 1);
    } else if (Number.isFinite(b.max)) {
      valid.push(isInt ? Math.ceil(b.max) - 1 : b.max - 1);
    }
  }
  return valid;
}

/**
 * Prove standard non-polynomial real inequalities (e.g. `abs(x) >= 0`,
 * `exp(x) > 0`, `cosh(x) >= 1`, `sqrt(x) >= 0`, `sin(x) <= 1`, `cos(x) >= -1`).
 */
function proveElementaryInequality(lhs: string, op: RelOp, rhs: string): boolean | null {
  const diff = symScalarSimplify(`(${lhs}) - (${rhs})`);
  // Constant numerical comparison
  if (variables(diff).filter((v) => !KNOWN_CONST_SYMBOLS.has(v)).length === 0) {
    try {
      const v = Number(evaluate(diff));
      if (Number.isFinite(v)) {
        const zero = Math.abs(v) < 1e-12;
        if (op === '==') return zero;
        if (op === '!=') return !zero;
        if (op === '<') return !zero && v < 0;
        if (op === '<=') return zero || v < 0;
        if (op === '>') return !zero && v > 0;
        if (op === '>=') return zero || v > 0;
      }
    } catch {
      // Fall through
    }
  }

  const l = lhs.trim();
  const r = rhs.trim();
  // abs(u) >= 0, sqrt(u) >= 0, exp(u) > 0, exp(u) >= 0
  if (r === '0') {
    if (/^abs\(.+\)$/.test(l) && op === '>=') return true;
    if (/^sqrt\(.+\)$/.test(l) && op === '>=') return true;
    if (/^exp\(.+\)$/.test(l) && (op === '>' || op === '>=' || op === '!=')) return true;
    if (/^cosh\(.+\)$/.test(l) && (op === '>' || op === '>=' || op === '!=')) return true;
  }
  if (l === '0') {
    if (/^abs\(.+\)$/.test(r) && op === '<=') return true;
    if (/^sqrt\(.+\)$/.test(r) && op === '<=') return true;
    if (/^exp\(.+\)$/.test(r) && (op === '<' || op === '<=' || op === '!=')) return true;
  }
  if (/^cosh\(.+\)$/.test(l) && r === '1' && op === '>=') return true;
  if (/^(sin|cos)\(.+\)$/.test(l)) {
    const rNum = Number(r);
    if (Number.isFinite(rNum)) {
      if (op === '<=' && rNum >= 1) return true;
      if (op === '<' && rNum > 1) return true;
      if (op === '>=' && rNum <= -1) return true;
      if (op === '>' && rNum < -1) return true;
    }
  }
  return null;
}

/**
 * Test whether a symbolic equation, inequality, or logical condition holds
 * universally under all active `assume(...)` properties and interval bounds
 * (MATLAB `isAlways`).
 *
 * Uses assumption-aware simplification (`casSimplify`), algebraic identity
 * checking (`symbolicEqual`), domain membership (`inDomain`), and exact CAD
 * universal quantifier elimination (`ForAll`).
 *
 * Universal validity requires defined operands throughout the assumed domain.
 * Simplification may cancel an excluded point or change a branch. Verify
 * those conditions independently when the answer is used in a proof.
 *
 * @param cond - Symbolic condition string, `SymExpr`, or boolean
 * @param options - Optional `{ unknown?: 'false' | 'error' }`
 * @returns The decision under active assumptions. By default, unknown also returns `false`.
 * @throws TypeError when `cond` is empty or not a string/`SymExpr`/`boolean`
 * @throws Error when `options.unknown === 'error'` and the condition is undecidable
 */
export function isAlways(cond: string | SymValue | boolean, options?: IsAlwaysOptions): boolean {
  if (typeof cond === 'boolean') return cond;
  const raw = typeof cond === 'string' ? cond.trim() : isSymValue(cond) ? cond.expr.trim() : '';
  if (typeof raw !== 'string' || raw === '') {
    throw new TypeError('isAlways: condition must be a non-empty string, SymExpr, or boolean');
  }
  if (raw === 'true' || raw === 'True') return true;
  if (raw === 'false' || raw === 'False') return false;

  // Handle symbolic domain membership predicates `in(expr, Domain)`
  const inMatch = raw.match(/^in\(\s*(.+)\s*,\s*([A-Za-z_]\w*)\s*\)$/);
  if (inMatch) {
    const res = inDomain(inMatch[1], inMatch[2] as DomainName);
    if (typeof res === 'boolean') return res;
    if (options?.unknown === 'error') {
      throw new Error(`isAlways: unable to decide '${raw}'`);
    }
    return false;
  }

  const ast = parseBooleanFormula(raw);

  // Compound conjunction / disjunction
  if (ast.kind === 'and') {
    const l = isAlways(formatNodeBrief(ast.left), options);
    if (!l) return false;
    return isAlways(formatNodeBrief(ast.right), options);
  }

  // Handle simple equality/inequality with assumption-aware simplification first
  if (ast.kind === 'rel') {
    const lhsSimp = casSimplify(ast.lhs);
    const rhsSimp = casSimplify(ast.rhs);

    if (ast.op === '==') {
      if (lhsSimp === rhsSimp) return true;
      try {
        if (symbolicEqual(lhsSimp, rhsSimp)) return true;
      } catch {
        // Fall through
      }
    }

    const elem = proveElementaryInequality(lhsSimp, ast.op, rhsSimp);
    if (elem !== null) return elem;

    // Collect free variables in the simplified relation
    const freeSet = new Set<string>();
    for (const side of [lhsSimp, rhsSimp]) {
      try {
        for (const v of variables(side)) {
          if (!KNOWN_CONST_SYMBOLS.has(v)) freeSet.add(v);
        }
      } catch {
        // Ignore
      }
    }
    const freeVars = [...freeSet];

    const decided = proveForAll(freeVars, `(${lhsSimp}) ${ast.op} (${rhsSimp})`);
    if (decided !== null) return decided;

    // Numeric counterexample falsification and analytic smooth-identity proving on assumption-consistent samples
    if (freeVars.length === 1) {
      const v = freeVars[0];
      const samples = sampleValuesForVar(v);
      let sawFalse = false;
      for (const s of samples) {
        try {
          const ok = evalBoolAtPoint(
            { kind: 'rel', lhs: lhsSimp, op: ast.op, rhs: rhsSimp },
            { [v]: s }
          );
          if (!ok) sawFalse = true;
        } catch {
          // Sample outside expression domain (e.g. log(-1))
        }
      }
      if (sawFalse) return false;

      if (ast.op === '==') {
        // Verify diff(v) == 0 and d/dv(diff(v)) == 0 at well-spaced non-special points
        const diffExpr = `(${lhsSimp}) - (${rhsSimp})`;
        const b = getAssumptionBounds(v);
        const testPts = [-1.618, -0.431, 0.137, 0.713, 1.293, 2.171, 3.073].filter((pt) => {
          if (!b) return true;
          if (Number.isFinite(b.min) && (b.minInclusive ? pt < b.min : pt <= b.min)) return false;
          if (Number.isFinite(b.max) && (b.maxInclusive ? pt > b.max : pt >= b.max)) return false;
          return true;
        });
        if (testPts.length >= 3) {
          try {
            const derivExpr = casDerivative(diffExpr, v);
            let evaluated = 0;
            let allZero = true;
            for (const pt of testPts) {
              const val = Number(evaluate(diffExpr, { [v]: pt }));
              const dval = Number(evaluate(derivExpr, { [v]: pt }));
              const scale = Math.max(
                1,
                Math.abs(Number(evaluate(lhsSimp, { [v]: pt }))),
                Math.abs(Number(evaluate(rhsSimp, { [v]: pt })))
              );
              if (!Number.isFinite(val) || !Number.isFinite(dval)) continue;
              evaluated++;
              if (Math.abs(val) > 1e-11 * scale || Math.abs(dval) > 1e-10 * scale) {
                allZero = false;
                break;
              }
            }
            if (evaluated >= 3 && allZero) return true;
          } catch {
            // Fall through
          }
        }
      }
    }
  } else {
    // General boolean/relational formula: exact decision
    const freeSet = new Set<string>();
    collectFormulaVariables(ast, freeSet);
    const freeVars = [...freeSet];
    if (freeVars.length === 0) {
      return evalBoolAtPoint(ast, {});
    }
    // Check propositional tautology first
    if (LogicalExpand(raw) === 'true') return true;
    const decided = proveForAll(freeVars, raw);
    if (decided !== null) return decided;
  }

  if (options?.unknown === 'error') {
    throw new Error(`isAlways: unable to prove or disprove '${raw}'`);
  }
  return false;
}

function formatNodeBrief(node: BoolNode): string {
  switch (node.kind) {
    case 'const':
      return node.value ? 'true' : 'false';
    case 'atom':
      return node.text;
    case 'rel':
      return `${node.lhs} ${node.op} ${node.rhs}`;
    case 'not':
      return `!(${formatNodeBrief(node.child)})`;
    case 'and':
      return `(${formatNodeBrief(node.left)}) && (${formatNodeBrief(node.right)})`;
    case 'or':
      return `(${formatNodeBrief(node.left)}) || (${formatNodeBrief(node.right)})`;
    case 'xor':
      return `(${formatNodeBrief(node.left)}) xor (${formatNodeBrief(node.right)})`;
    case 'implies':
      return `(${formatNodeBrief(node.left)}) => (${formatNodeBrief(node.right)})`;
    case 'iff':
      return `(${formatNodeBrief(node.left)}) <=> (${formatNodeBrief(node.right)})`;
  }
}
