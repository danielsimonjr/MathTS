/**
 * Flat and non-flat grey-scale morphology core with the SciPy conventions, and the
 * `scipy.ndimage` features built on it: `white_tophat`, `black_tophat` and
 * `iterate_structure`.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  assertImagePositiveInt,
  computeImgStrides,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import {
  type NeighborhoodOptions,
  type ResolvedNeighborhood,
  forEachNeighborhood,
  resolveNeighborhood,
} from './window-core.js';

/** Options for {@link whiteTophat} and {@link blackTophat}. */
export interface TophatOptions extends Omit<NeighborhoodOptions, 'axes'> {
  /** Non-flat structuring element: heights over the footprint (default flat, all zeros). */
  structure?: NDImage;
}

/** A structuring element: window offsets for the erosion plus optional heights. */
export interface MorphElement {
  /** Window of the erosion; the dilation uses the point reflection of it. */
  readonly window: ResolvedNeighborhood;
  /** One height per window sample, or `null` for a flat element. */
  readonly heights: Float64Array | null;
}

/** Grey erosion: minimum of `sample - height` over the window. A `NaN` sample gives `NaN`. */
export function erodeFlat(flat: FlatND, el: MorphElement): FlatND {
  const out = new Float64Array(flat.data.length);
  const h = el.heights;
  forEachNeighborhood(flat, el.window, (i, s) => {
    let best = Infinity;
    for (let k = 0; k < s.length; k++) {
      best = Math.min(best, h === null ? s[k]! : s[k]! - h[k]!);
    }
    out[i] = best;
  });
  return { ...flat, data: out };
}

/** Grey dilation: maximum of `sample + height` over the reflected window. */
export function dilateFlat(flat: FlatND, el: MorphElement): FlatND {
  const out = new Float64Array(flat.data.length);
  const h = el.heights;
  const reflected = { ...el.window, offsets: el.window.offsets.map((o) => (o === 0 ? 0 : -o)) };
  forEachNeighborhood(flat, reflected, (i, s) => {
    let best = -Infinity;
    for (let k = 0; k < s.length; k++) {
      best = Math.max(best, h === null ? s[k]! : s[k]! + h[k]!);
    }
    out[i] = best;
  });
  return { ...flat, data: out };
}

function tophatElement(fn: string, ndim: number, options: TophatOptions): MorphElement {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${fn}: options must be an object`);
  }
  const { structure, ...window } = options;
  if (structure === undefined) {
    return { window: resolveNeighborhood(fn, ndim, window), heights: null };
  }
  const st = flattenND(fn, structure);
  let mask: NDImage;
  if (window.footprint !== undefined) {
    const fp = flattenND(fn, window.footprint);
    if (fp.shape.join() !== st.shape.join()) {
      throw new RangeError(`${fn}: structure and footprint must have the same shape`);
    }
    mask = window.footprint;
  } else {
    mask = unflattenND(new Float64Array(st.data.length).fill(1), st.shape);
  }
  const { size: _ignored, ...rest } = window;
  const kept = flattenND(fn, mask).data;
  return {
    window: resolveNeighborhood(fn, ndim, { ...rest, footprint: mask }),
    heights: st.data.filter((_, i) => kept[i]! !== 0),
  };
}

/**
 * White top-hat (`scipy.ndimage.white_tophat`): the input minus its grey opening. It keeps
 * the bright details that are smaller than the structuring element.
 *
 * @param input - N-D numeric array
 * @param options - `size`, `footprint` or `structure`, plus `mode`, `cval` and `origin`
 * @returns Array with the shape of `input`
 */
export function whiteTophat(input: NDImage, options: TophatOptions): NDImage {
  const flat = flattenND('whiteTophat', input);
  const el = tophatElement('whiteTophat', flat.shape.length, options);
  const opened = dilateFlat(erodeFlat(flat, el), el).data;
  return unflattenND(
    flat.data.map((v, i) => v - opened[i]!),
    flat.shape
  );
}

/**
 * Black top-hat (`scipy.ndimage.black_tophat`): the grey closing minus the input. It keeps
 * the dark details that are smaller than the structuring element.
 *
 * @param input - N-D numeric array
 * @param options - `size`, `footprint` or `structure`, plus `mode`, `cval` and `origin`
 * @returns Array with the shape of `input`
 */
export function blackTophat(input: NDImage, options: TophatOptions): NDImage {
  const flat = flattenND('blackTophat', input);
  const el = tophatElement('blackTophat', flat.shape.length, options);
  const closed = erodeFlat(dilateFlat(flat, el), el).data;
  return unflattenND(
    flat.data.map((v, i) => closed[i]! - v),
    flat.shape
  );
}

/**
 * Dilates a binary structuring element with itself `iterations - 1` times
 * (`scipy.ndimage.iterate_structure`).
 *
 * @param structure - Binary structuring element
 * @param iterations - Number of applications; below 2 the element is returned unchanged
 * @returns The iterated element as a `0`/`1` array
 * @example
 * iterateStructure([1, 1, 1], 2); // [1, 1, 1, 1, 1]
 */
export function iterateStructure(structure: NDImage, iterations: number): NDImage;
/**
 * Form with an origin: also returns `iterations * origin`, the origin that belongs to the
 * iterated element.
 *
 * @param structure - Binary structuring element
 * @param iterations - Number of applications
 * @param origin - Origin of `structure` (one integer or one per axis)
 * @returns The iterated element and its origin
 */
export function iterateStructure(
  structure: NDImage,
  iterations: number,
  origin: number | readonly number[]
): { structure: NDImage; origin: number[] };
export function iterateStructure(
  structure: NDImage,
  iterations: number,
  origin?: number | readonly number[]
): NDImage | { structure: NDImage; origin: number[] } {
  const fn = 'iterateStructure';
  const st = flattenND(fn, structure);
  if (typeof iterations !== 'number' || !Number.isInteger(iterations)) {
    throw new TypeError(`${fn}: iterations must be an integer`);
  }
  if (iterations < 2) return unflattenND(st.data, st.shape);
  const ndim = st.shape.length;
  const extra = iterations - 1;
  const shape = st.shape.map((s) => s + extra * (s - 1));
  const strides = computeImgStrides(shape);
  let grid: FlatND = {
    data: new Float64Array(shape.reduce((a, b) => a * b, 1)),
    shape,
    strides,
  };
  for (let i = 0; i < st.data.length; i++) {
    if (st.data[i]! === 0) continue;
    let rem = i;
    let j = 0;
    for (let d = 0; d < ndim; d++) {
      const c = Math.floor(rem / st.strides[d]!);
      rem -= c * st.strides[d]!;
      j += (c + extra * Math.floor(st.shape[d]! / 2)) * strides[d]!;
    }
    grid.data[j] = 1;
  }
  const window = resolveNeighborhood(fn, ndim, { footprint: structure, mode: 'constant' });
  for (let k = 0; k < extra; k++) grid = dilateFlat(grid, { window, heights: null });
  const result = unflattenND(grid.data, shape);
  if (origin === undefined) return result;
  return {
    structure: result,
    origin: normalizeAxisParam(fn, 'origin', origin, ndim).map((o) => o * iterations),
  };
}

/** Checked iteration count shared by the repeated morphological operators. */
export function morphIterations(fn: string, n: number | undefined, fallback: number): number {
  if (n === undefined) return fallback;
  if (n === Infinity || n === 0) return n;
  return assertImagePositiveInt(fn, 'n', n);
}
