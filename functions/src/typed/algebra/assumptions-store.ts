/**
 * Shared symbolic assumptions store, set-domain descriptors, and property
 * inference engine for MathTS CAS simplification and refinement (#1618).
 *
 * Lives under `functions/src/typed/algebra/` so both `typed/algebra/`
 * (`powerExpand`, `fullSimplify`) and `cas/` (`assume`, `assumeAlso`,
 * `refine`, `casSimplify`, `$Assumptions`) consult the exact same store
 * without violating the `layerImportsCas` boundary.
 *
 * @packageDocumentation
 */

import { Fraction, isFraction, isBigNumber } from '@danielsimonjr/mathts-core';
import { type Expr, extractInteger, parseRelation, renderExpr } from './expr-ast.js';

/** Descriptor for a mathematical domain used in symbolic assumptions. */
export interface AssumptionDomain {
  /** Canonical Mathematica-style domain name (e.g. `'PositiveReals'`). */
  readonly name: string;
  /** Properties implied by membership in this domain. */
  readonly implies: readonly string[];
  /**
   * Test whether a JavaScript/MathTS runtime value belongs to this domain.
   *
   * @param value - Value to test
   * @returns `true` if `value` is a finite member of this domain
   */
  contains(value: unknown): boolean;
}

/** Options for {@link setAssumption} / `assume`. */
export interface AssumeOptions {
  /** When `true`, replaces prior assumptions on the target instead of accumulating. */
  replace?: boolean;
}

/** Local assumption specification accepted by `refine`, `casSimplify`, `fullSimplify`, and `powerExpand`. */
export type AssumptionInput =
  | string
  | readonly string[]
  | Record<string, string | AssumptionDomain | readonly (string | AssumptionDomain)[]>;

/** Helper extracting a finite numeric value from `number`, `bigint`, `Fraction`, or `BigNumber`. */
function toFiniteReal(value: unknown): { num: number; isInt: boolean; isRat: boolean } | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return { num: value, isInt: Number.isInteger(value), isRat: true };
  }
  if (typeof value === 'bigint') {
    return { num: Number(value), isInt: true, isRat: true };
  }
  if (isFraction(value)) {
    const f = value as Fraction;
    const n = f.valueOf();
    if (!Number.isFinite(n)) return null;
    return { num: n, isInt: f.denominator === 1n, isRat: true };
  }
  if (isBigNumber(value)) {
    const n = Number(value.toString());
    if (!Number.isFinite(n)) return null;
    return { num: n, isInt: Number.isInteger(n), isRat: true };
  }
  return null;
}

function makeDomain(
  name: string,
  implies: readonly string[],
  contains: (value: unknown) => boolean
): AssumptionDomain {
  return Object.freeze({ name, implies: Object.freeze([...implies]), contains });
}

// =============================================================================
// Mathematical Domain Constants (Rows 25, 42-50, 54-56)
// =============================================================================

/** Domain of Boolean truth values (`true`, `false`). */
export const Booleans: AssumptionDomain = makeDomain(
  'Booleans',
  ['boolean', 'Booleans'],
  (v) => typeof v === 'boolean'
);

/** Domain of strictly positive integers `{1, 2, 3, ...}`. */
export const PositiveIntegers: AssumptionDomain = makeDomain(
  'PositiveIntegers',
  ['PositiveIntegers', 'integer', 'rational', 'real', 'positive', 'nonnegative', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isInt && r.num > 0;
  }
);

/** Domain of strictly positive rational numbers `Q_{>0}`. */
export const PositiveRationals: AssumptionDomain = makeDomain(
  'PositiveRationals',
  ['PositiveRationals', 'rational', 'real', 'positive', 'nonnegative', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isRat && r.num > 0;
  }
);

/** Domain of strictly positive real numbers `R_{>0}`. */
export const PositiveReals: AssumptionDomain = makeDomain(
  'PositiveReals',
  ['PositiveReals', 'real', 'positive', 'nonnegative', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.num > 0;
  }
);

