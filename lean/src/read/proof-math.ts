import { escapeMathML, toMathMLSymbol } from '@danielsimonjr/mathts-expression';
import { notation, texSymbols } from './notation.js';
import { leanText } from './text.js';

type Format = 'latex' | 'mathml';

/** Keep source names, tactics and prose literal, even when they resemble math or markup. */
export function proofText(value: string, format: Format): string {
  // In default TeX text fonts a tactic's branch marker | prints as an em dash.
  return leanText(value, format, true);
}

// Match a qualified name as one token so Nat.succ and User.Nat keep their spelling.
// No token is evaluated or passed through a parser for another language.
const tokens = /[\p{L}_][\p{L}\p{M}\p{N}_'.]*|\d+(?:\.\d+)?|=>| +|./gsu;
const domains = new Set(['ℕ', 'ℤ', 'ℚ', 'ℝ']);
const operators = new Map([
  ['⊢', '\\vdash'],
  ['↦', '\\mapsto'],
  ['⟨', '\\langle'],
  ['⟩', '\\rangle'],
  ['×', '\\times'],
  ['^', '\\text{\\textasciicircum{}}'],
  ['%', '\\%'],
]);

/**
 * Typeset one pretty-printed Lean statement or goal line. These tokens have
 * no type data, so keep slash and caret infix and never infer a fraction or
 * the semantics of subtraction. Show unfamiliar syntax verbatim.
 */
export function proofMath(value: string, format: Format): string {
  if (!value || value === 'no goals' || value.startsWith('case ')) return proofText(value, format);
  const xml = format === 'mathml';
  const parts: string[] = [];
  let previousAtom = false;
  let spaced = false;
  for (const [source] of value.matchAll(tokens)) {
    const token = source === 'fun' ? 'λ' : source === '=>' ? '↦' : source;
    if (token.startsWith(' ')) {
      spaced = true;
      continue;
    }
    let atom = true;
    let fragment: string;
    const domain = notation.get(token) ?? token;
    if (domains.has(domain)) {
      fragment = xml ? toMathMLSymbol(domain) : texSymbols.get(domain)!;
    } else if (/^\d/.test(token)) {
      // Keep leading zeroes and arbitrarily precise printed numerals.
      fragment = xml ? '<mn>' + token + '</mn>' : token;
    } else if (/^[a-zA-Z]$/.test(token)) {
      fragment = xml ? toMathMLSymbol(token) : token;
    } else if (token !== 'λ' && /^[\p{L}_]/u.test(token)) {
      // Mapping names such as "alpha" to Greek or "_" to a subscript would
      // conflate distinct Lean identifiers.
      fragment = xml ? '<mi>' + escapeMathML(token) + '</mi>' : leanText(token, format);
    } else {
      const tex =
        operators.get(token) ??
        texSymbols.get(token) ??
        ('()[],:;=<>+-*/|'.includes(token) ? token : undefined);
      if (tex === undefined) return proofText(value, format);
      fragment = xml ? '<mo>' + escapeMathML(token) + '</mo>' : tex;
      atom = false;
    }
    // Math-mode white space disappears. Keep adjacent arguments distinct.
    if (spaced && previousAtom && atom) parts.push(xml ? '<mspace width="0.167em"/>' : '\\,');
    parts.push(fragment);
    previousAtom = atom;
    spaced = false;
  }
  return parts.join(xml ? '' : ' ');
}
