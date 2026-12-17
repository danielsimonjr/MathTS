/**
 * #2005: the return-class rule is written once, in the README of the package. A source comment
 * refers to that section and does not state a rule of its own.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const HEADING = 'Return class of a matrix result';

describe('the return-class rule is written once (#2005)', () => {
  it('has its section in the README of the package', () => {
    const readme = read('../../README.md');
    expect(readme).toContain('## ' + HEADING);
    const section = readme.slice(readme.indexOf('## ' + HEADING));
    expect(section).toMatch(/returns the class of its matrix operand/);
    expect(section).toMatch(/boxed matrix operand gives a boxed matrix/);
    expect(section).toMatch(/Array operand gives an Array/);
    expect(section).toContain('### Exceptions');
  });

  it('has a comment in factory-signatures.ts that refers to the section', () => {
    const source = read('../../../arithmetic/src/factory-scope/factory-signatures.ts');
    expect(source).toContain(HEADING);
    expect(source).not.toMatch(/the result is in\s*\/\/\s*the class of `matrix\(\)`/);
  });
});