/** Domain of strictly negative integers `{-1, -2, -3, ...}`. */
export const NegativeIntegers: AssumptionDomain = makeDomain(
  'NegativeIntegers',
  ['NegativeIntegers', 'integer', 'rational', 'real', 'negative', 'nonpositive', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isInt && r.num < 0;
  }
);

/** Domain of strictly negative rational numbers `Q_{<0}`. */
export const NegativeRationals: AssumptionDomain = makeDomain(
  'NegativeRationals',
  ['NegativeRationals', 'rational', 'real', 'negative', 'nonpositive', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isRat && r.num < 0;
  }
);

/** Domain of strictly negative real numbers `R_{<0}`. */
export const NegativeReals: AssumptionDomain = makeDomain(
  'NegativeReals',
  ['NegativeReals', 'real', 'negative', 'nonpositive', 'nonzero'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.num < 0;
  }
);

/** Domain of non-negative integers `{0, 1, 2, ...}`. */
export const NonNegativeIntegers: AssumptionDomain = makeDomain(
  'NonNegativeIntegers',
  ['NonNegativeIntegers', 'integer', 'rational', 'real', 'nonnegative'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isInt && r.num >= 0;
  }
);

/** Domain of non-negative rational numbers `Q_{>=0}`. */
export const NonNegativeRationals: AssumptionDomain = makeDomain(
  'NonNegativeRationals',
  ['NonNegativeRationals', 'rational', 'real', 'nonnegative'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isRat && r.num >= 0;
  }
);

/** Domain of non-negative real numbers `R_{>=0}`. */
export const NonNegativeReals: AssumptionDomain = makeDomain(
  'NonNegativeReals',
  ['NonNegativeReals', 'real', 'nonnegative'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.num >= 0;
  }
);

/** Domain of non-positive integers `{0, -1, -2, ...}`. */
export const NonPositiveIntegers: AssumptionDomain = makeDomain(
  'NonPositiveIntegers',
  ['NonPositiveIntegers', 'integer', 'rational', 'real', 'nonpositive'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isInt && r.num <= 0;
  }
);

/** Domain of non-positive rational numbers `Q_{<=0}`. */
export const NonPositiveRationals: AssumptionDomain = makeDomain(
  'NonPositiveRationals',
  ['NonPositiveRationals', 'rational', 'real', 'nonpositive'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.isRat && r.num <= 0;
  }
);

/** Domain of non-positive real numbers `R_{<=0}`. */
export const NonPositiveReals: AssumptionDomain = makeDomain(
  'NonPositiveReals',
  ['NonPositiveReals', 'real', 'nonpositive'],
  (v) => {
    const r = toFiniteReal(v);
    return r !== null && r.num <= 0;
  }
);

/** Registry of all accepted assumption property names and their implied properties. */
const PROPERTY_IMPLICATIONS: Readonly<Record<string, readonly string[]>> = {
  real: ['real'],
  positive: ['positive', 'nonnegative', 'nonzero', 'real'],
  negative: ['negative', 'nonpositive', 'nonzero', 'real'],
  nonnegative: ['nonnegative', 'real'],
  nonpositive: ['nonpositive', 'real'],
  nonzero: ['nonzero'],
  integer: ['integer', 'rational', 'real'],
  rational: ['rational', 'real'],
  even: ['even', 'integer', 'rational', 'real'],
  odd: ['odd', 'integer', 'rational', 'real', 'nonzero'],
  boolean: ['boolean', 'Booleans'],
  complex: ['complex'],
  Booleans: Booleans.implies,
  Integers: ['Integers', 'integer', 'rational', 'real'],
  Rationals: ['Rationals', 'rational', 'real'],
  Reals: ['Reals', 'real'],
  Complexes: ['Complexes', 'complex'],
  PositiveIntegers: PositiveIntegers.implies,
  PositiveRationals: PositiveRationals.implies,
  PositiveReals: PositiveReals.implies,
  NegativeIntegers: NegativeIntegers.implies,
  NegativeRationals: NegativeRationals.implies,
  NegativeReals: NegativeReals.implies,
  NonNegativeIntegers: NonNegativeIntegers.implies,
  NonNegativeRationals: NonNegativeRationals.implies,
  NonNegativeReals: NonNegativeReals.implies,
  NonPositiveIntegers: NonPositiveIntegers.implies,
  NonPositiveRationals: NonPositiveRationals.implies,
  NonPositiveReals: NonPositiveReals.implies,
};

