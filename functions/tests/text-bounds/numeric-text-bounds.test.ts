/**
 * Long numeric text must be classified in linear time.
 */
import { describe, expect, it } from 'vitest';
import { NUMERIC_LITERAL } from '../../src/scalar/scalar-eval.js';
import { RootApproximant } from '../../../cas/src/domain/number-fields/number-field-forms.js';
import { readList } from '../../src/typed/wolfram-lists/sorting-text.js';

const BUDGET_MS = 750;

function elapsed(fn: () => void): number {
  const t0 = performance.now();
  fn();
  return performance.now() - t0;
}

describe('numeric text stays bounded on long inputs', () => {
  it('keeps the numeric-literal grammar', () => {
    expect(NUMERIC_LITERAL.test('1.')).toBe(true);
    expect(NUMERIC_LITERAL.test('.5')).toBe(true);
    expect(NUMERIC_LITERAL.test('1.2e-3')).toBe(true);
    expect(NUMERIC_LITERAL.test('1'.repeat(1000) + 'x')).toBe(false);
  });

  it('rejects a long invalid numeric literal quickly', () => {
    const text = '1'.repeat(100_000) + 'x';
    const ms = elapsed(() => {
      expect(NUMERIC_LITERAL.test(text)).toBe(false);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('rejects a long invalid RootApproximant string quickly', () => {
    const text = '1'.repeat(100_000) + 'x';
    const ms = elapsed(() => {
      expect(() => RootApproximant(text)).toThrow(TypeError);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('rejects a long invalid readList number token quickly', () => {
    const text = '1'.repeat(100_000) + 'x';
    const ms = elapsed(() => {
      expect(() => readList(text, 'Real')).toThrow();
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });
});
