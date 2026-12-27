/**
 * Symbolic real singularity finder for elementary expressions (Mathematica `FunctionSingularities`).
 *
 * Inspects the parsed expression tree to locate poles, branch points, and domain-boundary
 * singularities in a single real variable: rational denominators, negative/fractional powers,
 * radian and degree trigonometric poles (`tan`, `sec`, `cot`, `csc`, `tand`, `secd`, `cotd`,
 * `cscd`), hyperbolic poles (`coth`, `csch`), logarithms, square roots, inverse trig/hyperbolic
 * branch cuts, and `gamma` poles.
 *
 * @packageDocumentation
 */

import { solve } from './solver.js';
import {
  callName,
  constantValue,
  containsSymbol,
  operatorName,
  parseTree,
  polynomialCoefficients,
  type AstNode,
} from './syntax-tree.js';

/** Classification of a real singularity found in an expression. */
export type SingularityKind = 'pole' | 'branch' | 'logarithmic';

/** Periodic singularity lattice `offset + k * period` for integer `k`. */
export interface PeriodicSingularity {
  /** Base point of the periodic singularity family. */
  offset: number;
  /** Positive spacing between consecutive singular points. */
  period: number;
}

/** One structural singularity source discovered in an expression. */
export interface FunctionSingularity {
  /** Classification (`'pole'`, `'branch'`, or `'logarithmic'`). */
  kind: SingularityKind;
  /** Symbolic condition describing where the singularity occurs (e.g. `'cos(x) == 0'`). */
  condition: string;
  /** Concrete real singular points found (filtered to `domain` when provided). */
  points: number[];
  /** Present when the singularity repeats periodically along the real line. */
  periodic?: PeriodicSingularity;
}

/** Options controlling `functionSingularities`. */
export interface FunctionSingularitiesOptions {
  /**
   * Closed real interval `[min, max]` used to filter isolated singular points and enumerate
   * periodic singularities (defaults to `[-2 * Math.PI, 2 * Math.PI]` for periodic families).
   */
  domain?: readonly [number, number];
}

/** Result returned by `functionSingularities`. */
export interface FunctionSingularitiesResult {
  /** Name of the variable analyzed. */
  variable: string;
  /** Deduplicated symbolic conditions describing the singularities. */
  conditions: string[];
  /** Sorted, deduplicated concrete real singular points. */
  points: number[];
  /** Detailed per-source singularity records. */
  singularities: FunctionSingularity[];
}

const DEFAULT_PERIODIC_DOMAIN: readonly [number, number] = [-2 * Math.PI, 2 * Math.PI];
const DEDUP_TOL = 1e-11;

/** Validate optional domain `[min, max]` and return it, or `null` if omitted. */
function validateDomain(
  options: FunctionSingularitiesOptions | undefined
): readonly [number, number] | null {
  if (options === undefined) return null;
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('functionSingularities: options must be an object');
  }
  if (options.domain === undefined) return null;
  if (!Array.isArray(options.domain) || options.domain.length !== 2) {
    throw new TypeError('functionSingularities: domain must be a [min, max] pair of numbers');
  }
  const [lo, hi] = options.domain;
  if (typeof lo !== 'number' || typeof hi !== 'number') {
    throw new TypeError('functionSingularities: domain bounds must be numbers');
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) {
    throw new RangeError('functionSingularities: domain must be finite with min <= max');
  }
  return [lo, hi];
}

/** Deduplicate and sort numeric points within `DEDUP_TOL`. */
function uniqueSortedPoints(values: readonly number[]): number[] {
  const finite = values.filter(Number.isFinite).sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of finite) {
    const clean = Math.abs(v) < 1e-15 ? 0 : v;
    if (out.length === 0 || Math.abs(clean - out[out.length - 1]) > DEDUP_TOL) {
      out.push(clean);
    }
  }
  return out;
}

/** Filter points to `[lo, hi]` when a domain is provided. */
function filterDomain(
  points: readonly number[],
  domain: readonly [number, number] | null
): number[] {
  if (domain === null) return uniqueSortedPoints(points);
  const [lo, hi] = domain;
  return uniqueSortedPoints(points.filter((p) => p >= lo - DEDUP_TOL && p <= hi + DEDUP_TOL));
}

