/**
 * The worksheet syntax and the default scope of `evaluate` against reference values (#1711).
 *
 * Mathcad Prime does not run here. `worksheet-ref.py` writes `worksheet-ref.json` with NumPy and
 * plain Python programs as stand-ins; the file records their versions.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createWorksheet, evaluate } from '../../src/index.js';

type Expected = number | { re: number; im: number } | Expected[];
const ref = JSON.parse(readFileSync(new URL('./worksheet-ref.json', import.meta.url), 'utf8')) as {
  cases: { row: number; text: string; expected: Expected }[];
  evaluate: { text: string; expected: Expected }[];
};

function expectClose(actual: unknown, expected: Expected): void {
  if (Array.isArray(expected)) {
    expect(actual).toHaveLength(expected.length);
    expected.forEach((item, i) => expectClose((actual as unknown[])[i], item));
  } else if (typeof expected === 'object') {
    const { re, im } = actual as { re: number; im: number };
    expectClose(re, expected.re);
    expectClose(im, expected.im);
  } else {
    expect(typeof actual).toBe('number');
    const error = Math.abs((actual as number) - expected);
    expect(error).toBeLessThanOrEqual(1e-12 * Math.max(1, Math.abs(expected)));
  }
}

describe('worksheet syntax', () => {
  it.each(ref.cases)('row $row: $text', ({ text, expected }) => {
    expectClose(createWorksheet().evaluate(text), expected);
  });
});

describe('evaluate with the default scope (rows 2, 4)', () => {
  it.each(ref.evaluate)('$text', ({ text, expected }) => {
    expectClose(evaluate(text), expected);
  });

  it('never gives NaN for a value that is no number', () => {
    for (const text of ['sin("a")', '"a" + 1', 'sin({a: 1})', '[1, 2] + [1, 2, 3]']) {
      expect(() => evaluate(text), text).toThrow();
    }
    // The product and the power of matrices are not elementwise, so they are not guessed.
    expect(() => evaluate('[1, 2] * [3, 4]')).toThrow(TypeError);
    expect(evaluate('sin([])')).toEqual([]);
  });
});
