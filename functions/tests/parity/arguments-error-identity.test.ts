import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import * as core from '@danielsimonjr/mathts-core';
import * as functions from '../../src/index.js';
import { ArgumentsError as internalArgumentsError } from '@danielsimonjr/mathts-core/internal';

/**
 * #1799: `ArgumentsError` lives in core. The `functions` export and core’s internal
 * export are that one class, and the errors it builds keep the mathjs 15.3.0 text.
 */
describe('#1799 ArgumentsError single identity', () => {
  it('functions re-exports the class of core', () => {
    expect(functions.ArgumentsError).toBe(core.ArgumentsError);
    expect(internalArgumentsError).toBe(core.ArgumentsError);
  });

  it('an error built by functions is a core framework error with the mathjs text', () => {
    const error = new functions.ArgumentsError('resize', 4, 2, 3);
    // The mathjs type declarations do not list the class; the runtime export exists.
    const Oracle = (mathjs as unknown as { ArgumentsError: new (...args: unknown[]) => Error })
      .ArgumentsError;
    const theirs = new Oracle('resize', 4, 2, 3);
    expect(error).toBeInstanceOf(core.ArgumentsError);
    expect(error.message).toBe(theirs.message);
    expect(error.name).toBe('ArgumentsError');
    expect(core.isMathError(error)).toBe(true);
    expect(error.code).toBe('ARGUMENTS_COUNT');
  });
});
