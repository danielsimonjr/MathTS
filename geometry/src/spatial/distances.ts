/**
 * SciPy / Mathematica dissimilarity and distance metrics:
 * `BrayCurtisDistance`, `CanberraDistance`, `CorrelationDistance`, and `CosineDistance`.
 *
 * Formulas match both `scipy.spatial.distance` (1.18.1) and Wolfram Language
 * (`BrayCurtisDistance`, `CanberraDistance`, `CorrelationDistance`, `CosineDistance`).
 *
 * @packageDocumentation
 */

import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';

function validatePair(
  name: string,
  uInput: ScientificVector,
  vInput: ScientificVector
): { u: readonly number[]; v: readonly number[]; n: number } {
  if (
    uInput === null ||
    uInput === undefined ||
    typeof uInput !== 'object' ||
    vInput === null ||
    vInput === undefined ||
    typeof vInput !== 'object'
  ) {
    throw new TypeError(`${name}: expected two numeric vectors`);
  }
  const u = vectorCoordinates(name, uInput);
  const v = vectorCoordinates(name, vInput);
  if (u.length !== v.length) {
    throw new RangeError(`${name}: vectors must have equal length (${u.length} vs ${v.length})`);
  }
  if (u.length === 0) {
    throw new RangeError(`${name}: vectors must be non-empty`);
  }
  return { u, v, n: u.length };
}

/**
 * Bray–Curtis dissimilarity between two numeric vectors:
 * `sum(|u_i - v_i|) / sum(|u_i + v_i|)`.
 *
 * Matches `scipy.spatial.distance.braycurtis` and Mathematica `BrayCurtisDistance`.
 * Returns `NaN` when the denominator is zero or any component is `NaN`.
 *
 * @param u - First numeric vector.
 * @param v - Second numeric vector of equal length.
 * @returns Bray–Curtis dissimilarity.
 * @throws TypeError when inputs are not vectors.
 * @throws RangeError when vectors are empty or have different lengths.
 */
export function BrayCurtisDistance(u: ScientificVector, v: ScientificVector): number {
  const { u: a, v: b, n } = validatePair('BrayCurtisDistance', u, v);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i]!;
    const bi = b[i]!;
    if (Number.isNaN(ai) || Number.isNaN(bi)) return NaN;
    num += Math.abs(ai - bi);
    den += Math.abs(ai + bi);
  }
  return num / den;
}

/**
 * Canberra distance between two numeric vectors:
 * `sum(|u_i - v_i| / (|u_i| + |v_i|))`, with terms where `u_i = v_i = 0` contributing `0`.
 *
 * Matches `scipy.spatial.distance.canberra` and Mathematica `CanberraDistance`.
 *
 * @param u - First numeric vector.
 * @param v - Second numeric vector of equal length.
 * @returns Non-negative Canberra distance.
 * @throws TypeError when inputs are not vectors.
 * @throws RangeError when vectors are empty or have different lengths.
 */
export function CanberraDistance(u: ScientificVector, v: ScientificVector): number {
  const { u: a, v: b, n } = validatePair('CanberraDistance', u, v);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i]!;
    const bi = b[i]!;
    if (Number.isNaN(ai) || Number.isNaN(bi)) return NaN;
    const den = Math.abs(ai) + Math.abs(bi);
    if (den === 0) continue;
    sum += Math.abs(ai - bi) / den;
  }
  return sum;
}

/**
 * Correlation distance between two numeric vectors:
 * `1 - ((u - mean(u)) · (v - mean(v))) / (‖u - mean(u)‖₂ · ‖v - mean(v)‖₂)`.
 *
 * Matches `scipy.spatial.distance.correlation` and Mathematica `CorrelationDistance`.
 * Returns `NaN` if either vector is constant (zero centered norm) or contains `NaN`.
 *
 * @param u - First numeric vector.
 * @param v - Second numeric vector of equal length.
 * @returns Correlation distance in `[0, 2]`.
 * @throws TypeError when inputs are not vectors.
 * @throws RangeError when vectors are empty or have different lengths.
 */
export function CorrelationDistance(u: ScientificVector, v: ScientificVector): number {
  const { u: a, v: b, n } = validatePair('CorrelationDistance', u, v);
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i]!;
    const bi = b[i]!;
    if (Number.isNaN(ai) || Number.isNaN(bi)) return NaN;
    meanA += ai;
    meanB += bi;
  }
  meanA /= n;
  meanB /= n;

  let dot = 0;
  let normA2 = 0;
  let normB2 = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i]! - meanA;
    const db = b[i]! - meanB;
    dot += da * db;
    normA2 += da * da;
    normB2 += db * db;
  }
  const denom = Math.sqrt(normA2 * normB2);
  if (denom === 0) return NaN;
  const corr = Math.max(-1, Math.min(1, dot / denom));
  return 1 - corr;
}

/**
 * Cosine distance between two numeric vectors:
 * `1 - (u · v) / (‖u‖₂ · ‖v‖₂)`.
 *
 * Matches `scipy.spatial.distance.cosine` and Mathematica `CosineDistance`.
 * Returns `NaN` if either vector has zero norm or contains `NaN`.
 *
 * @param u - First numeric vector.
 * @param v - Second numeric vector of equal length.
 * @returns Cosine distance in `[0, 2]`.
 * @throws TypeError when inputs are not vectors.
 * @throws RangeError when vectors are empty or have different lengths.
 */
export function CosineDistance(u: ScientificVector, v: ScientificVector): number {
  const { u: a, v: b, n } = validatePair('CosineDistance', u, v);
  let dot = 0;
  let normA2 = 0;
  let normB2 = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i]!;
    const bi = b[i]!;
    if (Number.isNaN(ai) || Number.isNaN(bi)) return NaN;
    dot += ai * bi;
    normA2 += ai * ai;
    normB2 += bi * bi;
  }
  const denom = Math.sqrt(normA2 * normB2);
  if (denom === 0) return NaN;
  const cos = Math.max(-1, Math.min(1, dot / denom));
  return 1 - cos;
}