/** Extract linear coefficients `a * x + b` from `node`, or `null` if not linear in `varName`. */
function readLinear(node: AstNode, varName: string): { a: number; b: number } | null {
  const coeffs = polynomialCoefficients(node, varName);
  if (coeffs === null || coeffs.length !== 2) return null;
  const [b, a] = coeffs;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) return null;
  return { a, b };
}

/** Enumerate `offset + k * period` within `[lo, hi]`. */
function enumeratePeriodic(
  offset: number,
  period: number,
  domain: readonly [number, number]
): number[] {
  const [lo, hi] = domain;
  const kMin = Math.ceil((lo - offset - DEDUP_TOL) / period);
  const kMax = Math.floor((hi - offset + DEDUP_TOL) / period);
  const out: number[] = [];
  // Cap enumeration so pathological tiny periods cannot exhaust memory.
  const limit = 2048;
  for (let k = kMin; k <= kMax && out.length < limit; k++) {
    const p = offset + k * period;
    if (p >= lo - DEDUP_TOL && p <= hi + DEDUP_TOL) out.push(p);
  }
  return uniqueSortedPoints(out);
}

/** Solve `expr == 0` for real numeric roots, optionally within `domain`. */
function realRootsOf(
  expr: string,
  varName: string,
  domain: readonly [number, number] | null
): number[] {
  try {
    const solutions = solve(expr, varName, domain ? { range: [domain[0], domain[1]] } : undefined);
    const reals: number[] = [];
    for (const s of solutions) {
      if (typeof s === 'number' && Number.isFinite(s)) reals.push(s);
    }
    return filterDomain(reals, domain);
  } catch {
    return [];
  }
}

/**
 * Find real singularities (poles, branch points, and logarithmic singularities) of a symbolic
 * expression in one variable (Mathematica `FunctionSingularities`).
 *
 * Supports rational functions, negative and fractional powers, radian and degree trigonometric
 * functions (`tan`, `sec`, `cot`, `csc`, `tand`, `secd`, `cotd`, `cscd`), hyperbolic poles
 * (`coth`, `csch`), logarithms, square roots, inverse trig/hyperbolic branch points, and `gamma`.
 *
 * @param expr - Mathematical expression string (e.g. `'1 / (x^2 - 1)'`, `'tan(x)'`, `'log(x - 3)'`)
 * @param varName - Variable name to inspect (default `'x'`)
 * @param options - Optional `{ domain: [min, max] }` interval for filtering / enumerating periodic poles
 * @returns `{ variable, conditions, points, singularities }`
 * @throws TypeError when `expr`, `varName`, or `options` has an invalid type
 * @throws RangeError when `expr` is empty/unparseable or `options.domain` is invalid
 */
