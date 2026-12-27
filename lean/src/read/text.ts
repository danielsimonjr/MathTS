import { escapeMathML } from '@danielsimonjr/mathts-expression';

function clean(value: string): string {
  return Array.from(value, (ch) => {
    const cp = ch.codePointAt(0)!;
    return cp < 32 ||
      (cp >= 127 && cp <= 159) ||
      (cp >= 0xd800 && cp <= 0xdfff) ||
      cp === 0xfffe ||
      cp === 0xffff ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2066 && cp <= 0x2069)
      ? '�'
      : ch;
  }).join('');
}

function texText(value: string): string {
  return value.replace(/[\\{}#$%&_~^<>]/g, (c) => {
    if (c === '<') return '\\textless{}';
    if (c === '>') return '\\textgreater{}';
    if (c === '\\') return '\\textbackslash{}';
    if (c === '~') return '\\textasciitilde{}';
    if (c === '^') return '\\textasciicircum{}';
    return '\\' + c;
  });
}

/** Escape untrusted Lean names and source text for use as literal text in each layout. */
export function leanText(
  value: string,
  format: 'markdown' | 'latex' | 'mathml',
  code = false
): string {
  const s = clean(value);
  if (format === 'mathml') return '<mtext>' + escapeMathML(s) + '</mtext>';
  if (format === 'latex') return (code ? '\\texttt{' : '\\text{') + texText(s) + '}';
  return escapeMathML(s).replace(/[\\`*_[\]{}()#+!|~$^>-]/g, '\\$&');
}
