import { describe, it, expect } from 'vitest';
import { add, subtract, multiply, divide, sqrt, pow, abs, mod } from '../src/index.js';

describe('@danielsimonjr/mathts-arithmetic', () => {
  it('computes basic arithmetic', () => {
    expect(add(2, 3)).toBe(5);
    expect(subtract(5, 2)).toBe(3);
    expect(multiply(2, 3)).toBe(6);
    expect(divide(6, 2)).toBe(3);
    expect(sqrt(16)).toBe(4);
    expect(pow(2, 3)).toBe(8);
    expect(abs(-4)).toBe(4);
    expect(mod(7, 3)).toBe(1);
  });
});
