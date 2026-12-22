import { assumptions } from './helpers.js';

/** Numeric interval constraint for a variable (Mathcad `RealRange` / inequality assumptions). */
export interface AssumptionBounds {
  /** Lower bound (finite number or `-Infinity`). */
  min: number;
  /** Upper bound (finite number or `+Infinity`). */
  max: number;
  /** Whether the lower bound is inclusive (`>=`). */
  minInclusive: boolean;
  /** Whether the upper bound is inclusive (`<=`). */
  maxInclusive: boolean;
}

/** Per-variable interval bounds registered by {@link assume}. */
const assumptionBounds = new Map<string, AssumptionBounds>();

const VALID_PROPERTIES = [
  'real',
  'positive',
  'negative',
  'integer',
  'nonzero',
  'nonnegative',
  'nonpositive',
  'rational',
  'even',
  'odd',
] as const;

function intersectBounds(varName: string, next: Partial<AssumptionBounds>): void {
  const cur: AssumptionBounds = assumptionBounds.get(varName) ?? {
    min: -Infinity,
    max: Infinity,
    minInclusive: false,
    maxInclusive: false,
  };
  if (next.min !== undefined) {
    if (next.min > cur.min) {
      cur.min = next.min;
      cur.minInclusive = next.minInclusive ?? false;
    } else if (next.min === cur.min) {
      cur.minInclusive = cur.minInclusive && (next.minInclusive ?? false);
    }
  }
  if (next.max !== undefined) {
    if (next.max < cur.max) {
      cur.max = next.max;
      cur.maxInclusive = next.maxInclusive ?? false;
    } else if (next.max === cur.max) {
      cur.maxInclusive = cur.maxInclusive && (next.maxInclusive ?? false);
    }
  }
  assumptionBounds.set(varName, cur);
}

function addProperty(varName: string, property: string): void {
  if (!assumptions.has(varName)) {
    assumptions.set(varName, new Set());
  }
  assumptions.get(varName)!.add(property);
  if (property === 'positive') intersectBounds(varName, { min: 0, minInclusive: false });
  else if (property === 'nonnegative') intersectBounds(varName, { min: 0, minInclusive: true });
  else if (property === 'negative') intersectBounds(varName, { max: 0, maxInclusive: false });
  else if (property === 'nonpositive') intersectBounds(varName, { max: 0, maxInclusive: true });
}

/**
 * Declare an assumption about a variable's properties or numeric range.
 *
 * Supports:
 * - Named properties: `assume('x', 'positive')`, `assume('n', 'integer')`,
 *   `assume('x', 'real')`, `'negative'`, `'nonzero'`, `'nonnegative'`,
 *   `'nonpositive'`, `'rational'`, `'even'`, `'odd'`.
 * - Range objects (Mathcad `RealRange`): `assume('x', { min: 0, max: 1, minInclusive: true, maxInclusive: false })`.
 * - Single-argument inequalities: `assume('x > 0')`, `assume('x >= 2')`, `assume('0 < x <= 5')`.
 *
 * @param varNameOrCond - Variable name, or single-argument inequality condition string
 * @param propertyOrRange - Property name or `RealRange` bounds object (when 1st arg is a variable name)
 *
 * @example
 * assume('x', 'positive')
 * assume('n', 'integer')
 * assume('x > 0')
 */
