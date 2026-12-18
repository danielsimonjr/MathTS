import { polyFromExpression, polyToString as idealPolyToString } from '../polynomial/ideal.js';
import { renderPolynomial } from '../polynomial/render.js';
import {
  PolynomialDegreeError,
  PolynomialSizeError,
  polynomialDegreeMessage,
  polynomialSizeMessage,
} from '../polynomial/size-limits.js';

/** Reserved math identifiers that are not variables */
const MATH_KEYWORDS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'atan2',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'log',
  'ln',
  'log2',
  'log10',
  'exp',
  'sqrt',
  'cbrt',
  'abs',
  'ceil',
  'floor',
  'round',
  'sign',
  'pi',
  'e',
  'i',
  'Infinity',
  'NaN',
  'true',
  'false',
  'null',
  'undefined',
]);

/**
 * Extract free variable names from an expression string.
 * Filters out known math function names and constants.
 *
 * @param expr - Expression string
 * @returns Sorted array of variable names
 *
 * @example
 * ```typescript
 * variables('x^2 + 2*y + sin(z)'); // ['x', 'y', 'z']
 * variables('pi * r^2'); // ['r']
 * ```
 */
export function variables(expr: string): string[] {
  const vars = new Set<string>();
  const regex = /[a-zA-Z_]\w*/g;
  // Blank the number literals first, so the exponent of `1e3` or `2.5E-3` is not read as the
  // name `e3` or `E`. A digit inside a name (`x2e3`) stays: the lookbehind skips it.
  const text = expr.replace(/(?<![A-Za-z_\d.])(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g, ' ');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (!MATH_KEYWORDS.has(match[0])) {
      vars.add(match[0]);
    }
  }
  return [...vars].sort();
}

/**
 * Replace each constant subexpression that has no variable in it (`sqrt(2)`, `exp(1)`, `pi`,
 * `e`) with a placeholder name, so the polynomial reader sees an opaque factor.
 *
 * Each placeholder starts with a prefix that the input does not contain. Thus no name in the
 * input, and no source text that the caller writes back, can match a placeholder.
 *
 * @returns The rewritten text, a map from each placeholder to the source text it replaced, and
 *   a pattern that matches every placeholder
 */
