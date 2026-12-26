import {
  addLaurent,
  laurent,
  multiplyLaurent,
  subtractLaurent,
  type LaurentPolynomial,
} from '@danielsimonjr/mathts-algebra';
import { checkWord } from './diagram.js';

/** Garside normal form of a braid, separating powers of the half twist from simple factors. */
export interface GarsideForm {
  power: number;
  /** Positive simple factors, tabulating one-based top labels at the bottom from left to right. */
  factors: number[][];
}

function swap(x: number[], i: number, j: number): void {
  [x[i], x[j]] = [x[j], x[i]];
}

/**
 * Classical left normal form Δ^power followed by a left-weighted sequence of permutation braids.
 * @example garsideNormalForm(3,[1,2,1]) // {power:1,factors:[]}
 */
export function garsideNormalForm(strands: number, word: readonly number[]): GarsideForm {
  checkWord(strands, word);
  if (strands > 32 || word.length > 512)
    throw new RangeError('Garside limit is 32 strands and 512 letters');
  const identity = Array.from({ length: strands }, (_, i) => i + 1);
  const delta = identity.slice().reverse();
  const factors: number[][] = [];
  let power = 0;
  // σ⁻¹ = (σ⁻¹Δ)Δ⁻¹. Move every Δ⁻¹ left, conjugating all crossed factors.
  for (let k = word.length - 1; k >= 0; k--) {
    const g = word[k];
    if (g < 0) power--;
    let i = Math.abs(g) - 1;
    if (power % 2) i = strands - 2 - i;
    const factor = identity.slice();
    swap(factor, i, i + 1);
    if (g < 0) factor.reverse();
    if (factor.some((x, j) => x !== j + 1)) factors.push(factor);
  }
  factors.reverse();
  // A letter can move left when it starts the right factor and its addition
  // preserves simplicity on the left. A transfer may disturb the preceding pair.
  let budget = 2_000_000;
  for (let k = 0; k + 1 < factors.length;) {
    const left = factors[k],
      right = factors[k + 1];
    const position: number[] = [];
    right.forEach((x, j) => {
      position[x - 1] = j;
    });
    const i = position.findIndex((p, j) => p > position[j + 1] && left[j] < left[j + 1]);
    if (i < 0) {
      k++;
      continue;
    }
    if (--budget < 0) throw new RangeError('Garside transfer limit exceeded');
    swap(left, i, i + 1);
    swap(right, position[i], position[i + 1]);
    if (right.every((x, j) => x === j + 1)) factors.splice(k + 1, 1);
    k = Math.max(0, k - 1);
  }
  let first = 0;
  while (first < factors.length && factors[first].every((x, j) => x === delta[j])) first++;
  return { power: power + first, factors: factors.slice(first) };
}

/**
 * Decide equality in the specified braid group via classical Garside normal forms.
 * @example braidEqual(3,[1,2,1],[2,1,2]) // true
 */
export function braidEqual(
  strands: number,
  left: readonly number[],
  right: readonly number[]
): boolean {
  const a = garsideNormalForm(strands, left),
    b = garsideNormalForm(strands, right);
  return (
    a.power === b.power &&
    a.factors.length === b.factors.length &&
    a.factors.every((x, i) => x.every((v, j) => v === b.factors[i][j]))
  );
}

/**
 * Reduced Burau representation in the quotient by the constant column, with Laurent variable t.
 * @example reducedBurau(2,[1])[0][0].terms[0][1].numerator // -1n
 */
export function reducedBurau(strands: number, word: readonly number[]): LaurentPolynomial[][] {
  checkWord(strands, word);
  if (strands > 16 || word.length > 128)
    throw new RangeError('Burau limit is 16 strands and 128 letters');
  const one = laurent(['t'], [[[0], 1n]]),
    zero = laurent(['t'], []);
  const t = laurent(['t'], [[[1], 1n]]),
    inverse = laurent(['t'], [[[-1], 1n]]);
  const matrix = Array.from({ length: strands }, (_, i) =>
    Array.from({ length: strands }, (_, j) => (i === j ? one : zero))
  );
  for (const g of word) {
    const i = Math.abs(g) - 1;
    for (const row of matrix) {
      const sum = addLaurent(row[i], row[i + 1]);
      if (g > 0) {
        row[i + 1] = multiplyLaurent(t, row[i]);
        row[i] = subtractLaurent(sum, row[i + 1]);
      } else {
        row[i] = multiplyLaurent(inverse, row[i + 1]);
        row[i + 1] = subtractLaurent(sum, row[i]);
      }
    }
  }
  const last = matrix.pop()!;
  return matrix.map((row) => row.slice(0, -1).map((x, i) => subtractLaurent(x, last[i])));
}
