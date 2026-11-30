/**
 * Thin compat adapters so `create(all)` matches mathjs 15.3.0 error shapes and block results
 * without changing the critical typed libraries (#G12 adversarial F1–F3).
 */

/**
 * True when a string expression is a multi-statement block (newline or top-level `;`).
 * Matrix row separators (`[1,2;3,4]`) use `;` inside brackets and must not trigger wrapping.
 */
export function isMultiStatementExpression(expr: string): boolean {
  if (expr.includes('\n')) return true;
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === ';' && depth === 0) return true;
  }
  return false;
}

/**
 * Wrap a native compiler block result as the instance `ResultSet`.
 *
 * G01 (#1731) will return `ResultSet` from `compileBlockNode` when
 * `compatBlockResultSet` is set; this adapter is the same contract from the
 * evaluate wrapper so either path is a no-op once the compiler already produced
 * a ResultSet. Native typed `evaluate` is unchanged (still unwraps a single
 * visible value and returns a plain array for several).
 *
 * A newline block is a plain array of visible values. A semicolon block with
 * one visible statement is that value (number, matrix, …), not an array, so
 * it is wrapped as `new ResultSet([value])` to match mathjs `evaluate('1; 2')`.
 */
export function wrapBlockArrayAsResultSet(
  value: unknown,
  expr: string,
  ResultSetCtor: new (entries?: unknown[]) => unknown
): unknown {
  if (!isMultiStatementExpression(expr)) return value;
  if (value === undefined || value === null) return value;
  const ctor = (value as { constructor?: { prototype?: { isResultSet?: boolean } } }).constructor;
  if (ctor?.prototype?.isResultSet === true) return value;
  if (Array.isArray(value)) return new ResultSetCtor(value);
  return new ResultSetCtor([value]);
}
