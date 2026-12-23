/**
 * Global sequence alignment and set dissimilarities under their Wolfram names.
 *
 * @packageDocumentation
 */

import { stableKey } from './element-key.js';
import { rogerstanimoto, russellrao } from './distance-metrics.js';

/** Options for {@link NeedlemanWunschSimilarity}. */
export interface NeedlemanWunschOptions {
  /** Score of two equal elements (default 1). */
  matchScore?: number;
  /** Score of two different elements (default -1). */
  mismatchScore?: number;
  /** Score of one element against a gap (default -1). */
  gapPenalty?: number;
  /** Returns the alignment as well (default false). */
  returnAlignment?: boolean;
}

/** Global alignment returned for `{ returnAlignment: true }`. */
export interface NeedlemanWunschAlignment {
  /** Score of the alignment. */
  score: number;
  /** Elements of the first sequence, `null` at gaps. */
  alignA: unknown[];
  /** Elements of the second sequence, `null` at gaps. */
  alignB: unknown[];
}

const OPTION_KEYS: readonly string[] = [
  'matchScore',
  'mismatchScore',
  'gapPenalty',
  'returnAlignment',
];

/**
 * Needleman-Wunsch global sequence alignment score (Wolfram `NeedlemanWunschSimilarity`):
 * the largest total score over all alignments of the two whole sequences. With the default
 * scores this is the number of one-element matches minus the number of mismatches and gaps.
 *
 * Strings are compared by code point, arrays by element value.
 *
 * @param a - First string or sequence
 * @param b - Second string or sequence
 * @param opts - Scores and output form
 * @returns Score, or the {@link NeedlemanWunschAlignment} for `returnAlignment: true`
 */
export function NeedlemanWunschSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts?: NeedlemanWunschOptions & { returnAlignment?: false }
): number;
export function NeedlemanWunschSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts: NeedlemanWunschOptions & { returnAlignment: true }
): NeedlemanWunschAlignment;
export function NeedlemanWunschSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts: NeedlemanWunschOptions = {}
): number | NeedlemanWunschAlignment {
  const fn = 'NeedlemanWunschSimilarity';
  const bothText = typeof a === 'string' && typeof b === 'string';
  if (!bothText && !(Array.isArray(a) && Array.isArray(b))) {
    throw new TypeError(`${fn}: inputs must both be strings or both be arrays`);
  }
  if (opts === null || typeof opts !== 'object')
    throw new TypeError(`${fn}: options must be an object`);
  for (const k of Object.keys(opts)) {
    if (!OPTION_KEYS.includes(k)) throw new TypeError(`${fn}: unknown option '${k}'`);
  }
  const { matchScore = 1, mismatchScore = -1, gapPenalty = -1, returnAlignment = false } = opts;
  for (const [k, v] of Object.entries({ matchScore, mismatchScore, gapPenalty })) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${k} must be a number`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${k} must be finite, got ${v}`);
  }
  const [s, t]: unknown[][] = [Array.from(a), Array.from(b)];
  const [ks, kt] = [s.map(stableKey), t.map(stableKey)];
  const w = t.length + 1;
  const h = new Float64Array((s.length + 1) * w);
  for (let j = 1; j < w; j++) h[j] = j * gapPenalty;
  const diagonal = (i: number, j: number): number =>
    h[(i - 1) * w + j - 1] + (ks[i - 1] === kt[j - 1] ? matchScore : mismatchScore);
  for (let i = 1; i <= s.length; i++) {
    h[i * w] = i * gapPenalty;
    for (let j = 1; j < w; j++) {
      const gap = Math.max(h[(i - 1) * w + j], h[i * w + j - 1]) + gapPenalty;
      h[i * w + j] = Math.max(diagonal(i, j), gap);
    }
  }
  const score = h[h.length - 1];
  if (!returnAlignment) return score;
  const alignA: unknown[] = [];
  const alignB: unknown[] = [];
  let i = s.length;
  let j = t.length;
  while (i > 0 || j > 0) {
    const here = h[i * w + j];
    if (i > 0 && j > 0 && here === diagonal(i, j)) {
      alignA.push(s[--i]);
      alignB.push(t[--j]);
    } else if (i > 0 && (j === 0 || here === h[(i - 1) * w + j] + gapPenalty)) {
      alignA.push(s[--i]);
      alignB.push(null);
    } else {
      alignA.push(null);
      alignB.push(t[--j]);
    }
  }
  return { score, alignA: alignA.reverse(), alignB: alignB.reverse() };
}

/**
 * Rogers-Tanimoto dissimilarity of two Boolean vectors, the Wolfram
 * `RogersTanimotoDissimilarity`; the same function as {@link rogerstanimoto}.
 */
export const rogersTanimotoDissimilarity = rogerstanimoto;

/**
 * Russell-Rao dissimilarity of two Boolean vectors, the Wolfram `RussellRaoDissimilarity`;
 * the same function as {@link russellrao}.
 */
export const russellRaoDissimilarity = russellrao;
