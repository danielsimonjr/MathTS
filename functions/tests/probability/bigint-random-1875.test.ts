import { expect, it } from 'vitest';
import {
  matrix,
  randomInt,
  runWithConfig,
  seedProbabilityRng,
  evaluate,
} from '../../dist/index.js';

it('draws reproducible bigint integers across word boundaries', () => {
  try {
    const min = -(1n << 100n);
    const width = (1n << 80n) + 1n;
    const draw = () => Array.from({ length: 40 }, () => randomInt(min, min + width) as bigint);
    seedProbabilityRng('native bigint');
    const values = draw();
    seedProbabilityRng('native bigint');
    expect(draw()).toEqual(values);
    expect(values.every((n) => typeof n === 'bigint' && n >= min && n < min + width)).toBe(true);
    expect(new Set(values.map((n) => n & 255n)).size).toBeGreaterThan(1);
    expect(randomInt(min, min + 1n)).toBe(min);
    expect(() => randomInt(0n)).toThrow();
    expect(() => randomInt(3n, -3n)).toThrow();
    expect(randomInt([2n], 1n)).toEqual([0n, 0n]);
    expect(randomInt(matrix([2n]), -2n, -1n)).toEqual(matrix([-2n, -2n]));
    runWithConfig({ number: 'bigint' }, () => expect(evaluate('randomInt(1)')).toBe(0n));
  } finally {
    seedProbabilityRng(null);
  }
});
