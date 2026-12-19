import { describe, it, expect } from 'vitest';
import * as functions from '@danielsimonjr/mathts-functions';
import * as statistics from '@danielsimonjr/mathts-statistics';

describe('statistics ownership', () => {
  it('re-exports each standalone implementation through functions', () => {
    for (const [name, implementation] of Object.entries(statistics)) {
      expect(functions[name as keyof typeof functions], name).toBe(implementation);
    }
  });
});
