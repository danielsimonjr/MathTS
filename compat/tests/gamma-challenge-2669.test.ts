/**
 * #2669 slice 1 challenge: Complex gamma of the compat instance against the pinned mathjs 15.3.0.
 * These cases fail on the slice 1 branch (findings F1 and F2 in
 * `compat/docs/baseline/1855-wp7-2669-s1-challenge.md`).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../src/index.js';

function render(value: unknown): string {
  const ctor = value !== null && typeof value === 'object' ? value.constructor.name : typeof value;
  return `${String(value)}|${ctor}`;
}

describe('gamma of Complex matches mathjs 15.3.0 (#2669 challenge)', () => {
  const oracle = mathjs.create(mathjs.all);
  const compat = create(all);
  it('F1: negative real Complex with im = 0 (reflection path)', () => {
    expect(render(compat.gamma(compat.complex(-3.3, 0)))).toBe(
      render(oracle.gamma(oracle.complex(-3.3, 0)))
    );
  });
  it('F2: Complex with im != 0', () => {
    for (const [re, im] of [
      [0.3, 0.2],
      [-2, 1],
      [0.4, -0.7],
    ]) {
      expect(render(compat.gamma(compat.complex(re, im))), `${re},${im}`).toBe(
        render(oracle.gamma(oracle.complex(re, im)))
      );
    }
  });
});
