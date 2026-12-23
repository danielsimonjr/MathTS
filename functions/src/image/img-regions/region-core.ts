/**
 * Internal region helpers for the image parity modules: N-D connected-component labelling
 * and convex-hull filling.
 *
 * @packageDocumentation
 */

import { convexHull2D } from '@danielsimonjr/mathts-geometry';

/** A labelled array: `labels[i]` is 0 (background) or `1..regions.length`. */
export interface LabeledRegions {
  /** Region label of each element. */
  labels: Int32Array;
  /** Flat element indices of each region, in raster order of the first element. */
  regions: number[][];
}

/**
 * Labels the connected regions of a nonzero mask. Two elements are neighbours when their
 * coordinates differ by at most 1 on at most `maxChanged` axes (`1` gives face connectivity,
 * the rank gives full connectivity). `same` can split neighbours further.
 */
export function labelRegions(
  mask: ArrayLike<number>,
  shape: readonly number[],
  maxChanged: number,
  same: (i: number, j: number) => boolean = () => true
): LabeledRegions {
  const ndim = shape.length;
  const n = mask.length;
  const strides = new Array<number>(ndim);
  let st = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    strides[d] = st;
    st *= shape[d]!;
  }
  const steps: number[][] = [];
  for (let k = 0; k < 3 ** ndim; k++) {
    const step = strides.map((_, d) => (Math.floor(k / 3 ** d) % 3) - 1);
    const changed = step.filter((s) => s !== 0).length;
    if (changed > 0 && changed <= maxChanged) steps.push(step);
  }
  const labels = new Int32Array(n);
  const regions: number[][] = [];
  const coord = new Array<number>(ndim);
  for (let seed = 0; seed < n; seed++) {
    if (labels[seed] !== 0 || !isForeground(mask[seed]!)) continue;
    const label = regions.length + 1;
    const members = [seed];
    labels[seed] = label;
    for (let head = 0; head < members.length; head++) {
      const i = members[head]!;
      let rem = i;
      for (let d = 0; d < ndim; d++) {
        coord[d] = Math.floor(rem / strides[d]!);
        rem -= coord[d]! * strides[d]!;
      }
      for (const step of steps) {
        let j = 0;
        for (let d = 0; d < ndim; d++) {
          const c = coord[d]! + step[d]!;
          if (c < 0 || c >= shape[d]!) {
            j = -1;
            break;
          }
          j += c * strides[d]!;
        }
        if (j >= 0 && labels[j] === 0 && isForeground(mask[j]!) && same(i, j)) {
          labels[j] = label;
          members.push(j);
        }
      }
    }
    regions.push(members);
  }
  return { labels, regions };
}

/** Foreground test shared by the binary functions: nonzero and not `NaN`. */
export function isForeground(v: number): boolean {
  return v !== 0 && !Number.isNaN(v);
}

/** Flat indices of the pixels whose centre is in the convex hull of the given pixel centres. */
export function hullPixels(pixels: readonly number[], cols: number): number[] {
  if (pixels.length === 0) return [];
  const pts = pixels.map((i) => [Math.floor(i / cols), i % cols]);
  const hull = convexHull2D(pts);
  let r0 = Infinity;
  let r1 = -Infinity;
  let c0 = Infinity;
  let c1 = -Infinity;
  for (const p of hull) {
    r0 = Math.min(r0, p[0]!);
    r1 = Math.max(r1, p[0]!);
    c0 = Math.min(c0, p[1]!);
    c1 = Math.max(c1, p[1]!);
  }
  const out: number[] = [];
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      // Integer cross products: exact. The hull vertices are in one rotation sense.
      let neg = false;
      let pos = false;
      for (let k = 0; k < hull.length; k++) {
        const a = hull[k]!;
        const b = hull[(k + 1) % hull.length]!;
        const x = (b[0]! - a[0]!) * (c - a[1]!) - (b[1]! - a[1]!) * (r - a[0]!);
        if (x < 0) neg = true;
        if (x > 0) pos = true;
      }
      if (!(neg && pos)) out.push(r * cols + c);
    }
  }
  return out;
}
