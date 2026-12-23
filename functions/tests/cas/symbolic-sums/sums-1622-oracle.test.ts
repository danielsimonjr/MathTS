/**
 * #1622: Z-transforms, generating functions and symbolic sums against mpmath
 * (`sums-1622-ref.py`). Every text is evaluated at sample points and compared with the sum that
 * defines it.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  callByName,
  checkCase,
  titleOf,
  type ReferenceCase,
} from '../integral-transforms/reference-cases.js';

interface NumericCase {
  fn: string;
  args: unknown[];
  value: number;
}

const reference = JSON.parse(
  readFileSync(new URL('./sums-1622-ref.json', import.meta.url), 'utf8')
) as { versions: Record<string, string>; cases: ReferenceCase[]; numeric: NumericCase[] };

describe('#1622 symbolic sums against mpmath', () => {
  it('pins the reference engine', () => {
    expect(reference.versions.mpmath).toMatch(/^1\.3/);
  });

  it.each(reference.cases.map((c) => [titleOf(c), c] as const))('%s', (_title, c) => {
    checkCase(c);
  });

  it.each(reference.numeric.map((c) => [titleOf(c), c] as const))(
    '%s',
    (_title, { fn, args, value }) => {
      const got = callByName(fn, args) as number;
      expect(Math.abs(got - value) / Math.abs(value)).toBeLessThan(1e-10);
    }
  );
});
