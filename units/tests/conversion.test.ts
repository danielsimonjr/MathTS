import { describe, expect, it } from 'vitest';
import { createTyped } from '@danielsimonjr/mathts-core/factory-substrate';
import { Unit } from '../src/index.js';
import { createTo, createToBest, createCompatToBest } from '../src/internal.js';

describe('conversion factories without a functions registry', () => {
  const typed = createTyped({});
  const to = createTo({
    typed,
    matrix: () => {
      throw Error('Unexpected matrix allocation');
    },
  });
  const native = createToBest({ typed });
  const compat = createCompatToBest({ typed });

  it('keeps the canonical quantity and checks dimensions', () => {
    const length = new Unit(2, 'm');
    expect(to(length, 'cm')).toMatchObject({ value: length.value });
    expect(() => to(length, 's')).toThrow();
  });

  it('splits string preferences and applies the compat offset only as a default', () => {
    const calls: unknown[][] = [];
    const unit = new Unit(1, 'm');
    const probe = Object.create(unit, {
      toBest: {
        value: (...args: unknown[]) => {
          calls.push(args);
          return unit;
        },
      },
    });
    native(probe, 'cm,mm');
    compat(probe, ['cm', 'mm']);
    compat(probe, 'km,m', { offset: 0.5 });
    expect(calls).toEqual([
      [['cm', 'mm'], undefined],
      [['cm', 'mm'], { offset: 1.2 }],
      [['km', 'm'], { offset: 0.5 }],
    ]);
  });
});
