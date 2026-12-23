import { Complex } from '@danielsimonjr/mathts-core';
import { requireInteger } from '../special-args.js';

/** `[re, im]` of the entries of `σ_0 … σ_3`, by rows. */
const PAULI: readonly (readonly (readonly [number, number])[])[] = [
  [
    [1, 0],
    [0, 0],
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 0],
    [0, 0],
  ],
  [
    [0, 0],
    [0, -1],
    [0, 1],
    [0, 0],
  ],
  [
    [1, 0],
    [0, 0],
    [0, 0],
    [-1, 0],
  ],
];

/**
 * Pauli matrix `σ_k` (Wolfram `PauliMatrix`): `σ_1`, `σ_2` and `σ_3`, and the identity for `k = 0`.
 *
 * @param k - Index from 0 to 3
 * @returns A new 2×2 matrix of `Complex` entries
 *
 * @example
 * PauliMatrix(2) // [[0, -i], [i, 0]]
 */
export function PauliMatrix(k: number): Complex[][] {
  requireInteger('PauliMatrix', 'k', k, 0);
  if (k > 3) throw new RangeError(`PauliMatrix: k must be 0, 1, 2 or 3, got ${k}`);
  const [a, b, c, d] = PAULI[k].map(([re, im]) => new Complex(re, im));
  return [
    [a, b],
    [c, d],
  ];
}
