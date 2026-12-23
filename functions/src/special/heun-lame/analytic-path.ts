/**
 * Paths in the complex plane for analytic continuation past singular points.
 *
 * @packageDocumentation
 */

import { cxAbs, cxAdd, cxDiv, cxMul, cxSub, type Cx } from '@danielsimonjr/mathts-core/special';

/** A singular point of a function, with the side on which a path passes it. */
export interface SingularPoint {
  readonly at: Cx;
  /** -1 passes it on the right of the direction of travel (clockwise), 1 on the left. */
  readonly side: -1 | 1;
}

/** Distance from `z` to the nearest of the singular points (`Infinity` when there is none). */
export function distanceToSingular(z: Cx, singular: readonly SingularPoint[]): number {
  return singular.reduce((least, s) => Math.min(least, cxAbs(cxSub(z, s.at))), Infinity);
}

/** Offsets from the path, in units of its length, below which a point counts as on the path. */
const ON_PATH = 1e-15;

/**
 * Way points of the straight path from `from` to `to`, `from` excluded. A singular point on or next
 * to the segment is passed by three sides of a diamond around it: steps close to the point would
 * magnify the rounding errors. The side is that of the straight path, and the declared side of the
 * point when it is on the path.
 */
export function pathAround(from: Cx, to: Cx, singular: readonly SingularPoint[]): Cx[] {
  const direction = cxSub(to, from);
  const length = cxAbs(direction);
  if (length === 0) return [];
  const crossings = singular
    .map((s) => {
      const t = cxDiv(cxSub(s.at, from), direction);
      const others = singular.filter((o) => o !== s && cxAbs(cxSub(o.at, s.at)) > 0);
      // The radius in units of the path, free of the other singular points and of the two ends.
      const free = distanceToSingular(s.at, others) / length / 2;
      const radius = 0.75 * Math.min(t.re, 1 - t.re, free);
      const side = Math.abs(t.im) <= ON_PATH ? s.side : -Math.sign(t.im);
      return { at: s.at, t, radius, side };
    })
    .filter(({ t, radius }) => radius > 0 && Math.abs(t.im) <= radius / 4)
    .sort((a, b) => a.t.re - b.t.re);
  const path: Cx[] = [];
  for (const { at, radius, side } of crossings) {
    for (const offset of [
      { re: -radius, im: 0 },
      { re: 0, im: side * radius },
      { re: radius, im: 0 },
    ]) {
      path.push(cxAdd(at, cxMul(offset, direction)));
    }
  }
  path.push(to);
  return path;
}
