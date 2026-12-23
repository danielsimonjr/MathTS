/**
 * Discrete wavelet packet transform (Wolfram `DiscreteWaveletPacketTransform`,
 * `pywt.WaveletPacket`).
 *
 * @packageDocumentation
 */

import { unwrapRealND } from '../nd-fft-core.js';
import { dwtPeriodization, idwtPeriodization } from './wavelet-filters.js';

/** One node of the tree of a wavelet packet transform. */
export interface WaveletPacketNode {
  /** The filters from the root: 0 for low-pass, 1 for high-pass. */
  readonly index: readonly number[];
  /** The coefficients. */
  readonly values: number[];
}

/** Result of {@link DiscreteWaveletPacketTransform}. */
export interface WaveletPacketTransform {
  /** The wavelet name. */
  readonly wavelet: string;
  /** Number of levels. */
  readonly levels: number;
  /** All nodes of levels 1 to `levels`, level by level, each level in the order of the index. */
  readonly nodes: WaveletPacketNode[];
}

/**
 * The full tree of low-pass and high-pass filters (periodic boundary, orthogonal wavelets). Unlike
 * a plain wavelet transform, the detail coefficients are split again at each level.
 *
 * @param data - Real vector; the length must be a multiple of `2^levels`
 * @param wavelet - One of the names of `dwt` (default `'haar'`)
 * @param levels - Depth (default: as deep as the length allows)
 *
 * @example
 * DiscreteWaveletPacketTransform([1, 2, 3, 4], 'haar', 2).nodes.map((v) => v.index);
 * // => [[0], [1], [0, 0], [0, 1], [1, 0], [1, 1]]
 */
export function DiscreteWaveletPacketTransform(
  data: readonly number[] | Float64Array,
  wavelet = 'haar',
  levels?: number
): WaveletPacketTransform {
  const caller = 'DiscreteWaveletPacketTransform';
  const { shape, data: flat } = unwrapRealND(caller, data);
  if (shape.length !== 1) throw new RangeError(`${caller}: give a vector`);
  const n = shape[0];
  let deepest = 0;
  while (n > 0 && n % 2 ** (deepest + 1) === 0) deepest++;
  const depth = levels ?? deepest;
  if (!Number.isInteger(depth) || depth < 1 || depth > deepest) {
    throw new RangeError(
      `${caller}: levels must be an integer from 1 to ${deepest}, the largest d with 2^d dividing the length ${n}`
    );
  }
  const nodes: WaveletPacketNode[] = [];
  let level: WaveletPacketNode[] = [{ index: [], values: Array.from(flat) }];
  for (let d = 0; d < depth; d++) {
    level = level.flatMap(({ index, values }) => {
      const { approx, detail } = dwtPeriodization(values, wavelet);
      return [
        { index: [...index, 0], values: approx },
        { index: [...index, 1], values: detail },
      ];
    });
    nodes.push(...level);
  }
  return { wavelet, levels: depth, nodes };
}

/**
 * Rebuild the data from the deepest level of a wavelet packet transform.
 *
 * @param transform - Result of {@link DiscreteWaveletPacketTransform}; the values of the nodes with
 *   the longest index are used, so a changed (thresholded) leaf changes the result
 *
 * @example
 * const t = DiscreteWaveletPacketTransform([1, 2, 3, 4], 'haar');
 * InverseWaveletPacketTransform(t); // => [1, 2, 3, 4] (to rounding)
 */
export function InverseWaveletPacketTransform(transform: WaveletPacketTransform): number[] {
  const caller = 'InverseWaveletPacketTransform';
  if (!Array.isArray(transform?.nodes) || !Number.isInteger(transform.levels)) {
    throw new TypeError(`${caller}: give the result of DiscreteWaveletPacketTransform`);
  }
  const { levels, wavelet, nodes } = transform;
  const leaves = new Map(
    nodes.filter((v) => v.index.length === levels).map((v) => [v.index.join(''), v.values])
  );
  const build = (key: string): number[] => {
    if (key.length === levels) {
      const leaf = leaves.get(key);
      if (leaf === undefined) throw new RangeError(`${caller}: the node [${[...key]}] is missing`);
      return leaf;
    }
    return idwtPeriodization(build(`${key}0`), build(`${key}1`), wavelet);
  };
  return build('');
}
