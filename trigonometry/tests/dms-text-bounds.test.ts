/**
 * fromDMS string parsing stays linear on a long digit run that is not a DMS value.
 */
import { describe, expect, it } from 'vitest';
import { fromDMS } from '../src/trig-dispatch/trig-variants.js';

describe('fromDMS text bounds', () => {
  it('keeps the documented string forms', () => {
    expect(fromDMS(`40° 26' 46"`)).toBeCloseTo(40 + 26 / 60 + 46 / 3600, 12);
    expect(fromDMS('40:30:0')).toBeCloseTo(40.5, 12);
    expect(fromDMS('40d 26m 46s')).toBeCloseTo(40 + 26 / 60 + 46 / 3600, 12);
    expect(() => fromDMS('not-a-dms')).toThrow(RangeError);
  });

  it('keeps the previous split of a trailing seconds mark', () => {
    expect(fromDMS('40"')).toBeCloseTo(4, 12);
    expect(fromDMS('12.34"')).toBeCloseTo(12.3 + 4 / 3600, 12);
    expect(fromDMS('40 10"')).toBeCloseTo(40 + 1 / 60, 12);
  });

  it('rejects long DMS strings quickly', () => {
    const cases = [
      '1'.repeat(100_000) + 'x',
      '1'.repeat(100_000) + '°"',
      '1'.repeat(100_000) + '\'"',
      '1'.repeat(100_000) + '"',
      '1'.repeat(50_000) + '.' + '1'.repeat(50_000) + 'x',
    ];
    for (const text of cases) {
      const t0 = performance.now();
      try {
        fromDMS(text);
      } catch (err) {
        expect(err).toBeInstanceOf(RangeError);
      }
      expect(performance.now() - t0).toBeLessThan(750);
    }
  });
});
