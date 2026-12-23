import { expect } from 'vitest';

/** A number of a JSON oracle file: JSON has no NaN and no infinities. */
export type OracleNumber = number | string;

/** Read an oracle number. */
export const read = (v: OracleNumber): number => Number(v);

/** Compare with an oracle value at a relative tolerance (absolute below 1). */
export function expectNear(
  actual: unknown,
  wanted: OracleNumber,
  relative: number,
  label = '',
  floor = 0
): void {
  const expected = read(wanted);
  if (typeof actual !== 'number') throw new TypeError(`${label}: not a number`);
  if (!Number.isFinite(expected)) {
    expect(actual, label).toBe(expected);
    return;
  }
  const error = Math.abs(actual - expected);
  const allowed = Math.max(floor, relative * Math.abs(expected));
  expect(error <= allowed, `${label}: ${actual} != ${expected} (error ${error})`).toBe(true);
}

/** Compare arrays (of any depth) element by element. */
export function expectAllNear(
  actual: unknown,
  wanted: unknown,
  relative: number,
  label = '',
  floor = 0
): void {
  if (!Array.isArray(wanted)) {
    expectNear(actual, wanted as OracleNumber, relative, label, floor);
    return;
  }
  if (!Array.isArray(actual)) throw new TypeError(`${label}: not an array`);
  expect(actual.length, `${label}: length`).toBe(wanted.length);
  wanted.forEach((w, i) => expectAllNear(actual[i], w, relative, `${label}[${i}]`, floor));
}

/**
 * Pass an argument that the declared type of a function rejects. JavaScript callers can do this, so
 * the tests check the run-time error; this is the only cast for it.
 */
export const wrongType = (value: unknown): never => value as never;

/** Mean of a sample. */
export const meanOf = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

/** Kolmogorov-Smirnov distance between a sample and a continuous distribution function. */
export function ksDistance(sample: readonly number[], cdf: (x: number) => number): number {
  const sorted = [...sample].sort((a, b) => a - b);
  return sorted.reduce((d, x, i) => {
    const f = cdf(x);
    return Math.max(d, f - i / sorted.length, (i + 1) / sorted.length - f);
  }, 0);
}

/** Bound that the distance of `n` draws exceeds with probability 1e-6 (Kolmogorov limit law). */
export const ksBound = (n: number): number => Math.sqrt(-Math.log(1e-6 / 2) / 2 / n);

/** Small deterministic uniform generator for the `sampleWith` methods. */
export function uniformStream(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
