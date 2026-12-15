import { describe, it, expect } from 'vitest';
// importing print pulls in the (single-line) regex module so it is measured.
import { printTemplate } from '../../../src/transform/callbacks/print.js';

describe('utils/print', () => {
  it('exports the printTemplate regex', () => {
    expect(printTemplate).toBeInstanceOf(RegExp);
    expect('hello $name world'.match(printTemplate)).toEqual(['$name']);
  });
});
