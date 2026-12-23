import { expect } from 'vitest';

/** Reads a number that the reference JSON may hold as `"NaN"`, `"Infinity"` or `"-Infinity"`. */
export function num(v: number | string): number {
  return Number(v);
}

/** Asserts `|actual - expected| <= rel * |expected| + abs`, with a label in the failure text. */
export function relClose(
  actual: number,
  expectedRaw: number | string,
  rel: number,
  label: string,
  abs = 0
): void {
  const expected = num(expectedRaw);
  if (!Number.isFinite(expected)) {
    expect(actual, label).toBe(expected);
    return;
  }
  const error = Math.abs(actual - expected);
  if (!(error <= rel * Math.abs(expected) + abs)) {
    expect.fail(
      `${label}: got ${actual}, expected ${expected} (relative error ${error / Math.abs(expected)})`
    );
  }
}
