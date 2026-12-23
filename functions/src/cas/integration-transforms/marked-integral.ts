/**
 * Integrals as data (#1619): the text `integral(f, x, a, b)` and its relatives `int(...)`,
 * `integrate(...)` and `Integrate(...)`, which stand for an integral that is not evaluated.
 *
 * @packageDocumentation
 */
import { exMapOperands } from '../calculus-kernel/ex-calculus.js';
import { exText } from '../calculus-kernel/ex-text.js';
import { exFn, exHas, exSym, type Ex } from '../calculus-kernel/ex.js';

const NAMES = new Set(['integral', 'int', 'integrate', 'Integrate']);

/** One variable of an integral with its bounds, or without them for an indefinite integral. */
export interface IntegralRange {
  readonly name: string;
  readonly from: Ex | null;
  readonly to: Ex | null;
}

/** An integral that is not evaluated; the first range is the outermost. */
export interface MarkedIntegral {
  readonly f: Ex;
  readonly ranges: readonly IntegralRange[];
}

/** Read a marker node, or null when `e` is not one. */
export function readMarker(e: Ex, caller: string): MarkedIntegral | null {
  if (e.k !== 'fn' || !NAMES.has(e.name)) return null;
  const [f, ...rest] = e.args;
  if (rest.length === 0) throw new RangeError(`${caller}: the integral has no variable`);
  const ranges: IntegralRange[] = [];
  const name = (v: Ex | undefined): string => {
    if (v?.k !== 'sym') throw new RangeError(`${caller}: cannot read ${exText(e)}`);
    return v.name;
  };
  if (rest.every((v) => v.k === 'sym') && rest.length % 3 !== 0) {
    for (const v of rest) ranges.push({ name: name(v), from: null, to: null });
  } else if (rest.length % 3 === 0) {
    for (let i = 0; i < rest.length; i += 3) {
      ranges.push({ name: name(rest[i]), from: rest[i + 1], to: rest[i + 2] });
    }
  } else throw new RangeError(`${caller}: cannot read the ranges of ${exText(e)}`);
  // integral(integral(f, y, c, d), x, a, b)
  const inner = readMarker(f, caller);
  return inner ? { f: inner.f, ranges: [...ranges, ...inner.ranges] } : { f, ranges };
}

/** The marker node of an integral. */
export function markerOf({ f, ranges }: MarkedIntegral): Ex {
  const tail = ranges.flatMap((r) =>
    r.from && r.to ? [exSym(r.name), r.from, r.to] : [exSym(r.name)]
  );
  return exFn('integral', f, ...tail);
}

/** Apply `g` to every outermost integral of `e`; throws when there is none. */
export function mapIntegrals(e: Ex, caller: string, g: (m: MarkedIntegral) => Ex): Ex {
  let count = 0;
  const visit = (n: Ex): Ex => {
    const m = readMarker(n, caller);
    if (m === null) return exMapOperands(n, visit);
    count++;
    return g(m);
  };
  const out = visit(e);
  if (count === 0) throw new RangeError(`${caller}: the expression has no integral(f, x) in it`);
  return out;
}

/** True when `v` is the variable of a range or occurs in a bound. */
export function usesName(m: MarkedIntegral, v: string): boolean {
  return m.ranges.some(
    (r) => r.name === v || (r.from && exHas(r.from, v)) || (r.to && exHas(r.to, v))
  );
}
