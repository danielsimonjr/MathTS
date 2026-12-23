/**
 * Keeps the calls of user-defined functions out of tail position.
 *
 * @packageDocumentation
 */

/** More nested calls than the stack of any engine holds. */
const MAX_NESTED_CALLS = 1_000_000;

/**
 * Wraps the body of a user-defined function so that each nested call takes a stack frame.
 *
 * JavaScriptCore (Safari, Bun) reuses the frame of a call in tail position, so `f(x) = f(x)` ran
 * forever there. The `finally` block takes the call out of tail position: an endless recursion
 * overflows the stack on every engine.
 * @param body the compiled body of the function
 * @returns a function with the same arguments and result
 */
export function withStackFrame<Args extends unknown[], Result>(
  body: (...args: Args) => Result
): (...args: Args) => Result {
  let nested = 0;
  return (...args) => {
    nested++;
    try {
      if (nested > MAX_NESTED_CALLS) throw new RangeError('Maximum call stack size exceeded');
      return body(...args);
    } finally {
      nested--;
    }
  };
}
