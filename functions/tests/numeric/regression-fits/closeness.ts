/** Elementwise comparison of nested numbers with a tolerance relative to each entry. */

import { expect } from 'vitest';

type Nested = number | null | readonly Nested[];

function flat(v: Nested): number[] {
  if (v === null) return [NaN];
  return typeof v === 'number' ? [v] : v.flatMap(flat);
}

/** Expect `|actual - expected| <= tol * (|expected| + floor)`; `null` stands for `NaN`. */
export function expectClose(actual: Nested, expected: Nested, tol: number, floor = 0): void {
  const a = flat(actual);
  const e = flat(expected);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => {
    if (Number.isNaN(e[i])) {
      expect(v, `entry ${i}`).toBeNaN();
      return;
    }
    const error = Math.abs(v - e[i]);
    expect(
      error <= tol * (Math.abs(e[i]) + floor),
      `entry ${i}: ${v} is not ${e[i]} (error ${error})`
    ).toBe(true);
  });
}
