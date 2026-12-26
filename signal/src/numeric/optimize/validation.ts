/**
 * Validate that every own enumerable key in `opts` belongs to `allowed`.
 * Throws a `TypeError` naming the unknown option key so misspelled or unsupported
 * options are never silently ignored.
 *
 * @param fnName - Caller function name included in the error message.
 * @param opts - Options object supplied by the caller.
 * @param allowed - Set of recognized option keys.
 */
export function assertKnownOptions(
  fnName: string,
  opts: object | undefined,
  allowed: ReadonlySet<string>
): void {
  if (opts === undefined) return;
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError(`${fnName}: options must be a plain object`);
  }
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${fnName}: unknown option "${key}"`);
    }
  }
}

/**
 * Assert that `fn` is callable.
 *
 * @param fnName - Caller function name.
 * @param fn - Candidate callback.
 * @param label - Parameter name for the error message.
 */
export function assertOptCallable(fnName: string, fn: unknown, label = 'f'): void {
  if (typeof fn !== 'function') {
    throw new TypeError(`${fnName}: ${label} must be a function`);
  }
}

/**
 * Assert that `x` is a finite number.
 *
 * @param fnName - Caller function name.
 * @param x - Scalar value to check.
 * @param label - Parameter name for the error message.
 * @returns The validated finite number.
 */
export function assertOptFiniteScalar(fnName: string, x: unknown, label = 'x'): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) {
    throw new TypeError(`${fnName}: ${label} must be a finite number`);
  }
  return x;
}
