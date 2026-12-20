/**
 * Throws for every own key of `obj` that is not in `allowed`. An unknown key was ignored (#940,
 * #1600). The message names every unknown key: one key reads `unknown option "k"; ...`, several
 * read `unknown options "a", "b"; ...`.
 *
 * @param name - The function name for the message.
 * @param obj - The options object.
 * @param allowed - The keys that the function reads.
 * @param ErrorType - The error class to throw. `TypeError` by default; the symbolic-regression
 *   entry points throw `RangeError`, like their other argument checks.
 */
export function _onlyKeys(
  name: string,
  obj: object,
  allowed: readonly string[],
  ErrorType: ErrorConstructor = TypeError
): void {
  const unknown = Object.keys(obj).filter((key) => !allowed.includes(key));
  if (unknown.length === 0) return;
  const noun = unknown.length === 1 ? 'option' : 'options';
  const list = unknown.map((key) => `"${key}"`).join(', ');
  throw new ErrorType(`${name}: unknown ${noun} ${list}; the options are ${allowed.join(', ')}`);
}