/** Type guard for {@link AssumptionDomain}. */
export function isAssumptionDomain(value: unknown): value is AssumptionDomain {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'implies' in value &&
    'contains' in value &&
    typeof (value as { name: unknown }).name === 'string' &&
    typeof (value as { contains: unknown }).contains === 'function'
  );
}

/** Validate and normalize a property name or domain descriptor. */
export function normalizeAssumptionProperty(property: string | AssumptionDomain): string {
  const name = isAssumptionDomain(property) ? property.name : property;
  if (typeof name !== 'string' || !Object.hasOwn(PROPERTY_IMPLICATIONS, name)) {
    throw new Error(
      `Unknown property '${String(name)}'. Valid: ${Object.keys(PROPERTY_IMPLICATIONS).join(', ')}`
    );
  }
  return name;
}

/** Canonicalize an assumption target (`' f( x ) '` -> `'f(x)'`). */
export function normalizeAssumptionTarget(target: string): string {
  return target.trim().replace(/\s+/g, '');
}

// =============================================================================
// Module-Level Global Assumptions Store
// =============================================================================

/** Shared backing map of stored symbolic assumptions (`target -> Set<property>`). */
export const assumptions: Map<string, Set<string>> = new Map();

/**
 * `target in Domain` / `target ∈ Domain`. The keyword needs whitespace on both sides,
 * and the domain is an identifier at the end of the text.
 */
function splitMembership(text: string): { target: string; domain: string } | null {
  const n = text.length;
  let end = n;
  while (end > 0 && /[A-Za-z0-9_]/.test(text[end - 1]!)) end--;
  if (end === n || !/[A-Za-z_]/.test(text[end]!)) return null;
  const domain = text.slice(end);
  let i = end;
  while (i > 0 && /\s/.test(text[i - 1]!)) i--;
  if (i === end) return null;
  const keyword =
    text[i - 1] === '∈' ? '∈' : text.slice(Math.max(0, i - 2), i) === 'in' ? 'in' : '';
  if (keyword === '') return null;
  i -= keyword.length;
  const beforeKeyword = i;
  while (i > 0 && /\s/.test(text[i - 1]!)) i--;
  if (i === beforeKeyword || i === 0) return null;
  return { target: text.slice(0, i), domain };
}

/**
 * Parse a single relational or membership assumption string into `(target, property)` pairs.
 *
 * Supports: `'x > 0'`, `'x >= 0'`, `'x < 0'`, `'x <= 0'`, `'x != 0'`,
 * `'0 < x'`, `'f(x) > 0'`, `'Element(x, PositiveReals)'`, `'x in PositiveReals'`.
 */
export function parseAssumptionStatement(statement: string): Array<[string, string]> {
  const trimmed = statement.trim();
  if (trimmed.length === 0) return [];

  // Split compound `&&` statements
  if (trimmed.includes('&&')) {
    return trimmed.split('&&').flatMap((part) => parseAssumptionStatement(part));
  }

  // Element(target, Domain)
  const elemMatch = /^Element\(\s*([^,]+)\s*,\s*([A-Za-z_]\w*)\s*\)$/.exec(trimmed);
  if (elemMatch) {
    return [[normalizeAssumptionTarget(elemMatch[1]), normalizeAssumptionProperty(elemMatch[2])]];
  }

  // `target in Domain` or `target ∈ Domain`
  const inMatch = splitMembership(trimmed);
  if (inMatch) {
    return [
      [normalizeAssumptionTarget(inMatch.target), normalizeAssumptionProperty(inMatch.domain)],
    ];
  }

  // Relational form: `target > 0`, `0 < target`, etc.
  const rel = parseRelation(trimmed);
  if (rel !== null) {
    const lhs = normalizeAssumptionTarget(rel.lhs);
    const rhs = normalizeAssumptionTarget(rel.rhs);
    if (rhs === '0') {
      switch (rel.op) {
        case '>':
          return [[lhs, 'positive']];
        case '>=':
          return [[lhs, 'nonnegative']];
        case '<':
          return [[lhs, 'negative']];
        case '<=':
          return [[lhs, 'nonpositive']];
        case '!=':
          return [[lhs, 'nonzero']];
        default:
          break;
      }
    }
    if (lhs === '0') {
      switch (rel.op) {
        case '<':
          return [[rhs, 'positive']];
        case '<=':
          return [[rhs, 'nonnegative']];
        case '>':
          return [[rhs, 'negative']];
        case '>=':
          return [[rhs, 'nonpositive']];
        case '!=':
          return [[rhs, 'nonzero']];
        default:
          break;
      }
    }
  }

  throw new Error(`Cannot parse assumption statement '${statement}'`);
}

