/**
 * mathjs 15.3.0 parse quirks that differ from the native expression lexer (#1786).
 */

/** Bare `2e` only — not `2e3`, `3e-.5`, `LOG2E`, or dot-operator `2E.*`. */
const NUMBER_THEN_E = /(?<![A-Za-z_])(\d)([eE])(?![+-]?\d)(?!\.)(?![+-])/g;

/** Implicit multiply before mathjs dot operators (`2E.*3` → `2*E.*3`). */
const NUMBER_THEN_E_DOT_OP = /(?<![A-Za-z_])(\d)([eE])(?=\.\*|\.\^|\.\/)/g;

/** Scientific notation must not be followed by a fractional mantissa (`3e.5`). */
const INVALID_EXPONENT_DOT = /\d[eE][+-]?\.\d/;

/** mathjs constant names that contain a `digit+e` substring the `2e` rewrite must not touch. */
const DIGIT_E_CONSTANTS = ['LOG2E', 'LOG10E'] as const;

/** Apply a transform only to expression spans outside quoted string literals. */
function transformOutsideStringLiterals(
  expr: string,
  transform: (chunk: string) => string
): string {
  let out = '';
  let i = 0;
  while (i < expr.length) {
    const quote = expr[i];
    if (quote === '"' || quote === "'") {
      out += quote;
      i++;
      while (i < expr.length) {
        const c = expr[i];
        if (c === '\\') {
          out += c;
          i++;
          if (i < expr.length) {
            out += expr[i];
            i++;
          }
          continue;
        }
        out += c;
        i++;
        if (c === quote) break;
      }
      continue;
    }
    let end = i;
    while (end < expr.length && expr[end] !== '"' && expr[end] !== "'") end++;
    out += transform(expr.slice(i, end));
    i = end;
  }
  return out;
}

function assertValidMathjsExponentSyntax(expr: string): void {
  if (INVALID_EXPONENT_DOT.test(expr)) {
    throw new SyntaxError('Digit expected, got "."');
  }
}

/** `(3).toString()` / `.toFixed()` — expression sandbox blocks primitive methods. */
const PAREN_NUMBER_TOSTRING = /\((\d+(?:\.\d+)?)\)\.toString\(\)/g;
const PAREN_NUMBER_TOFIXED = /\((\d+(?:\.\d+)?)\)\.toFixed\(\)/g;

/**
 * Rewrite `2e` → `2*e` without touching scientific `2e3` / `2e-4` / `2e+1` or invalid `3e-.5`.
 */
export function preprocessMathjsCompatParseInput(expr: string): string {
  assertValidMathjsExponentSyntax(expr);
  const guardedSlots: string[] = [];
  let guarded = expr;
  for (const name of DIGIT_E_CONSTANTS) {
    if (!guarded.includes(name)) continue;
    const slot = `\u0000mathts${guardedSlots.length}\u0000`;
    guardedSlots.push(name);
    guarded = guarded.split(name).join(slot);
  }
  let out = guarded.replace(PAREN_NUMBER_TOSTRING, (_, num) => `"${num}"`);
  out = out.replace(
    PAREN_NUMBER_TOFIXED,
    (_, num) => `format(${num}, {notation: "fixed", precision: 0})`
  );
  out = transformOutsideStringLiterals(out, (chunk) => {
    let rewritten = chunk.replace(NUMBER_THEN_E_DOT_OP, '$1*$2');
    if (!NUMBER_THEN_E.test(rewritten)) return rewritten;
    NUMBER_THEN_E.lastIndex = 0;
    return rewritten.replace(NUMBER_THEN_E, '$1*$2');
  });
  for (let i = guardedSlots.length - 1; i >= 0; i--) {
    out = out.split(`\u0000mathts${i}\u0000`).join(guardedSlots[i]!);
  }
  return out;
}