function abstractConstantCalls(expr: string): {
  text: string;
  atoms: Map<string, string>;
  placeholder: RegExp;
} {
  let prefix = '__k';
  while (expr.includes(prefix)) prefix += '_';
  const atoms = new Map<string, string>();
  const known = new Map<string, string>();
  const place = (source: string): string => {
    let name = known.get(source);
    if (name === undefined) {
      name = `${prefix}${atoms.size}__`;
      known.set(source, name);
      atoms.set(name, source);
    }
    return name;
  };
  let text = '';
  let i = 0;
  while (i < expr.length) {
    const word = /^[A-Za-z_]\w*/.exec(expr.slice(i));
    if (!word || (i > 0 && /[\w.]/.test(expr[i - 1]))) {
      text += expr[i++];
      continue;
    }
    const end = i + word[0].length;
    let after = end;
    while (after < expr.length && expr[after] === ' ') after++;
    if (expr[after] === '(' && MATH_KEYWORDS.has(word[0])) {
      let depth = 0;
      let close = after;
      for (; close < expr.length; close++) {
        if (expr[close] === '(') depth++;
        else if (expr[close] === ')' && --depth === 0) break;
      }
      // Whitespace next to "(", ")" or "," separates no tokens, so `sqrt(2)` and `sqrt( 2)` are
      // one atom. Other whitespace can separate two tokens (`2 e -3` is not `2e-3`), so one
      // space stays there. A quote can open a string, where each space has meaning.
      const call = expr
        .slice(i, close + 1)
        .replace(/\s+/g, ' ')
        .replace(/ ?([(),]) ?/g, '$1');
      if (close < expr.length && !/["']/.test(call) && variables(call).length === 0) {
        text += place(call);
        i = close + 1;
        continue;
      }
    } else if ((word[0] === 'pi' || word[0] === 'e') && expr[after] !== '(') {
      text += place(word[0]);
      i = end;
      continue;
    }
    text += word[0];
    i = end;
  }
  return { text, atoms, placeholder: new RegExp(`${prefix}\\d+__`, 'g') };
}

/**
 * Expand an expression string by distributing multiplication over addition.
 *
 * **Polynomials in one OR MORE variables** (integer/non-negative-integer
 * powers, no function calls, division only by numeric constants) are expanded
 * EXACTLY via `polyFromExpression` + `polyToString`, collecting like terms. The text is the
 * canonical polynomial form (see `renderPolynomial`): descending lexicographic order, the
 * first variable most significant, and no unit coefficient, as in SymPy:
 * `expand('(x+1)^3')` → `'x^3 + 3*x^2 + 3*x + 1'`;
 * `expand('(x+y)^2')` → `'x^2 + 2*x*y + y^2'`;
 * `expand('(x+y)*(x-y)')` → `'x^2 - y^2'` (the `x*y` terms cancel).
 *
 * A constant counts as one more variable of the polynomial: `pi`, `e`, and a call to a
 * mathematical function that contains no variable (`sqrt(2)`, `exp(1)`, `log(2, 10)`). The
 * constant is kept as text and sorts before the variables:
 * `expand('sqrt(2)*(x+1)')` → `'sqrt(2)*x + sqrt(2)'`;
 * `expand('(pi+x)^2')` → `'pi^2 + 2*pi*x + x^2'`.
 * Each constant adds to the size of the result as a variable does.
 *
 * A polynomial above the degree limit (1000) or with more than 10000 terms has no fallback: the
 * call throws a `RangeError` (`PolynomialDegreeError` or `PolynomialSizeError`) at once.
 * `expand('(a+b+c+d+x)^20')` has 10626 terms and throws; `expand('(a+b+c+d+x)^19')` has 8855.
 *
 * Everything else (a function call that contains a variable, such as `sin(x)`, non-integer
 * exponents, division by a variable or by a constant call) falls back to the original
 * regex-based distributor below, which does NOT collect like terms.
 *
 * @param expr - Expression string
 * @returns Expanded expression string
 *
 * @example
 * ```typescript
 * expand('(a+b)*(c+d)'); // 'a*c + a*d + b*c + b*d'
 * expand('(x+1)^3');     // 'x^3 + 3*x^2 + 3*x + 1'
 * expand('(x+y)^2');     // 'x^2 + 2*x*y + y^2'
 * ```
 */
export function expand(expr: string): string {
  const vars = variables(expr);
  if (vars.length >= 1) {
    try {
      // A constant call such as sqrt(2) or exp(1) is one opaque factor: expand it as an extra
      // variable that sorts first, then write the call back.
      const { text, atoms, placeholder } = abstractConstantCalls(expr);
      if (atoms.size > 0) {
        try {
          const names = [...atoms.keys(), ...vars];
          const out = idealPolyToString(polyFromExpression(text, names), names);
          return out.replace(placeholder, (name) => atoms.get(name) ?? name);
        } catch (error) {
          // Any other error (also a PolynomialSizeError: this is the exact reading of the input,
          // so a polynomial with too many terms has no other reading) goes to the outer catch.
          if (!(error instanceof PolynomialDegreeError)) throw error;
          // Above the degree limit with the constants as factors: read the text without them
          // below, so the degree error is thrown only for a polynomial in the variables.
        }
      }
      return idealPolyToString(polyFromExpression(expr, vars), vars);
    } catch (error) {
      // A polynomial above the degree limit has no fallback: say so, as the CAS reader does.
      if (error instanceof PolynomialDegreeError) {
        throw new PolynomialDegreeError(`expand: ${polynomialDegreeMessage()}`);
      }
      if (error instanceof PolynomialSizeError) {
        throw new PolynomialSizeError(`expand: ${polynomialSizeMessage()}`);
      }
      // Not a pure polynomial in these variables (function call, non-integer
      // exponent, division by a non-constant, ...) — fall back below.
    }
  }

  let result = expr;

  // A group is a bare "(...)": the "(" of a function call such as sin(x) opens an argument list.
  // Handle (expr)^2 => (expr)*(expr), but only when the square stays one factor of a product.
  // After a "/" the rewrite changes the value (1/(s)^2 is 1/(s*s), not (1/s)*s). Before a further
  // "^" (right-associative power) or inside a longer exponent (^23, ^2.5) it changes the value too.
  result = result.replace(
    /(?<![\w.^])\(([^()]+)\)\^2/g,
    (whole: string, inner: string, offset: number, text: string) => {
      const before = text.slice(0, offset).trimEnd();
      const after = text.slice(offset + whole.length);
      if (before.endsWith('/') || /^\s*\^/.test(after) || /^[\w.(]/.test(after)) return whole;
      return `(${inner})*(${inner})`;
    }
  );

  // Split a factor into its additive terms, treating binary subtraction as a
  // signed term: "x - 2" → ["x", "-2"] (NOT ["x - 2"]). Without this the minus
  // dangled and `x*(x-2)` distributed to "x*x - 2" instead of "x*x + x*-2".
  // A minus after an operator is a sign, not a subtraction: the sum of an earlier product holds
  // terms such as "1*-4", and a cut there leaves "1*" and "-4" (the text "1**5"). The sign of an
  // exponent ("2e-3", "2.5E+2") is part of the number literal: a cut there leaves "2e" and "-3".
  const splitTerms = (factor: string): string[] =>
    factor
      .replace(/(?<=[\w.)])\s*(?<!(?<![\w.])[\d.]+[eE])-\s*/g, ' + -')
      .split(/\s*(?<!(?<![\w.])[\d.]+[eE])\+\s*/)
      .map((t) => t.trim())
      .filter((t) => t !== '');

  // Handle (a±b)*(c±d) by distributing
  const mulPattern = /(?<![\w.^])\(([^()]+)\)\s*\*\s*\(([^()]+)\)/g;
  let match: RegExpExecArray | null;

  while ((match = mulPattern.exec(result)) !== null) {
    const before = result.slice(0, match.index).trimEnd();
    const after = result.slice(match.index + match[0].length).trimStart();
    // A product after "/" or "^", or before a power, is not a free factor: splicing a sum there
    // changes the value. Leave that product as it is and look for the next one.
    if (before.endsWith('/') || before.endsWith('^') || after.startsWith('^')) {
      mulPattern.lastIndex = match.index + 1;
      continue;
    }
    const leftTerms = splitTerms(match[1]);
    const rightTerms = splitTerms(match[2]);
    const products: string[] = [];
    for (const l of leftTerms) {
      for (const r of rightTerms) {
        products.push(l.trim() + '*' + r.trim());
      }
    }
    // The sum is one factor of its neighbours: "2*(a+b)*(c+d)", "x-(a+b)*(c+d)" and
    // "(a+b)*(c+d)/2" need the parentheses, or the sign, the divisor or the factor binds to one term.
    const sum = products.join(' + ');
    result =
      result.slice(0, match.index) +
      (before === '' && after === '' ? sum : `(${sum})`) +
      result.slice(match.index + match[0].length);
    mulPattern.lastIndex = 0;
  }

  return result;
}

/**
 * Collect like terms with respect to a variable.
 *
 * @param expr - Expression string
 * @param variable - Variable to collect terms for
 * @returns Expression with collected terms
 */
export function collect(expr: string, variable: string): string {
  // Normalize subtraction so negative terms are handled as "+ -coeff*var"
  const normalized = expr.replace(/\s*-\s*/g, ' + -');
  const terms = normalized.split(/\s*\+\s*/).filter((t) => t.trim() !== '');
  const byPower = new Map<number, number>();

  for (const term of terms) {
    const trimmed = term.trim();
    const powerRe = new RegExp('(-?\\d*\\.?\\d*)\\s*\\*?\\s*' + variable + '\\^(\\d+)');
    const linearRe = new RegExp('(-?\\d*\\.?\\d*)\\s*\\*?\\s*' + variable + '(?!\\^)(?!\\w)');
    const powerMatch = trimmed.match(powerRe);
    const linearMatch = trimmed.match(linearRe);

    if (powerMatch) {
      const coeff =
        powerMatch[1] === '' || powerMatch[1] === '+'
          ? 1
          : powerMatch[1] === '-'
            ? -1
            : parseFloat(powerMatch[1]);
      const power = parseInt(powerMatch[2], 10);
      byPower.set(power, (byPower.get(power) ?? 0) + coeff);
    } else if (linearMatch) {
      const coeff =
        linearMatch[1] === '' || linearMatch[1] === '+'
          ? 1
          : linearMatch[1] === '-'
            ? -1
            : parseFloat(linearMatch[1]);
      byPower.set(1, (byPower.get(1) ?? 0) + coeff);
    } else {
      const val = parseFloat(trimmed);
      if (!isNaN(val)) {
        byPower.set(0, (byPower.get(0) ?? 0) + val);
      } else {
        return expr;
      }
    }
  }

  return renderPolynomial(
    [...byPower].map(([power, coeff]) => ({ exps: [power], coeff: String(coeff) })),
    [variable]
  );
}