/** Add an assumption into `store` (optionally replacing prior assumptions on `target`). */
function recordAssumption(
  store: Map<string, Set<string>>,
  target: string,
  property: string | AssumptionDomain,
  replace = false
): void {
  const key = normalizeAssumptionTarget(target);
  const prop = normalizeAssumptionProperty(property);
  if (replace || !store.has(key)) {
    store.set(key, new Set());
  }
  store.get(key)!.add(prop);
}

/** Populate a temporary overlay map from an {@link AssumptionInput}. */
export function buildAssumptionOverlay(local?: AssumptionInput): Map<string, Set<string>> | null {
  if (local === undefined) return null;
  const overlay = new Map<string, Set<string>>();
  if (typeof local === 'string') {
    for (const [t, p] of parseAssumptionStatement(local)) {
      recordAssumption(overlay, t, p);
    }
    return overlay;
  }
  if (Array.isArray(local)) {
    for (const stmt of local) {
      for (const [t, p] of parseAssumptionStatement(stmt)) {
        recordAssumption(overlay, t, p);
      }
    }
    return overlay;
  }
  for (const [target, val] of Object.entries(local)) {
    const props = Array.isArray(val) ? val : [val];
    for (const p of props) {
      recordAssumption(overlay, target, p);
    }
  }
  return overlay;
}

/** Expand a set of declared properties with their logical implications. */
function expandImplications(raw: Iterable<string>, out: Set<string>): void {
  for (const prop of raw) {
    out.add(prop);
    const implied = PROPERTY_IMPLICATIONS[prop];
    if (implied !== undefined) {
      for (const p of implied) out.add(p);
    }
  }
}

/**
 * Return the effective set of assumed properties for a variable or function
 * application (including logical implications such as `positive -> real, nonnegative, nonzero`).
 *
 * When `target` is a function call (e.g. `'f(x)'`), checks assumptions on BOTH
 * the exact call `'f(x)'` AND the function head `'f'`.
 *
 * @param target - Variable name, function name, or function application string
 * @param local - Optional local assumptions layered over the global store
 * @returns Effective set of assumed properties
 */
