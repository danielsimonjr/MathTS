import { describe, it, expect } from 'vitest';
import { CenteredInterval, centeredInterval, interval, Interval } from '../../../src/index.js';

describe('interval arithmetic', () => {
  it('reserves an extra outward step for engine library operations', () => {
    for (const [box, value] of [
      [interval(1, 1).exp(), Math.E],
      [interval(2, 2).log(), Math.LN2],
      [interval(2, 2).pow(3), 8],
      [interval(-2, -2).pow(2), 4],
    ] as const) {
      expect(box.lo).toBeLessThan(value - Math.abs(value) * Number.EPSILON);
      expect(box.hi).toBeGreaterThan(value + Math.abs(value) * Number.EPSILON);
    }
  });
  it('uses direct negative powers on intervals that exclude zero', () => {
    expect(interval(-2, -1).pow(-3).contains(-1)).toBe(true);
    expect(interval(-2, -1).pow(-3).contains(-0.125)).toBe(true);
    expect(interval(-2, -1).pow(-2).contains(0.25)).toBe(true);
    expect(interval(-2, -1).pow(-2).contains(1)).toBe(true);
    expect(() => interval(-1, 1).pow(-2)).toThrow(/zero/);
    const overflow = interval(1e-200, 1e-200).pow(-2);
    expect(overflow.lo).toBeGreaterThan(1e308);
    expect(overflow.hi).toBe(Infinity);
    expect(interval(-1e-200, -1e-200).pow(-3).lo).toBe(-Infinity);
  });
  it('add [1,2]+[3,4] = [4,6]', () => {
    const r = interval(1, 2).add(interval(3, 4));
    expect(r.lo).toBeCloseTo(4, 10);
    expect(r.hi).toBeCloseTo(6, 10);
    expect(r.lo).toBeLessThanOrEqual(4); // outward rounded
    expect(r.hi).toBeGreaterThanOrEqual(6);
  });
  it('mul mixed signs [-1,2]*[2,3] = [-3,6]', () => {
    const r = interval(-1, 2).mul(interval(2, 3));
    expect(r.lo).toBeCloseTo(-3, 10);
    expect(r.hi).toBeCloseTo(6, 10);
  });
  it('sqrt([1,4]) = [1,2]', () => {
    const r = interval(1, 4).sqrt();
    expect(r.lo).toBeCloseTo(1, 10);
    expect(r.hi).toBeCloseTo(2, 10);
  });
  it('div by an interval containing 0 throws', () => {
    expect(() => interval(1, 2).div(interval(-1, 1))).toThrow();
  });
  it('contains + width + mid', () => {
    const a = interval(2, 6);
    expect(a.contains(4)).toBe(true);
    expect(a.contains(7)).toBe(false);
    expect(a.width()).toBeCloseTo(4, 10);
    expect(a.mid()).toBeCloseTo(4, 10);
  });
  it('containment: true product of interior points is inside', () => {
    const r = interval(1, 2).mul(interval(3, 4)); // [3,8]
    expect(r.lo).toBeLessThanOrEqual(1.4 * 3.1);
    expect(r.hi).toBeGreaterThanOrEqual(1.9 * 3.9);
  });
});

/** An exact rational number; the denominator is positive. */
type Rational = readonly [numerator: bigint, denominator: bigint];

/** The exact value of a finite double. */
function exact(x: number): Rational {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const bits = view.getBigUint64(0);
  const biased = Number((bits >> 52n) & 2047n);
  const fraction = bits & ((1n << 52n) - 1n);
  const magnitude = biased === 0 ? fraction : fraction | (1n << 52n);
  const signed = bits >> 63n === 1n ? -magnitude : magnitude;
  const exponent = (biased === 0 ? 1 : biased) - 1075;
  return exponent >= 0 ? [signed << BigInt(exponent), 1n] : [signed, 1n << BigInt(-exponent)];
}

const atMost = (a: Rational, b: Rational): boolean => a[0] * b[1] <= b[0] * a[1];

/** Whether the interval contains the exact value. An infinite endpoint is a bound only outward. */
function encloses(iv: Interval, value: Rational): boolean {
  const above = iv.lo === -Infinity || (iv.lo !== Infinity && atMost(exact(iv.lo), value));
  const below = iv.hi === Infinity || (iv.hi !== -Infinity && atMost(value, exact(iv.hi)));
  return above && below;
}

/** The value times a power of ten. */
const tenTo = (exponent: number, factor = 1n): Rational =>
  exponent >= 0 ? [factor * 10n ** BigInt(exponent), 1n] : [factor, 10n ** BigInt(-exponent)];

