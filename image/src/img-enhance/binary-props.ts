/**
 * Connected-component binary image filtering by area and geometric/intensity region properties:
 * MATLAB `bwareafilt` and `bwpropfilt` parity.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';

/** Connectivity for 2-D binary connected-component labeling (`4` or `8`). */
export type Connectivity2D = 4 | 8;

/** Selection direction when keeping top/bottom `n` objects. */
export type KeepMode = 'largest' | 'smallest';

/** Supported region property names for {@link bwpropfilt}. */
export type RegionProperty =
  | 'Area'
  | 'Perimeter'
  | 'Eccentricity'
  | 'EquivDiameter'
  | 'Extent'
  | 'MajorAxisLength'
  | 'MinorAxisLength'
  | 'Orientation'
  | 'Solidity'
  | 'Circularity'
  | 'MeanIntensity'
  | 'MaxIntensity'
  | 'MinIntensity';

/** Options for {@link bwareafilt}. */
export interface BwareafiltOptions {
  /** Pixel connectivity: `8` (default) or `4`. */
  connectivity?: Connectivity2D;
  /** Which components to keep when filtering by count `n`: `'largest'` (default) or `'smallest'`. */
  keep?: KeepMode;
}

/** Options for {@link bwpropfilt}. */
export interface BwpropfiltOptions {
  /** Pixel connectivity: `8` (default) or `4`. */
  connectivity?: Connectivity2D;
  /** Which components to keep when filtering by count `n`: `'largest'` (default) or `'smallest'`. */
  keep?: KeepMode;
  /** Optional grayscale intensity image required for `'MeanIntensity'`, `'MaxIntensity'`, `'MinIntensity'`. */
  intensityImage?: Image2D;
}

/** Internal representation of a single connected component's pixel coordinates. */
interface Component {
  label: number;
  pixels: number[];
}

/** Labels connected components in a 2-D binary image via BFS (4- or 8-connected). */
function labelComponents2D(
  data: Float64Array,
  rows: number,
  cols: number,
  conn: Connectivity2D
): { labels: Int32Array; components: Component[] } {
  const n = rows * cols;
  const labels = new Int32Array(n);
  const components: Component[] = [];
  const queue = new Int32Array(n);

  const drs = conn === 4 ? [-1, 1, 0, 0] : [-1, -1, -1, 0, 0, 1, 1, 1];
  const dcs = conn === 4 ? [0, 0, -1, 1] : [-1, 0, 1, -1, 1, -1, 0, 1];

  let nextLabel = 0;
  for (let i = 0; i < n; i++) {
    if (data[i]! === 0 || Number.isNaN(data[i]!) || labels[i]! !== 0) continue;
    nextLabel++;
    const pixels: number[] = [];
    let head = 0;
    let tail = 0;
    labels[i] = nextLabel;
    queue[tail++] = i;

    while (head < tail) {
      const cur = queue[head++]!;
      pixels.push(cur);
      const r = Math.floor(cur / cols);
      const c = cur - r * cols;
      for (let d = 0; d < drs.length; d++) {
        const nr = r + drs[d]!;
        const nc = c + dcs[d]!;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const ni = nr * cols + nc;
        if (labels[ni]! === 0 && data[ni]! !== 0 && !Number.isNaN(data[ni]!)) {
          labels[ni] = nextLabel;
          queue[tail++] = ni;
        }
      }
    }
    components.push({ label: nextLabel, pixels });
  }
  return { labels, components };
}

/** Computes the convex hull area of a set of 2-D integer pixel centers using Andrew's monotone chain. */
function convexHullArea(pixels: readonly number[], cols: number): number {
  const n = pixels.length;
  if (n <= 2) return n;
  const pts: Array<[number, number]> = pixels.map((idx) => {
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    return [c, r];
  });
  pts.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));

  const cross = (o: [number, number], a: [number, number], b: [number, number]): number =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  const lower: Array<[number, number]> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  if (hull.length < 3) return n;

  // Shoelace area + half boundary pixel adjustment (Pick's theorem: interior + boundary/2 + 1?
  // For integer pixel grid, convex area >= pixel count; use Pick's theorem for exact pixel hull area!)
  let area2 = 0;
  let boundaryPts = 0;
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x;
  };
  for (let i = 0; i < hull.length; i++) {
    const p1 = hull[i]!;
    const p2 = hull[(i + 1) % hull.length]!;
    area2 += p1[0] * p2[1] - p2[0] * p1[1];
    boundaryPts += gcd(p2[0] - p1[0], p2[1] - p1[1]);
  }
  // Pick's theorem: total lattice points inside + on boundary = Area + boundary/2 + 1
  return Math.max(n, Math.abs(area2) * 0.5 + boundaryPts * 0.5 + 1);
}