export function assumptionsOf(target: string, local?: AssumptionInput): Set<string> {
  const key = normalizeAssumptionTarget(target);
  const result = new Set<string>();
  const overlay = buildAssumptionOverlay(local);

  const collect = (k: string): void => {
    const globalSet = assumptions.get(k);
    if (globalSet !== undefined) expandImplications(globalSet, result);
    const localSet = overlay?.get(k);
    if (localSet !== undefined) {
      const localExpanded = new Set<string>();
      expandImplications(localSet, localExpanded);
      if (
        localExpanded.has('positive') ||
        localExpanded.has('negative') ||
        localExpanded.has('nonnegative') ||
        localExpanded.has('nonpositive')
      ) {
        result.delete('positive');
        result.delete('negative');
        result.delete('nonnegative');
        result.delete('nonpositive');
        result.delete('nonzero');
      }
      for (const p of localExpanded) result.add(p);
    }
  };

  collect(key);

  // If `key` is a function application like `f(x)`, also inherit assumptions placed on `f`.
  const callHead = /^([A-Za-z_]\w*)\(/.exec(key);
  if (callHead !== null) {
    collect(callHead[1]);
  }

  return result;
}

/**
 * Record an assumption on a variable, function, or relational statement in the global store.
 *
 * By default accumulates onto existing assumptions on the target (matching MathTS
 * conventions). Pass `{ replace: true }` to overwrite prior assumptions on the target.
 */
export function setGlobalAssumption(
  targetOrStatement: string,
  property?: string | AssumptionDomain,
  options?: AssumeOptions
): void {
  if (typeof targetOrStatement !== 'string') {
    throw new TypeError('assume requires a string variable, function, or relational statement');
  }
  if (property === undefined) {
    const pairs = parseAssumptionStatement(targetOrStatement);
    for (const [t, p] of pairs) {
      recordAssumption(assumptions, t, p, options?.replace === true);
    }
    return;
  }
  recordAssumption(assumptions, targetOrStatement, property, options?.replace === true);
}

/**
 * Execute `fn` with temporary local assumptions active in the global store,
 * restoring the previous assumption state afterward (even if `fn` throws).
 *
 * @param local - Temporary assumptions to activate
 * @param fn - Callback to execute under those assumptions
 * @returns Return value of `fn`
 */
export function withAssumptions<T>(local: AssumptionInput, fn: () => T): T {
  const snapshot = new Map<string, Set<string>>();
  for (const [k, v] of assumptions.entries()) {
    snapshot.set(k, new Set(v));
  }
  const overlay = buildAssumptionOverlay(local);
  if (overlay !== null) {
    for (const [k, props] of overlay.entries()) {
      if (!assumptions.has(k)) assumptions.set(k, new Set());
      const target = assumptions.get(k)!;
      for (const p of props) target.add(p);
    }
  }
  try {
    return fn();
  } finally {
    assumptions.clear();
    for (const [k, v] of snapshot.entries()) {
      assumptions.set(k, v);
    }
  }
}

/**
 * Global assumptions store controller (Mathematica `$Assumptions` equivalent).
 *
 * Provides direct read/write access to the global symbolic assumptions map
 * consulted by `casSimplify`, `fullSimplify`, `powerExpand`, and `refine`.
 */
export const $Assumptions = {
  /** Return a plain object snapshot of all active global assumptions. */
  get(): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const [k, v] of assumptions.entries()) {
      out[k] = [...v];
    }
    return out;
  },
  /** Replace all global assumptions with `input`. */
  set(input: AssumptionInput): void {
    assumptions.clear();
    const overlay = buildAssumptionOverlay(input);
    if (overlay !== null) {
      for (const [k, v] of overlay.entries()) {
        assumptions.set(k, new Set(v));
      }
    }
  },
  /** Append assumptions without clearing existing entries. */
  add(targetOrStatement: string, property?: string | AssumptionDomain): void {
    setGlobalAssumption(targetOrStatement, property, { replace: false });
  },
  /** Clear assumptions for a specific target, or all targets if omitted. */
  clear(target?: string): void {
    if (target !== undefined) {
      assumptions.delete(normalizeAssumptionTarget(target));
    } else {
      assumptions.clear();
    }
  },
  /** Check whether `target` satisfies `property` (including implied properties and domain constants). */
  has(target: string, property: string | AssumptionDomain): boolean {
    const props = assumptionsOf(target);
    if (isAssumptionDomain(property)) {
      return property.implies.every((p) => p === property.name || props.has(p));
    }
    return props.has(property);
  },
  /** Return the number of targets with active global assumptions. */
  get size(): number {
    return assumptions.size;
  },
};

// =============================================================================
// Symbolic Sign, Reality, and Integrality Inference
// =============================================================================

/** Inferred sign classification of a symbolic expression. */
export type InferredSign =
  'positive' | 'negative' | 'nonnegative' | 'nonpositive' | 'zero' | 'nonzero' | null;

