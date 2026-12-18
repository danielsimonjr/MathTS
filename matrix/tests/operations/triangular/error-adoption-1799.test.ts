/**
 * #1799: a singular matrix in the dense LU throws the `NumericError` of core
 * with the code `SINGULAR_MATRIX`; the message did not change.
 */
import { describe, it, expect } from 'vitest';
import { NumericError, isMathError } from '@danielsimonjr/mathts-core';
import { lu } from '../../../src/index.js';

describe('#1799 matrix lu', () => {
  it('throws a NumericError for a singular matrix', () => {
    let error: unknown;
    try {
      lu([
        [1, 2],
        [2, 4],
      ]);
    } catch (thrown) {
      error = thrown;
    }
    expect(error).toBeInstanceOf(NumericError);
    const numeric = error as NumericError;
    expect(numeric.name).toBe('NumericError');
    expect(numeric.code).toBe('SINGULAR_MATRIX');
    expect(numeric.reason).toBe('singular');
    expect(numeric.fn).toBe('lu');
    expect(numeric.message).toBe('lu: matrix is singular (zero pivot encountered)');
    expect(isMathError(numeric)).toBe(true);
  });
});