/** Computes a requested MATLAB `regionprops` attribute value for a single connected component. */
function computeComponentProperty(
  comp: Component,
  prop: RegionProperty,
  labels: Int32Array,
  rows: number,
  cols: number,
  intensityData?: Float64Array
): number {
  const pixels = comp.pixels;
  const area = pixels.length;

  if (prop === 'Area') return area;
  if (prop === 'EquivDiameter') return Math.sqrt((4 * area) / Math.PI);

  if (prop === 'MeanIntensity' || prop === 'MaxIntensity' || prop === 'MinIntensity') {
    if (!intensityData) {
      throw new TypeError(`bwpropfilt: property "${prop}" requires options.intensityImage`);
    }
    let sum = 0;
    let mn = Infinity;
    let mx = -Infinity;
    for (const idx of pixels) {
      const v = intensityData[idx]!;
      sum += v;
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    if (prop === 'MeanIntensity') return sum / area;
    if (prop === 'MaxIntensity') return mx;
    return mn;
  }

  if (prop === 'Extent') {
    let minR = rows;
    let maxR = -1;
    let minC = cols;
    let maxC = -1;
    for (const idx of pixels) {
      const r = Math.floor(idx / cols);
      const c = idx - r * cols;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }
    const bboxArea = (maxR - minR + 1) * (maxC - minC + 1);
    return area / bboxArea;
  }

  if (prop === 'Solidity') {
    const hullArea = convexHullArea(pixels, cols);
    return hullArea > 0 ? Math.min(1, area / hullArea) : 1;
  }

  if (prop === 'Perimeter' || prop === 'Circularity') {
    // 4-connected boundary edge count perimeter (Crofton / discrete boundary length)
    let perim = 0;
    const lbl = comp.label;
    for (const idx of pixels) {
      const r = Math.floor(idx / cols);
      const c = idx - r * cols;
      if (r === 0 || labels[(r - 1) * cols + c] !== lbl) perim++;
      if (r === rows - 1 || labels[(r + 1) * cols + c] !== lbl) perim++;
      if (c === 0 || labels[r * cols + (c - 1)] !== lbl) perim++;
      if (c === cols - 1 || labels[r * cols + (c + 1)] !== lbl) perim++;
    }
    if (prop === 'Perimeter') return perim;
    return perim > 0 ? Math.min(1, (4 * Math.PI * area) / (perim * perim)) : 0;
  }

  // Second central moments for ellipse properties (matching MATLAB regionprops exact 1/12 pixel variance)
  let sumR = 0;
  let sumC = 0;
  for (const idx of pixels) {
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    sumR += r;
    sumC += c;
  }
  const meanR = sumR / area;
  const meanC = sumC / area;

  let uxx = 0;
  let uyy = 0;
  let uxy = 0;
  for (const idx of pixels) {
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    const dx = c - meanC;
    const dy = r - meanR;
    uxx += dx * dx;
    uyy += dy * dy;
    uxy += dx * dy;
  }
  // MATLAB regionprops adds 1/12 (variance of a unit square pixel) to uxx and uyy
  uxx = uxx / area + 1 / 12;
  uyy = uyy / area + 1 / 12;
  uxy = uxy / area;

  const common = Math.sqrt((uxx - uyy) * (uxx - uyy) + 4 * uxy * uxy);
  const major = 2 * Math.sqrt(2) * Math.sqrt(Math.max(0, uxx + uyy + common));
  const minor = 2 * Math.sqrt(2) * Math.sqrt(Math.max(0, uxx + uyy - common));

  if (prop === 'MajorAxisLength') return major;
  if (prop === 'MinorAxisLength') return minor;
  if (prop === 'Eccentricity') {
    if (major <= 0) return 0;
    const ratio = minor / major;
    return Math.sqrt(Math.max(0, 1 - ratio * ratio));
  }
  // Orientation in degrees in [-90, 90] (MATLAB convention)
  let num: number;
  let den: number;
  if (uyy > uxx) {
    num = uyy - uxx + common;
    den = 2 * uxy;
  } else {
    num = 2 * uxy;
    den = uxx - uyy + common;
  }
  if (num === 0 && den === 0) return 0;
  // Negate because image y points downward while MATLAB Orientation is CCW from +x
  return (-Math.atan2(num, den) * 180) / Math.PI;
}

/** Filters components by `[lo, hi]` range or top/bottom `n` values and renders the binary mask. */
function selectAndRenderComponents(
  fn: string,
  rows: number,
  cols: number,
  scored: ReadonlyArray<{ comp: Component; value: number }>,
  rangeOrN: number | readonly [number, number],
  keep: KeepMode
): Image2D {
  const out = new Float64Array(rows * cols);
  let selected: ReadonlyArray<{ comp: Component; value: number }>;

  if (typeof rangeOrN === 'number') {
    const nKeep = assertImagePositiveInt(fn, 'n', rangeOrN);
    const sorted = [...scored].sort((a, b) =>
      keep === 'largest'
        ? b.value - a.value || a.comp.label - b.comp.label
        : a.value - b.value || a.comp.label - b.comp.label
    );
    selected = sorted.slice(0, nKeep);
  } else if (Array.isArray(rangeOrN) && rangeOrN.length === 2) {
    const lo = assertImageFiniteNumber(fn, 'range[0]', rangeOrN[0]);
    const hi =
      rangeOrN[1] === Infinity ? Infinity : assertImageFiniteNumber(fn, 'range[1]', rangeOrN[1]);
    if (lo > hi) {
      throw new RangeError(`${fn}: range must satisfy range[0] <= range[1]`);
    }
    selected = scored.filter((item) => item.value >= lo && item.value <= hi);
  } else {
    throw new TypeError(`${fn}: expected a positive integer count n or [low, high] range`);
  }

  for (const item of selected) {
    for (const idx of item.comp.pixels) {
      out[idx] = 1;
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Extracts connected objects from a 2-D binary image by pixel area
 * (MATLAB `bwareafilt` parity).
 *
 * - Pass `[low, high]` to keep objects whose area is in `[low, high]`.
 * - Pass a positive integer `n` to keep the `n` `'largest'` (default) or `'smallest'` objects.
 *
 * @param bw - 2-D binary image (non-zero pixels are foreground)
 * @param rangeOrN - `[minArea, maxArea]` range or count `n` of objects to keep
 * @param options - Optional `{ connectivity: 4 | 8, keep: 'largest' | 'smallest' }`
 * @returns Binary 2-D image (`0` and `1`) containing only the retained objects
 */
export function bwareafilt(
  bw: Image2D,
  rangeOrN: number | readonly [number, number],
  options: BwareafiltOptions = {}
): Image2D {
  const { rows, cols, data } = assert2DImage('bwareafilt', bw);
  const conn = options.connectivity ?? 8;
  if (conn !== 4 && conn !== 8) {
    throw new RangeError('bwareafilt: connectivity must be 4 or 8');
  }
  const keep = options.keep ?? 'largest';
  if (keep !== 'largest' && keep !== 'smallest') {
    throw new TypeError(`bwareafilt: keep must be 'largest' or 'smallest'`);
  }
  const { components } = labelComponents2D(data, rows, cols, conn);
  const scored = components.map((comp) => ({ comp, value: comp.pixels.length }));
  return selectAndRenderComponents('bwareafilt', rows, cols, scored, rangeOrN, keep);
}

const VALID_REGION_PROPS = new Set<string>([
  'Area',
  'Perimeter',
  'Eccentricity',
  'EquivDiameter',
  'Extent',
  'MajorAxisLength',
  'MinorAxisLength',
  'Orientation',
  'Solidity',
  'Circularity',
  'MeanIntensity',
  'MaxIntensity',
  'MinIntensity',
]);

/**
 * Extracts connected objects from a 2-D binary image by a geometric or intensity
 * region property (MATLAB `bwpropfilt` parity).
 *
 * Supported properties: `'Area'`, `'Perimeter'`, `'Eccentricity'`, `'EquivDiameter'`,
 * `'Extent'`, `'MajorAxisLength'`, `'MinorAxisLength'`, `'Orientation'`, `'Solidity'`,
 * `'Circularity'`, `'MeanIntensity'`, `'MaxIntensity'`, and `'MinIntensity'`.
 *
 * @param bw - 2-D binary image (non-zero pixels are foreground)
 * @param property - Region property name
 * @param rangeOrN - `[minVal, maxVal]` range or count `n` of objects to keep
 * @param options - Optional `{ connectivity, keep, intensityImage }`
 * @returns Binary 2-D image (`0` and `1`) containing only the retained objects
 */
export function bwpropfilt(
  bw: Image2D,
  property: RegionProperty,
  rangeOrN: number | readonly [number, number],
  options: BwpropfiltOptions = {}
): Image2D {
  const { rows, cols, data } = assert2DImage('bwpropfilt', bw);
  if (!VALID_REGION_PROPS.has(property)) {
    throw new TypeError(`bwpropfilt: unsupported region property "${String(property)}"`);
  }
  const conn = options.connectivity ?? 8;
  if (conn !== 4 && conn !== 8) {
    throw new RangeError('bwpropfilt: connectivity must be 4 or 8');
  }
  const keep = options.keep ?? 'largest';
  if (keep !== 'largest' && keep !== 'smallest') {
    throw new TypeError(`bwpropfilt: keep must be 'largest' or 'smallest'`);
  }

  let intensityData: Float64Array | undefined;
  if (options.intensityImage !== undefined) {
    const img = assert2DImage('bwpropfilt', options.intensityImage);
    if (img.rows !== rows || img.cols !== cols) {
      throw new RangeError('bwpropfilt: intensityImage dimensions must match bw');
    }
    intensityData = img.data;
  }

  const { labels, components } = labelComponents2D(data, rows, cols, conn);
  const scored = components.map((comp) => ({
    comp,
    value: computeComponentProperty(comp, property, labels, rows, cols, intensityData),
  }));
  return selectAndRenderComponents('bwpropfilt', rows, cols, scored, rangeOrN, keep);
}