/** Infer whether an expression is guaranteed real-valued under active assumptions. */
export function inferIsReal(expr: Expr, local?: AssumptionInput): boolean {
  switch (expr.kind) {
    case 'num':
      return Number.isFinite(expr.value);
    case 'sym': {
      if (expr.name === 'pi' || expr.name === 'e') return true;
      if (expr.name === 'i') return false;
      return assumptionsOf(expr.name, local).has('real');
    }
    case 'neg':
      return inferIsReal(expr.arg, local);
    case 'add':
      return expr.terms.every((t) => inferIsReal(t, local));
    case 'mul':
      return expr.factors.every((f) => inferIsReal(f, local));
    case 'div':
      return inferIsReal(expr.num, local) && inferIsReal(expr.den, local);
    case 'pow': {
      const baseReal = inferIsReal(expr.base, local);
      const expInt = extractInteger(expr.exp);
      if (baseReal && expInt !== null) return true;
      const baseSign = inferSign(expr.base, local);
      if ((baseSign === 'positive' || baseSign === 'nonnegative') && inferIsReal(expr.exp, local)) {
        return true;
      }
      return false;
    }
    case 'call': {
      const key = renderExpr(expr);
      if (assumptionsOf(key, local).has('real')) return true;
      if (expr.args.length === 1) {
        const arg = expr.args[0];
        switch (expr.fn) {
          case 'abs':
            return true;
          case 're':
          case 'im':
            return true;
          case 'sin':
          case 'cos':
          case 'tan':
          case 'exp':
          case 'sinh':
          case 'cosh':
          case 'tanh':
          case 'atan':
          case 'asinh':
          case 'floor':
          case 'ceil':
          case 'round':
          case 'fix':
          case 'frac':
          case 'sign':
          case 'cbrt':
            return inferIsReal(arg, local);
          case 'sqrt': {
            const s = inferSign(arg, local);
            return s === 'positive' || s === 'nonnegative' || s === 'zero';
          }
          case 'log':
          case 'ln':
          case 'log2':
          case 'log10':
            return inferSign(arg, local) === 'positive';
          default:
            return false;
        }
      }
      return false;
    }
  }
}

/** Infer whether an expression is guaranteed integer-valued under active assumptions. */
export function inferIsInteger(expr: Expr, local?: AssumptionInput): boolean {
  switch (expr.kind) {
    case 'num':
      return expr.exact !== undefined ? expr.exact.den === 1n : Number.isInteger(expr.value);
    case 'sym':
      return assumptionsOf(expr.name, local).has('integer');
    case 'neg':
      return inferIsInteger(expr.arg, local);
    case 'add':
      return expr.terms.every((t) => inferIsInteger(t, local));
    case 'mul':
      return expr.factors.every((f) => inferIsInteger(f, local));
    case 'div':
      return false;
    case 'pow': {
      const e = extractInteger(expr.exp);
      return e !== null && e >= 0 && inferIsInteger(expr.base, local);
    }
    case 'call': {
      const key = renderExpr(expr);
      if (assumptionsOf(key, local).has('integer')) return true;
      if (
        expr.args.length === 1 &&
        (expr.fn === 'floor' || expr.fn === 'ceil' || expr.fn === 'round' || expr.fn === 'fix') &&
        inferIsReal(expr.args[0], local)
      ) {
        return true;
      }
      return false;
    }
  }
}

function flipSign(s: InferredSign): InferredSign {
  switch (s) {
    case 'positive':
      return 'negative';
    case 'negative':
      return 'positive';
    case 'nonnegative':
      return 'nonpositive';
    case 'nonpositive':
      return 'nonnegative';
    case 'zero':
      return 'zero';
    case 'nonzero':
      return 'nonzero';
    case null:
      return null;
  }
}

function mulSign(a: InferredSign, b: InferredSign): InferredSign {
  if (a === 'zero' || b === 'zero') return 'zero';
  if (a === null || b === null) return null;
  if (a === 'positive') return b;
  if (b === 'positive') return a;
  if (a === 'negative') return flipSign(b);
  if (b === 'negative') return flipSign(a);
  if (a === 'nonnegative' && b === 'nonnegative') return 'nonnegative';
  if (a === 'nonpositive' && b === 'nonpositive') return 'nonnegative';
  if (
    (a === 'nonnegative' && b === 'nonpositive') ||
    (a === 'nonpositive' && b === 'nonnegative')
  ) {
    return 'nonpositive';
  }
  if (a === 'nonzero' && b === 'nonzero') return 'nonzero';
  return null;
}