export function assume(
  varNameOrCond: string,
  propertyOrRange?: string | Partial<AssumptionBounds>
): void {
  if (typeof varNameOrCond !== 'string' || varNameOrCond.trim() === '') {
    throw new TypeError('assume: variable name or condition must be a non-empty string');
  }

  // Single-argument inequality form: e.g. 'x > 0', 'x >= 1', '0 < x <= 5', 'x != 0'
  if (propertyOrRange === undefined) {
    const cond = varNameOrCond.trim();
    // Chained bound: a (<|<=) x (<|<=) b
    const chained = cond.match(
      /^(-?\d+(?:\.\d+)?)\s*(<=|<)\s*([A-Za-z_]\w*)\s*(<=|<)\s*(-?\d+(?:\.\d+)?)$/
    );
    if (chained) {
      const lo = Number(chained[1]);
      const loInc = chained[2] === '<=';
      const v = chained[3];
      const hiInc = chained[4] === '<=';
      const hi = Number(chained[5]);
      addProperty(v, 'real');
      intersectBounds(v, { min: lo, minInclusive: loInc, max: hi, maxInclusive: hiInc });
      if (lo > 0 || (lo === 0 && !loInc)) addProperty(v, 'positive');
      else if (lo === 0 && loInc) addProperty(v, 'nonnegative');
      if (hi < 0 || (hi === 0 && !hiInc)) addProperty(v, 'negative');
      else if (hi === 0 && hiInc) addProperty(v, 'nonpositive');
      return;
    }
    const simple = cond.match(/^([A-Za-z_]\w*)\s*(>=|<=|>|<|!=|~=)\s*(-?\d+(?:\.\d+)?)$/);
    if (simple) {
      const v = simple[1];
      const op = simple[2];
      const num = Number(simple[3]);
      addProperty(v, 'real');
      if (op === '>') {
        intersectBounds(v, { min: num, minInclusive: false });
        if (num >= 0) addProperty(v, 'positive');
      } else if (op === '>=') {
        intersectBounds(v, { min: num, minInclusive: true });
        if (num > 0) addProperty(v, 'positive');
        else if (num === 0) addProperty(v, 'nonnegative');
      } else if (op === '<') {
        intersectBounds(v, { max: num, maxInclusive: false });
        if (num <= 0) addProperty(v, 'negative');
      } else if (op === '<=') {
        intersectBounds(v, { max: num, maxInclusive: true });
        if (num < 0) addProperty(v, 'negative');
        else if (num === 0) addProperty(v, 'nonpositive');
      } else if ((op === '!=' || op === '~=') && num === 0) {
        addProperty(v, 'nonzero');
      }
      return;
    }
    throw new Error(`assume: unrecognized condition '${cond}'`);
  }

  // Range-object form (Mathcad RealRange)
  if (typeof propertyOrRange === 'object' && propertyOrRange !== null) {
    const v = varNameOrCond.trim();
    addProperty(v, 'real');
    intersectBounds(v, propertyOrRange);
    const b = assumptionBounds.get(v);
    if (b) {
      if (b.min > 0 || (b.min === 0 && !b.minInclusive)) addProperty(v, 'positive');
      else if (b.min === 0 && b.minInclusive) addProperty(v, 'nonnegative');
      if (b.max < 0 || (b.max === 0 && !b.maxInclusive)) addProperty(v, 'negative');
      else if (b.max === 0 && b.maxInclusive) addProperty(v, 'nonpositive');
    }
    return;
  }

  const property = propertyOrRange;
  if (!(VALID_PROPERTIES as readonly string[]).includes(property)) {
    throw new Error(`Unknown property '${property}'. Valid: ${VALID_PROPERTIES.join(', ')}`);
  }
  addProperty(varNameOrCond, property);
}

/**
 * Query assumptions about a variable.
 *
 * @param varName - Variable name
 * @returns Set of assumed properties, or empty set if none
 */
export function getAssumptions(varName: string): Set<string> {
  return assumptions.get(varName) ?? new Set();
}

/**
 * Query numeric interval bounds registered for a variable via {@link assume}.
 *
 * @param varName - Variable name
 * @returns Interval bounds, or `undefined` when no bounds have been declared
 */
export function getAssumptionBounds(varName: string): AssumptionBounds | undefined {
  const b = assumptionBounds.get(varName);
  return b ? { ...b } : undefined;
}

/**
 * Test whether a variable satisfies an implied assumption property (e.g.,
 * `'positive'` implies `'real'`, `'nonnegative'`, `'nonzero'`; `'integer'`
 * implies `'real'` and `'rational'`).
 *
 * @param varName - Variable name
 * @param property - Property to test
 * @returns True if `varName` is known to satisfy `property`
 */
export function hasAssumption(varName: string, property: string): boolean {
  const set = assumptions.get(varName);
  if (!set || set.size === 0) return false;
  if (set.has(property)) return true;
  if (property === 'real') {
    return (
      set.has('positive') ||
      set.has('negative') ||
      set.has('nonnegative') ||
      set.has('nonpositive') ||
      set.has('integer') ||
      set.has('rational') ||
      set.has('even') ||
      set.has('odd')
    );
  }
  if (property === 'nonnegative') return set.has('positive');
  if (property === 'nonpositive') return set.has('negative');
  if (property === 'nonzero') return set.has('positive') || set.has('negative');
  if (property === 'integer') return set.has('even') || set.has('odd');
  if (property === 'rational') return set.has('integer') || set.has('even') || set.has('odd');
  return false;
}

/**
 * Clear all assumptions about a variable (or all variables).
 *
 * @param varName - Variable name, or undefined to clear all
 */
export function clearAssumptions(varName?: string): void {
  if (varName) {
    assumptions.delete(varName);
    assumptionBounds.delete(varName);
  } else {
    assumptions.clear();
    assumptionBounds.clear();
  }
}
