/**
 * #1791 — a matrix of `@danielsimonjr/mathts-matrix` (the native class, which mathjs does not
 * have) on the linear algebra of a compat instance. The instance answers it on the path that the
 * function had before the mathjs linear-algebra scope (`create` keeps that path for every name
 * of `LINALG_NAMES`). The values must still be the values that mathjs 15.3.0 computes for the
 * same entries: each case runs the oracle on a mathjs Matrix (or Array) and the compat instance
 * on the native matrix of the same entries, and the two results are compared entry by entry,
 * with their scalar types, after both are read as nested Arrays. No expected value is typed by
 * hand.
 *
 * Three native paths do not give the mathjs values and are not compared here: `pinv` of a
 * native matrix (the native algorithm, which differs in the last digits), and `rotate` and
 * `rotationMatrix` with a BigNumber angle (computed at a higher precision and rounded, which
 * differs in the last digit; `rotationMatrix` returns the higher-precision digits).
 */
import { describe, expect, it } from 'vitest';
import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import { compat, oracle, render, type Lib } from './helpers/linalg-oracle-1791.js';

type Data = number[] | number[][];

interface NativeCase {
  fn: string;
  label: string;
  /** The arguments, with `matrix(data)` standing for the matrix argument. */
  args: (m: Lib, matrix: (data: Data) => unknown) => unknown[];
}

/** Reads a result as nested Arrays: a matrix of either library becomes its entries. */
function entriesOf(value: unknown): unknown {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const toArray = Reflect.get(value, 'toArray');
    if (typeof toArray === 'function') return entriesOf(Reflect.apply(toArray, value, []));
  }
  if (Array.isArray(value)) return value.map(entriesOf);
  return value;
}

function outcome(run: () => unknown): string {
  try {
    return `ok ${render(entriesOf(run()))}`;
  } catch (err) {
    return err instanceof Error ? `throw ${err.name}|${err.message}` : `throw ${String(err)}`;
  }
}

function nativeMismatches(cases: readonly NativeCase[]): string[] {
  const lines: string[] = [];
  for (const { fn, label, args } of cases) {
    const expected = outcome(() => oracle[fn](...args(oracle, (data) => oracle.matrix(data))));
    const actual = outcome(() =>
      compat[fn](...args(compat, (data) => new NativeDenseMatrix(data)))
    );
    if (expected !== actual) {
      lines.push(`${fn} ${label}\n  mathjs: ${expected}\n  compat: ${actual}`);
    }
  }
  return lines;
}

const RECT: number[][] = [
  [1, 2],
  [3, 4],
  [5, 6],
];
const SQUARE: number[][] = [
  [2, -1],
  [1, 3],
];

function nativeCases(): NativeCase[] {
  const cases: NativeCase[] = [];
  for (const [label, data] of [
    ['rectangle', RECT],
    ['square', SQUARE],
  ] as const) {
    cases.push({ fn: 'ctranspose', label, args: (_m, matrix) => [matrix(data)] });
  }
  for (let k = 0; k < 6; k++) {
    const angle = 0.3 + k * 0.41;
    const v2: number[] = [k - 2, 3 - k];
    const v3: number[] = [k - 1, 2, 4 - k];
    const axis: number[] = [1, k % 3, k === 2 ? 1 : 2];
    cases.push({
      fn: 'rotate',
      label: `2-D #${k}`,
      args: (_m, matrix) => [matrix(v2), angle],
    });
    cases.push({
      fn: 'rotate',
      label: `3-D #${k}`,
      args: (_m, matrix) => [matrix(v3), angle, matrix(axis)],
    });
    cases.push({
      fn: 'rotationMatrix',
      label: `axis #${k}`,
      args: (_m, matrix) => [angle, matrix(axis)],
    });
  }
  return cases;
}

describe('a native matrix on the compat linear algebra gets the mathjs 15.3.0 values (#1791)', () => {
  it('ctranspose, rotate and rotationMatrix with number angles', () => {
    const cases = nativeCases();
    expect(cases.length).toBeGreaterThan(15);
    expect(nativeMismatches(cases)).toEqual([]);
  });
});