function addSign(a: InferredSign, b: InferredSign): InferredSign {
  if (a === 'zero') return b;
  if (b === 'zero') return a;
  if (a === null || b === null) return null;
  if (a === 'positive' && (b === 'positive' || b === 'nonnegative')) return 'positive';
  if (b === 'positive' && (a === 'positive' || a === 'nonnegative')) return 'positive';
  if (a === 'nonnegative' && b === 'nonnegative') return 'nonnegative';
  if (a === 'negative' && (b === 'negative' || b === 'nonpositive')) return 'negative';
  if (b === 'negative' && (a === 'negative' || a === 'nonpositive')) return 'negative';
  if (a === 'nonpositive' && b === 'nonpositive') return 'nonpositive';
  return null;
}

/** Infer the sign of an AST expression under active global and optional local assumptions. */
export function inferSign(expr: Expr, local?: AssumptionInput): InferredSign {
  switch (expr.kind) {
    case 'num': {
      if (expr.exact !== undefined) {
        if (expr.exact.num > 0n) return 'positive';
        if (expr.exact.num < 0n) return 'negative';
        return 'zero';
      }
      if (expr.value > 0) return 'positive';
      if (expr.value < 0) return 'negative';
      if (expr.value === 0) return 'zero';
      return null;
    }
    case 'sym': {
      if (expr.name === 'pi' || expr.name === 'e') return 'positive';
      const props = assumptionsOf(expr.name, local);
      if (props.has('positive')) return 'positive';
      if (props.has('negative')) return 'negative';
      if (props.has('nonnegative')) return 'nonnegative';
      if (props.has('nonpositive')) return 'nonpositive';
      if (props.has('nonzero')) return 'nonzero';
      return null;
    }
    case 'neg':
      return flipSign(inferSign(expr.arg, local));
    case 'add': {
      let acc: InferredSign = 'zero';
      for (const t of expr.terms) {
        acc = addSign(acc, inferSign(t, local));
        if (acc === null) return null;
      }
      return acc;
    }
    case 'mul': {
      let acc: InferredSign = 'positive';
      for (const f of expr.factors) {
        acc = mulSign(acc, inferSign(f, local));
        if (acc === null) return null;
      }
      return acc;
    }
    case 'div':
      return mulSign(inferSign(expr.num, local), inferSign(expr.den, local));
    case 'pow': {
      const baseSign = inferSign(expr.base, local);
      const expInt = extractInteger(expr.exp);
      if (baseSign === 'positive' && inferIsReal(expr.exp, local)) {
        return 'positive';
      }
      if (expInt !== null) {
        if (expInt === 0) return 'positive';
        if (expInt % 2 === 0 && inferIsReal(expr.base, local)) {
          return baseSign === 'positive' || baseSign === 'negative' || baseSign === 'nonzero'
            ? 'positive'
            : 'nonnegative';
        }
        if (expInt % 2 !== 0) {
          return baseSign;
        }
      }
      return null;
    }
    case 'call': {
      const key = renderExpr(expr);
      const props = assumptionsOf(key, local);
      if (props.has('positive')) return 'positive';
      if (props.has('negative')) return 'negative';
      if (props.has('nonnegative')) return 'nonnegative';
      if (props.has('nonpositive')) return 'nonpositive';
      if (props.has('nonzero')) return 'nonzero';

      if (expr.args.length === 1) {
        const arg = expr.args[0];
        switch (expr.fn) {
          case 'exp':
          case 'cosh':
            return inferIsReal(arg, local) ? 'positive' : null;
          case 'abs': {
            const s = inferSign(arg, local);
            if (s === 'positive' || s === 'negative' || s === 'nonzero') return 'positive';
            if (s === 'zero') return 'zero';
            return 'nonnegative';
          }
          case 'sqrt': {
            const s = inferSign(arg, local);
            if (s === 'positive') return 'positive';
            if (s === 'nonnegative') return 'nonnegative';
            if (s === 'zero') return 'zero';
            return null;
          }
          default:
            return null;
        }
      }
      return null;
    }
  }
}
