/**
 * #1622: symbolic integral transforms against mpmath and SymPy (`transforms-1622-ref.py`). Every
 * text is evaluated at sample points and compared with the integral that defines it.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { checkCase, titleOf, type ReferenceCase } from './reference-cases.js';

const reference = JSON.parse(
  readFileSync(new URL('./transforms-1622-ref.json', import.meta.url), 'utf8')
) as { versions: Record<string, string>; cases: ReferenceCase[] };

describe('#1622 integral transforms against mpmath and SymPy', () => {
  it('pins the reference engines', () => {
    expect(reference.versions.sympy).toBe('1.14.0');
    expect(reference.versions.mpmath).toMatch(/^1\.3/);
  });

  it.each(reference.cases.map((c) => [titleOf(c), c] as const))('%s', (_title, c) => {
    checkCase(c);
  });
});