describe('interval enclosure when an endpoint overflows (#3025)', () => {
  const point = (x: number): Interval => interval(x, x);

  it.each<[string, () => Interval, Rational]>([
    ['1e308 + 1e308', () => point(1e308).add(point(1e308)), tenTo(308, 2n)],
    ['-1e308 - 1e308', () => point(-1e308).sub(point(1e308)), tenTo(308, -2n)],
    ['-1e200 * 1e200', () => point(-1e200).mul(point(1e200)), tenTo(400, -1n)],
    ['1 / 5e-324', () => point(1).div(point(5e-324)), [1n << 1074n, 1n]],
    ['[1e200, 2e200] ^ 2', () => interval(1e200, 2e200).pow(2), tenTo(400, 2n)],
    ['(-1e200) ^ 3', () => point(-1e200).pow(3), tenTo(600, -1n)],
    ['1e200 ^ -2', () => point(1e200).pow(-2), tenTo(-400)],
    // exp(710) is about 2.2e308.
    ['exp(710)', () => point(710).exp(), tenTo(307, 22n)],
  ])('%s', (_label, compute, value) => {
    // 1e308 and 1e200 are not exact doubles, so the value is only near the exact result. All
    // values here are far from a finite endpoint.
    expect(encloses(compute(), value)).toBe(true);
  });

  it('keeps a finite endpoint next to the overflow', () => {
    const sum = point(1e308).add(point(1e308));
    expect(sum.lo).toBeGreaterThan(1.7976931348623e308);
    expect(sum.lo).toBeLessThanOrEqual(Number.MAX_VALUE);
    expect(sum.hi).toBe(Infinity);
  });

  it('computes with an unbounded side', () => {
    const product = interval(0, 1).mul(interval(0, Infinity));
    expect(product.contains(0)).toBe(true);
    expect(product.hi).toBe(Infinity);
    const quotient = interval(1, Infinity).div(interval(2, Infinity));
    expect(quotient.contains(1e-300)).toBe(true);
    expect(quotient.contains(1e300)).toBe(true);
    const all = interval(-Infinity, Infinity);
    for (const r of [all.add(all), all.sub(all), all.mul(all), all.neg()]) {
      expect([r.lo, r.hi]).toEqual([-Infinity, Infinity]);
    }
  });

  it('gives a finite midpoint when lo + hi overflows', () => {
    expect(interval(1e308, 1.5e308).mid()).toBeCloseTo(1.25e308, -295);
  });

  it('contains the exact result for normal, huge, subnormal and mixed operands', () => {
    let state = 3025;
    const random = (): number => {
      state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
      return state / 0x80000000;
    };
    const huge = (): number => (random() - 0.5) * 1.7e308;
    const tiny = (): number => (random() - 0.5) * 10 ** (-300 - random() * 22);
    const kinds: Record<string, () => number> = {
      normal: () => (random() - 0.5) * 10 ** (random() * 6 - 3),
      huge,
      tiny,
      mixed: () => (random() < 0.5 ? huge() : tiny()),
    };
    const operations = {
      add: ([a, b]: Rational, [c, d]: Rational): Rational => [a * d + c * b, b * d],
      sub: ([a, b]: Rational, [c, d]: Rational): Rational => [a * d - c * b, b * d],
      mul: ([a, b]: Rational, [c, d]: Rational): Rational => [a * c, b * d],
      div: ([a, b]: Rational, [c, d]: Rational): Rational =>
        c < 0n ? [-a * d, -b * c] : [a * d, b * c],
    };
    const lost: string[] = [];
    let overflows = 0;
    for (const [kind, draw] of Object.entries(kinds)) {
      for (const name of ['add', 'sub', 'mul', 'div'] as const) {
        for (let i = 0; i < 500; i++) {
          const x = draw();
          const y = draw();
          if (name === 'div' && y === 0) continue;
          const result = point(x)[name](point(y));
          if (result.hi === Infinity || result.lo === -Infinity) overflows++;
          if (!encloses(result, operations[name](exact(x), exact(y)))) {
            lost.push(`${kind}: ${x} ${name} ${y}`);
          }
        }
      }
    }
    expect(lost.slice(0, 5)).toEqual([]);
    expect(overflows).toBeGreaterThan(500);
  });
});

describe('CenteredInterval enclosure (#3025)', () => {
  it.each([
    [-1e-20, 1],
    [-1, 1e-20],
    [-5e-324, 1],
    [1e-20, 3],
    [-1.7e308, 1.7e308],
  ])('fromInterval keeps [%d, %d]', (lo, hi) => {
    const centered = CenteredInterval.fromInterval(interval(lo, hi));
    expect(centered.contains(lo)).toBe(true);
    expect(centered.contains(hi)).toBe(true);
    // The set [center - radius, center + radius] itself, without the widening of `lo` and `hi`.
    const [c, cd] = exact(centered.center);
    const [r, rd] = exact(centered.radius);
    expect(atMost([c * rd - r * cd, cd * rd], exact(lo))).toBe(true);
    expect(atMost(exact(hi), [c * rd + r * cd, cd * rd])).toBe(true);
  });

  it('keeps an exact radius', () => {
    expect(CenteredInterval.fromInterval(interval(1, 3)).radius).toBe(1);
  });

  it('refuses an operation that overflows, because one side has no bound', () => {
    expect(() => centeredInterval(1e308).add(centeredInterval(1e308))).toThrow(RangeError);
  });
});
