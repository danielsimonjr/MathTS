/**
 * Region filters on 3-D binary volumes: MATLAB `bwvolumefilt` and `bwpropfilt3`.
 *
 * @packageDocumentation
 */

import {
  type Image3D,
  assert3DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo3D,
} from '../img-core/types.js';
import { labelRegions } from './region-core.js';

/** Region property of {@link bwpropfilt3}. */
export type VolumeRegionProperty =
  | 'Volume'
  | 'EquivDiameter'
  | 'Extent'
  | 'FaceArea'
  | 'MeanIntensity'
  | 'MaxIntensity'
  | 'MinIntensity';

/** Options for {@link bwvolumefilt} and {@link bwpropfilt3}. */
export interface VolumeFilterOptions {
  /** Voxel connectivity: `26` (default), `18` or `6`. */
  connectivity?: 6 | 18 | 26;
  /** Regions kept by a count `n`: `'largest'` (default) or `'smallest'` values. */
  keep?: 'largest' | 'smallest';
}

/** Options for {@link bwpropfilt3}. */
export interface Bwpropfilt3Options extends VolumeFilterOptions {
  /** Intensity volume, needed by the intensity properties. */
  intensityVolume?: Image3D;
}

const PROPERTIES: readonly VolumeRegionProperty[] = [
  'Volume',
  'EquivDiameter',
  'Extent',
  'FaceArea',
  'MeanIntensity',
  'MaxIntensity',
  'MinIntensity',
];

/** Computes one property of a region given as flat voxel indices. */
function volumeProperty(
  region: readonly number[],
  property: VolumeRegionProperty,
  dims: readonly [number, number, number],
  labels: Int32Array,
  intensity: Float64Array | null
): number {
  const [, rows, cols] = dims;
  const n = region.length;
  const split = (i: number): [number, number, number] => [
    Math.floor(i / (rows * cols)),
    Math.floor(i / cols) % rows,
    i % cols,
  ];
  switch (property) {
    case 'Volume':
      return n;
    case 'EquivDiameter':
      return Math.cbrt((6 * n) / Math.PI);
    case 'Extent': {
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (const i of region) {
        split(i).forEach((c, d) => {
          lo[d] = Math.min(lo[d]!, c);
          hi[d] = Math.max(hi[d]!, c);
        });
      }
      return n / hi.reduce((p, h, d) => p * (h - lo[d]! + 1), 1);
    }
    case 'FaceArea': {
      const steps = [rows * cols, cols, 1];
      let faces = 0;
      for (const i of region) {
        split(i).forEach((c, d) => {
          if (c === 0 || labels[i - steps[d]!] !== labels[i]) faces++;
          if (c === dims[d]! - 1 || labels[i + steps[d]!] !== labels[i]) faces++;
        });
      }
      return faces;
    }
    default: {
      const v = region.map((i) => intensity![i]!);
      if (property === 'MeanIntensity') return v.reduce((a, b) => a + b, 0) / n;
      const pick = property === 'MaxIntensity' ? Math.max : Math.min;
      return v.reduce((a, b) => pick(a, b));
    }
  }
}

function filterVolume(
  fn: string,
  bw: Image3D,
  property: VolumeRegionProperty,
  rangeOrN: number | readonly [number, number],
  options: Bwpropfilt3Options
): Image3D {
  const { depth, rows, cols, data } = assert3DImage(fn, bw);
  const conn = options.connectivity ?? 26;
  if (conn !== 6 && conn !== 18 && conn !== 26) {
    throw new RangeError(`${fn}: connectivity must be 6, 18 or 26`);
  }
  const keep = options.keep ?? 'largest';
  if (keep !== 'largest' && keep !== 'smallest') {
    throw new TypeError(`${fn}: keep must be 'largest' or 'smallest'`);
  }
  let intensity: Float64Array | null = null;
  if (options.intensityVolume !== undefined) {
    const iv = assert3DImage(fn, options.intensityVolume);
    if (iv.depth !== depth || iv.rows !== rows || iv.cols !== cols) {
      throw new RangeError(`${fn}: intensityVolume must have the shape of the volume`);
    }
    intensity = iv.data;
  } else if (property.endsWith('Intensity')) {
    throw new TypeError(`${fn}: property "${property}" needs options.intensityVolume`);
  }
  const dims = [depth, rows, cols] as const;
  const { labels, regions } = labelRegions(data, dims, conn === 6 ? 1 : conn === 18 ? 2 : 3);
  const scored = regions.map((region) => ({
    region,
    value: volumeProperty(region, property, dims, labels, intensity),
  }));
  let kept: typeof scored;
  if (typeof rangeOrN === 'number') {
    const n = assertImagePositiveInt(fn, 'n', rangeOrN);
    const sign = keep === 'largest' ? -1 : 1;
    // Array#sort is stable, so equal values stay in raster order.
    kept = [...scored].sort((a, b) => sign * (a.value - b.value)).slice(0, n);
  } else if (Array.isArray(rangeOrN) && rangeOrN.length === 2) {
    const lo = assertImageFiniteNumber(fn, 'range[0]', rangeOrN[0]);
    const hi =
      rangeOrN[1] === Infinity ? Infinity : assertImageFiniteNumber(fn, 'range[1]', rangeOrN[1]);
    if (lo > hi) throw new RangeError(`${fn}: range must satisfy range[0] <= range[1]`);
    kept = scored.filter((s) => s.value >= lo && s.value <= hi);
  } else {
    throw new TypeError(`${fn}: expected a count n or a [low, high] range`);
  }
  const out = new Float64Array(data.length);
  for (const s of kept) for (const i of s.region) out[i] = 1;
  return flatTo3D(out, depth, rows, cols);
}

/**
 * Keeps the connected regions of a binary volume by their voxel count
 * (MATLAB `bwvolumefilt`).
 *
 * @param bw - Binary volume `D x H x W` (nonzero is foreground)
 * @param rangeOrN - `[low, high]` range of voxel counts, or the number of regions to keep
 * @param options - `{ connectivity = 26, keep = 'largest' }`
 * @returns Binary volume (`0`/`1`)
 */
export function bwvolumefilt(
  bw: Image3D,
  rangeOrN: number | readonly [number, number],
  options: VolumeFilterOptions = {}
): Image3D {
  return filterVolume('bwvolumefilt', bw, 'Volume', rangeOrN, options);
}

/**
 * Keeps the connected regions of a binary volume by a region property
 * (MATLAB `bwpropfilt3`).
 *
 * Properties: `'Volume'` (voxel count), `'EquivDiameter'` (`cbrt(6 V / pi)`), `'Extent'`
 * (volume over bounding-box volume), `'FaceArea'` (count of exposed voxel faces),
 * `'MeanIntensity'`, `'MaxIntensity'` and `'MinIntensity'` (over `options.intensityVolume`).
 *
 * @param bw - Binary volume `D x H x W` (nonzero is foreground)
 * @param property - Region property
 * @param rangeOrN - `[low, high]` range of the property, or the number of regions to keep
 * @param options - `{ connectivity = 26, keep = 'largest', intensityVolume }`
 * @returns Binary volume (`0`/`1`)
 */
export function bwpropfilt3(
  bw: Image3D,
  property: VolumeRegionProperty,
  rangeOrN: number | readonly [number, number],
  options: Bwpropfilt3Options = {}
): Image3D {
  if (!PROPERTIES.includes(property)) {
    throw new TypeError(`bwpropfilt3: unsupported region property "${String(property)}"`);
  }
  return filterVolume('bwpropfilt3', bw, property, rangeOrN, options);
}
