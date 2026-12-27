/**
 * Real solution sets of equations and inequalities in one variable.
 *
 * @packageDocumentation
 */

import { type Sx, sxHas, sxSub } from '../exact-expression/sx.js';
import {
  parseSx,
  printSx,
  requireVariable,
  sxConstantSign,
  sxValueAt,
} from '../exact-expression/sx-text.js';
import {
  type IntervalEnd,
  type RealInterval,
  type RealZero,
  distinct,
  readInterval,
  realAt,
  realZeros,
  requireOneVariable,
} from './real-zeros.js';
import { suspectPoints } from './continuity.js';

type Relation = '<' | '<=' | '>' | '>=' | '=' | '!=';

type Condition =
  | { readonly kind: 'atom'; readonly e: Sx; readonly rel: Relation }
  | { readonly kind: 'and' | 'or'; readonly parts: readonly Condition[] };

/** One piece of a real solution set: a point (`low` equals `high`) or an interval. */
export interface RealPiece {
  /** Lower end; null for `-Infinity`. */
  readonly low: RealZero | null;
  /** Upper end; null for `Infinity`. */
  readonly high: RealZero | null;
  readonly lowClosed: boolean;
  readonly highClosed: boolean;
}

/** Split at a two-character operator outside parentheses. */
function splitTop(text: string, op: '&&' | '||'): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(' || text[i] === '[') depth++;
    else if (text[i] === ')' || text[i] === ']') depth--;
    else if (depth === 0 && text.startsWith(op, i)) {
      parts.push(text.slice(start, i));
      i++;
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** True when the first and the last character are one pair of parentheses. */
function isWrapped(text: string): boolean {
  if (!text.startsWith('(') || !text.endsWith(')')) return false;
  let depth = 0;
  for (let i = 0; i < text.length - 1; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    if (depth === 0) return false;
  }
  return true;
}

function parseCondition(input: string, caller: string): Condition {
  let text = input.trim();
  if (text === '') throw new SyntaxError(`${caller}: a condition is empty`);
  for (const [op, kind] of [
    ['||', 'or'],
    ['&&', 'and'],
  ] as const) {
    const parts = splitTop(text, op);
    if (parts.length > 1) return { kind, parts: parts.map((p) => parseCondition(p, caller)) };
  }
  if (isWrapped(text) && /[<>=]/.test(text)) {
    text = text.slice(1, -1);
    return parseCondition(text, caller);
  }
  const pieces = text.split(/(<=|>=|!=|==|<|>|=)/);
  if (pieces.length < 3) {
    throw new SyntaxError(`${caller}: "${text}" has no relation (<, <=, >, >=, = or !=)`);
  }
  const sides = pieces
    .filter((_, i) => i % 2 === 0)
    .map((p) => {
      if (p.trim() === '')
        throw new SyntaxError(`${caller}: "${text}" has a relation without a side`);
      return parseSx(p);
    });
  const parts: Condition[] = [];
  for (let i = 1; i < pieces.length; i += 2) {
    const k = (i - 1) / 2;
    const rel = pieces[i] === '==' ? '=' : (pieces[i] as Relation);
    parts.push({ kind: 'atom', e: sxSub(sides[k], sides[k + 1]), rel });
  }
  return parts.length === 1 ? parts[0] : { kind: 'and', parts };
}

/** True when a statement holds an order relation. */
export function isInequality(text: string): boolean {
  return /[<>]|!=/.test(text);
}

const atomsOf = (c: Condition): Array<{ e: Sx; rel: Relation }> =>
  c.kind === 'atom' ? [c] : c.parts.flatMap(atomsOf);

const accepts = (rel: Relation, sign: number): boolean => {
  if (Number.isNaN(sign)) return false;
  switch (rel) {
    case '<':
      return sign < 0;
    case '<=':
      return sign <= 0;
    case '>':
      return sign > 0;
    case '>=':
      return sign >= 0;
    case '=':
      return sign === 0;
    default:
      return sign !== 0;
  }
};

const test = (c: Condition, signOf: (e: Sx) => number): boolean => {
  if (c.kind === 'atom') return accepts(c.rel, signOf(c.e));
  return c.kind === 'and'
    ? c.parts.every((p) => test(p, signOf))
    : c.parts.some((p) => test(p, signOf));
};

const signAt = (e: Sx, x: string, z: RealZero): number => {
  if (z.exact !== null) {
    const v = sxValueAt(e, x, z.exact);
    return v === null ? NaN : (sxConstantSign(v) ?? NaN);
  }
  // A decimal point is a zero of one atom: a value at rounding level is zero there.
  const v = realAt(e, x, z.value);
  const h = 1e-7 * Math.max(1, Math.abs(z.value));
  const near = Math.max(Math.abs(realAt(e, x, z.value + h)), Math.abs(realAt(e, x, z.value - h)));
  return Math.abs(v) <= 1e-6 * near ? 0 : Math.sign(v);
};

/** The solution set of a condition on an interval, as disjoint pieces in ascending order. */
function solutionPieces(c: Condition, x: string, at: RealInterval, caller: string): RealPiece[] {
  const marks: RealZero[] = [];
  for (const { e } of atomsOf(c)) {
    requireOneVariable(e, x, caller);
    if (!sxHas(e, x)) continue;
    let zeros: RealZero[];
    try {
      zeros = realZeros(e, x, at, caller);
    } catch (error) {
      if (error instanceof RangeError && /zero everywhere/.test(error.message)) continue;
      throw error;
    }
    marks.push(...zeros, ...suspectPoints(e, x, at, caller));
  }
  if (marks.some((m) => m.period !== undefined)) {
    throw new RangeError(
      `${caller}: the solutions repeat with a period; give a bounded domain, such as [0, '2*pi']`
    );
  }
  const ends: RealZero[] = [];
  if (at.low !== null) ends.push({ exact: at.low, value: at.lowValue });
  if (at.high !== null) ends.push({ exact: at.high, value: at.highValue });
  const points = distinct([...marks, ...ends]);
  const pointHolds = points.map((z) => test(c, (e) => signAt(e, x, z)));
  const gap = (a: number, b: number): boolean => {
    const m =
      a === -Infinity
        ? b === Infinity
          ? 0.4142
          : b - 1 - Math.abs(b)
        : b === Infinity
          ? a + 1 + Math.abs(a)
          : a + (b - a) * 0.4142;
    return test(c, (e) => Math.sign(realAt(e, x, m)));
  };
  const out: RealPiece[] = [];
  let low: RealZero | null = null;
  let lowClosed = false;
  let open = at.low === null && gap(-Infinity, points[0]?.value ?? Infinity);
  points.forEach((z, i) => {
    const next = points[i + 1]?.value ?? Infinity;
    const after = i === points.length - 1 && at.high !== null ? false : gap(z.value, next);
    const here = pointHolds[i];
    if (open && here && after) return;
    if (open) {
      out.push({ low, high: z, lowClosed, highClosed: here });
      if (after) [low, lowClosed] = [z, false];
    } else if (here && !after) out.push({ low: z, high: z, lowClosed: true, highClosed: true });
    else if (after) [low, lowClosed] = [z, here];
    open = after;
  });
  if (open) out.push({ low, high: null, lowClosed, highClosed: false });
  return out;
}

/** Print one piece as a condition on `x`; an empty text means every real number. */
export function pieceText(p: RealPiece, x: string): string {
  const show = (z: RealZero): string => (z.exact === null ? String(z.value) : printSx(z.exact));
  if (p.low !== null && p.low === p.high) return `${x} = ${show(p.low)}`;
  if (p.low === null && p.high === null) return '';
  if (p.low === null) return `${x} ${p.highClosed ? '<=' : '<'} ${show(p.high as RealZero)}`;
  if (p.high === null) return `${x} ${p.lowClosed ? '>=' : '>'} ${show(p.low)}`;
  return `${show(p.low)} ${p.lowClosed ? '<=' : '<'} ${x} ${p.highClosed ? '<=' : '<'} ${show(p.high)}`;
}

function readStatements(statements: unknown, caller: string): Condition {
  const list = Array.isArray(statements) ? (statements as unknown[]) : [statements];
  if (list.length === 0) throw new TypeError(`${caller}: give at least one condition`);
  const parts = list.map((s) => {
    if (typeof s !== 'string') throw new TypeError(`${caller}: a condition must be a string`);
    return parseCondition(s, caller);
  });
  return parts.length === 1 ? parts[0] : { kind: 'and', parts };
}

/** The pieces of the real solution set of a condition. @internal */
export function reducePieces(
  statements: unknown,
  variable: string,
  domain: unknown,
  caller: string
): RealPiece[] {
  const x = requireVariable(variable, caller);
  return solutionPieces(
    readStatements(statements, caller),
    x,
    readInterval(domain, caller),
    caller
  );
}

/** Options of {@link Reduce}. */
export interface SymbolicReduceOptions {
  /** Closed interval `[low, high]` of the variable; default: every real number. */
  domain?: readonly [IntervalEnd, IntervalEnd];
}

/**
 * Reduce equations and inequalities in one real variable to an explicit solution set (Wolfram
 * `Reduce` over the reals).
 *
 * The borders are exact: roots of the two sides, poles, steps and domain borders. The sign of
 * each statement is then tested at every border and between them. A value at which a side is not
 * real does not solve the statement.
 *
 * @param statements - One condition or a list that must hold together. A condition uses
 *   `<`, `<=`, `>`, `>=`, `=`, `!=`, chains such as `1 < x < 3`, `&&`, `||` and parentheses
 * @param variable - Name of the variable
 * @param options - `domain`: a bounded interval is needed when the solutions repeat
 * @returns The solution set as text, `'true'` for every real number of the domain and `'false'`
 *   for no solution
 *
 * @example
 * Reduce('x^2 > 4', 'x')                                  // => 'x < -2 || x > 2'
 * Reduce('(x - 1)/(x + 2) <= 0', 'x')                     // => '-2 < x <= 1'
 * Reduce('sin(x) >= 1/2', 'x', { domain: [0, '2*pi'] })   // => 'pi/6 <= x <= 5*pi/6'
 */
export function Reduce(
  statements: string | readonly string[],
  variable: string,
  options: SymbolicReduceOptions = {}
): string {
  const pieces = reducePieces(statements, variable, options.domain, 'Reduce');
  if (pieces.length === 0) return 'false';
  const text = pieces.map((p) => pieceText(p, variable));
  return text.includes('') ? 'true' : text.join(' || ');
}