export function functionSingularities(
  expr: string,
  varName = 'x',
  options?: FunctionSingularitiesOptions
): FunctionSingularitiesResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionSingularities: expr must be a string (got ${typeof expr})`);
  }
  if (typeof varName !== 'string' || varName.trim().length === 0) {
    throw new TypeError('functionSingularities: variable name must be a non-empty string');
  }
  const trimmed = expr.trim();
  if (trimmed.length === 0) {
    throw new RangeError('functionSingularities: expression must not be empty');
  }
  const domain = validateDomain(options);
  const tree = parseTree(trimmed);
  if (tree === null) {
    throw new RangeError(`functionSingularities: could not parse expression "${expr}"`);
  }

  const periodicDomain = domain ?? DEFAULT_PERIODIC_DOMAIN;
  const singularities: FunctionSingularity[] = [];

  const addPeriodicPole = (
    condition: string,
    argNode: AstNode,
    baseOffset: number,
    basePeriod: number,
    defaultDeg = false
  ): void => {
    const lin = readLinear(argNode, varName);
    if (lin !== null) {
      const period = basePeriod / Math.abs(lin.a);
      const rawOffset = (baseOffset - lin.b) / lin.a;
      const offset = ((rawOffset % period) + period) % period;
      const effectiveDomain = domain ?? (defaultDeg ? [-360, 360] : periodicDomain);
      const pts = enumeratePeriodic(offset, period, effectiveDomain);
      singularities.push({
        kind: 'pole',
        condition,
        points: pts,
        periodic: { offset, period },
      });
      return;
    }
    singularities.push({ kind: 'pole', condition, points: [] });
  };

  const unwrapParens = (node: AstNode): AstNode => {
    let cur = node;
    while (cur.type === 'ParenthesisNode' && cur.content !== undefined) {
      cur = cur.content;
    }
    return cur;
  };

  const visit = (rawNode: AstNode): void => {
    const node = unwrapParens(rawNode);

    const op = operatorName(node);
    const args = node.args ?? [];

    if (op === 'divide' && args.length === 2) {
      const denom = unwrapParens(args[1]);
      if (containsSymbol(denom, varName)) {
        const denomStr = denom.toString();
        const denomFn = callName(denom);
        if (denomFn === 'sin' && denom.args?.length === 1) {
          addPeriodicPole(
            `sin(${unwrapParens(denom.args[0]).toString()}) == 0`,
            denom.args[0],
            0,
            Math.PI
          );
        } else if (denomFn === 'cos' && denom.args?.length === 1) {
          addPeriodicPole(
            `cos(${unwrapParens(denom.args[0]).toString()}) == 0`,
            denom.args[0],
            Math.PI / 2,
            Math.PI
          );
        } else if (denomFn === 'sind' && denom.args?.length === 1) {
          addPeriodicPole(
            `sind(${unwrapParens(denom.args[0]).toString()}) == 0`,
            denom.args[0],
            0,
            180,
            true
          );
        } else if (denomFn === 'cosd' && denom.args?.length === 1) {
          addPeriodicPole(
            `cosd(${unwrapParens(denom.args[0]).toString()}) == 0`,
            denom.args[0],
            90,
            180,
            true
          );
        } else {
          singularities.push({
            kind: 'pole',
            condition: `${denomStr} == 0`,
            points: realRootsOf(denomStr, varName, domain),
          });
        }
      }
      visit(args[0]);
      visit(args[1]);
      return;
    }

    if (op === 'pow' && args.length === 2) {
      const base = unwrapParens(args[0]);
      const exp = unwrapParens(args[1]);
      if (containsSymbol(base, varName)) {
        const expVal = constantValue(exp);
        if (expVal !== null) {
          const baseStr = base.toString();
          if (expVal < 0) {
            singularities.push({
              kind: 'pole',
              condition: `${baseStr} == 0`,
              points: realRootsOf(baseStr, varName, domain),
            });
          }
          if (!Number.isInteger(expVal)) {
            singularities.push({
              kind: 'branch',
              condition: expVal < 0 ? `${baseStr} <= 0` : `${baseStr} < 0`,
              points: realRootsOf(baseStr, varName, domain),
            });
          }
        }
      }
      visit(base);
      visit(exp);
      return;
    }

    const fn = callName(node);
    if (fn !== null && args.length >= 1) {
      const arg = args[0];
      if (containsSymbol(arg, varName)) {
        const argStr = arg.toString();
        switch (fn) {
          case 'tan':
          case 'sec':
            addPeriodicPole(`cos(${argStr}) == 0`, arg, Math.PI / 2, Math.PI);
            break;
          case 'cot':
          case 'csc':
            addPeriodicPole(`sin(${argStr}) == 0`, arg, 0, Math.PI);
            break;
          case 'tand':
          case 'secd':
            addPeriodicPole(`cosd(${argStr}) == 0`, arg, 90, 180, true);
            break;
          case 'cotd':
          case 'cscd':
            addPeriodicPole(`sind(${argStr}) == 0`, arg, 0, 180, true);
            break;
          case 'coth':
          case 'csch':
            singularities.push({
              kind: 'pole',
              condition: `${argStr} == 0`,
              points: realRootsOf(argStr, varName, domain),
            });
            break;
          case 'log':
          case 'ln':
          case 'log10':
          case 'log2':
            singularities.push({
              kind: 'logarithmic',
              condition: `${argStr} <= 0`,
              points: realRootsOf(argStr, varName, domain),
            });
            break;
          case 'log1p':
            singularities.push({
              kind: 'logarithmic',
              condition: `${argStr} <= -1`,
              points: realRootsOf(`(${argStr}) + 1`, varName, domain),
            });
            break;
          case 'sqrt':
            singularities.push({
              kind: 'branch',
              condition: `${argStr} < 0`,
              points: realRootsOf(argStr, varName, domain),
            });
            break;
          case 'asin':
          case 'acos':
          case 'asind':
          case 'acosd': {
            const pts = uniqueSortedPoints([
              ...realRootsOf(`(${argStr}) - 1`, varName, domain),
              ...realRootsOf(`(${argStr}) + 1`, varName, domain),
            ]);
            singularities.push({
              kind: 'branch',
              condition: `abs(${argStr}) > 1`,
              points: pts,
            });
            break;
          }
          case 'atanh': {
            const pts = uniqueSortedPoints([
              ...realRootsOf(`(${argStr}) - 1`, varName, domain),
              ...realRootsOf(`(${argStr}) + 1`, varName, domain),
            ]);
            singularities.push({
              kind: 'logarithmic',
              condition: `abs(${argStr}) >= 1`,
              points: pts,
            });
            break;
          }
          case 'acosh':
            singularities.push({
              kind: 'branch',
              condition: `${argStr} < 1`,
              points: realRootsOf(`(${argStr}) - 1`, varName, domain),
            });
            break;
          case 'acsc':
          case 'asec':
          case 'acscd':
          case 'asecd':
          case 'acoth':
          case 'asech': {
            const pts = uniqueSortedPoints([
              ...realRootsOf(argStr, varName, domain),
              ...realRootsOf(`(${argStr}) - 1`, varName, domain),
              ...realRootsOf(`(${argStr}) + 1`, varName, domain),
            ]);
            singularities.push({
              kind: 'branch',
              condition: fn === 'asech' ? `${argStr} <= 0 || ${argStr} > 1` : `abs(${argStr}) <= 1`,
              points: pts,
            });
            break;
          }
          case 'inverseGudermannian': {
            const pts = uniqueSortedPoints([
              ...realRootsOf(`(${argStr}) - ${Math.PI / 2}`, varName, domain),
              ...realRootsOf(`(${argStr}) + ${Math.PI / 2}`, varName, domain),
            ]);
            singularities.push({
              kind: 'logarithmic',
              condition: `abs(${argStr}) >= pi/2`,
              points: pts,
            });
            break;
          }
          case 'inverseHaversine': {
            const pts = uniqueSortedPoints([
              ...realRootsOf(argStr, varName, domain),
              ...realRootsOf(`(${argStr}) - 1`, varName, domain),
            ]);
            singularities.push({
              kind: 'branch',
              condition: `${argStr} < 0 || ${argStr} > 1`,
              points: pts,
            });
            break;
          }
          case 'gamma': {
            const lin = readLinear(arg, varName);
            const pts: number[] = [];
            if (lin !== null) {
              const [lo, hi] = domain ?? [-10, 10];
              const u0 = lin.a * lo + lin.b;
              const u1 = lin.a * hi + lin.b;
              const uMin = Math.min(u0, u1);
              const uMax = Math.min(0, Math.max(u0, u1));
              for (let k = Math.ceil(uMin); k <= Math.floor(uMax) && pts.length < 2048; k++) {
                if (k <= 0) pts.push((k - lin.b) / lin.a);
              }
            }
            singularities.push({
              kind: 'pole',
              condition: `${argStr} in {0, -1, -2, ...}`,
              points: filterDomain(pts, domain),
            });
            break;
          }
          default:
            break;
        }
      }
      for (const child of args) visit(child);
      return;
    }

    for (const child of args) visit(child);
  };

  visit(tree);

  const conditions = Array.from(new Set(singularities.map((s) => s.condition)));
  const allPoints = uniqueSortedPoints(singularities.flatMap((s) => s.points));

  return {
    variable: varName,
    conditions,
    points: allPoints,
    singularities,
  };
}
