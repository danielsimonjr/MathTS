/** Recursive comparison of nested numeric results with a relative/absolute tolerance. */
import { expect } from 'vitest';

export function expectClose(actual: unknown, expected: unknown, tol: number, at = 'result'): void {
  if (typeof expected === 'number') {
    if (typeof actual !== 'number') expect.fail(`${at}: expected a number, got ${typeof actual}`);
    if (Object.is(actual, expected) || actual === expected) return;
    const error = Math.abs(actual - expected);
    if (!(error <= tol * Math.max(1, Math.abs(expected)))) {
      expect.fail(`${at}: ${actual} is not ${expected} (error ${error}, tolerance ${tol})`);
    }
    return;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) expect.fail(`${at}: expected an array`);
    if (actual.length !== expected.length) {
      expect.fail(`${at}: length ${actual.length} is not ${expected.length}`);
    }
    expected.forEach((e, i) => expectClose(actual[i], e, tol, `${at}[${i}]`));
    return;
  }
  if (expected !== null && typeof expected === 'object') {
    const got = actual as Record<string, unknown>;
    for (const [k, e] of Object.entries(expected)) expectClose(got[k], e, tol, `${at}.${k}`);
    return;
  }
  expect(actual, at).toBe(expected);
}

/** One recorded call of a reference file. */
export interface RefCase {
  row: string;
  fn: string;
  args: unknown[];
  expected: unknown;
  tol?: number;
}

/** Runs recorded calls against a table of functions; every case names its table entry. */
export function runCases(cases: readonly RefCase[], table: object, tol: number): void {
  for (const c of cases) {
    const fn = (table as Record<string, (...args: unknown[]) => unknown>)[c.fn];
    if (typeof fn !== 'function') expect.fail(`no function ${c.fn}`);
    const label = `row ${c.row} ${c.fn}(…, ${JSON.stringify(c.args.slice(1))?.slice(0, 160)})`;
    // JSON has no undefined: null stands for an omitted argument.
    const args = c.args.map((a) => (a === null ? undefined : a));
    expectClose(fn(...args), c.expected, c.tol ?? tol, label);
  }
}
