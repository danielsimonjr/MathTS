/**
 * Linear scans for decimal text. The equivalent regular expressions
 * (`/0+$/`, `/((\.\d*?)(0+))($|e)/`) backtrack on a long zero run that is
 * not a suffix, or on a long fraction that does not end in zeros.
 */

/** Drop a trailing run of ASCII `'0'`. */
export function trimTrailingZeros(text: string): string {
  let end = text.length;
  while (end > 0 && text.charCodeAt(end - 1) === 48) end--;
  return end === text.length ? text : text.slice(0, end);
}

/** Drop a trailing fraction of zeros, and the radix point when nothing remains after it. */
export function trimRadixFractionZeros(text: string): string {
  let end = text.length;
  while (end > 0 && text.charCodeAt(end - 1) === 48) end--;
  if (end > 0 && text.charCodeAt(end - 1) === 46) end--;
  return end === text.length ? text : text.slice(0, end);
}

/**
 * mathjs `notation: 'auto'`: drop trailing zeros after the decimal point, and
 * drop the point when the fraction becomes empty. An exponent suffix is kept.
 */
export function stripAutoFractionZeros(str: string): string {
  // The previous pattern ended at `$` or a lowercase `e`, so an uppercase `E` stays in the text.
  const exp = str.indexOf('e');
  const cut = exp === -1 ? str.length : exp;
  const dot = str.indexOf('.');
  if (dot === -1 || dot >= cut) return str;
  let end = cut;
  while (end > dot + 1 && str.charCodeAt(end - 1) === 48) end--;
  if (end === cut) return str;
  if (end === dot + 1) end = dot;
  return str.slice(0, end) + str.slice(cut);
}
