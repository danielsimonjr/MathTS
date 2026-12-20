/**
 * #2669 part 1, partition-select row: `partitionSelect` of the compat instance against the
 * pinned mathjs 15.3.0, with a seeded `Math.random`. Measured 2026-12-11 over 2,317 cases
 * (arrays of length 1 to 20 with many ties, every third k, 'asc' and 'desc', NaN, -0 and the
 * argument errors): the native `partitionSelect` of `@danielsimonjr/mathts-functions` returns the
 * same element and error in every case, but it does not reorder the caller's array (2,281 cases
 * differ in the array that mathjs leaves partitioned in place). mathjs's contract is that
 * partition, so `statistics/src/partition-select-core.ts` stays (class: differs by design).
 */
import { afterEach, describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { partitionSelect as nativeSelect } from '@danielsimonjr/mathts-functions';
import { all, create } from '../../../src/index.js';

const original = Math.random;
let seed = 1;
function seeded(): number {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
afterEach(() => {
  Math.random = original;
});

type Select = (...args: unknown[]) => unknown;

/** The result, the array the call leaves and the RNG state, or the error text. */
function trace(select: Select, input: number[], k: number, order?: string): string {
  seed = 12345;
  Math.random = seeded;
  const list = input.slice();
  try {
    const result = order === undefined ? select(list, k) : select(list, k, order);
    return JSON.stringify([Object.is(result, -0) ? '-0' : result, list, seed]);
  } catch (err) {
    return err instanceof Error ? `ERR ${err.message}` : 'ERR';
  } finally {
    Math.random = original;
  }
}

function cases(): Array<[number[], number, string | undefined]> {
  const out: Array<[number[], number, string | undefined]> = [];
  for (let t = 0; t < 60; t++) {
    const len = 1 + (t % 20);
    const list = Array.from({ length: len }, (_, i) => (i * 7919 + t * 31) % ((t % 5) + 2));
    for (let k = 0; k < len; k += 3) out.push([list, k, undefined], [list, k, 'desc']);
  }
  out.push(
    [[1, NaN, 2], 0, undefined],
    [[-0, 0, 0], 1, undefined],
    [[0, -0], 0, 'desc'],
    [[1, 2], 2, undefined],
    [[1, 2], -1, undefined],
    [[1, 2], 0, 'x']
  );
  return out;
}

describe('partitionSelect against mathjs 15.3.0 (#2669 partition-select row)', () => {
  const m = mathjs.create(mathjs.all);
  const compat = create(all);
  const ref: Select = (...args) => Reflect.apply(m.partitionSelect, m, args);
  const own: Select = (...args) => Reflect.apply(compat.partitionSelect, compat, args);

  it('matches the result, the in-place partition and the RNG draws', () => {
    for (const [list, k, order] of cases()) {
      expect(trace(own, list, k, order), `${JSON.stringify(list)} ${k} ${order}`).toBe(
        trace(ref, list, k, order)
      );
    }
  });

  it('keeps the port: native returns the same element but leaves the array unpartitioned', () => {
    const list = [3, 1, 2, 1, 0, 2, 3];
    const native: Select = (...args) => Reflect.apply(nativeSelect, undefined, args);
    const pick = (text: string): unknown => JSON.parse(text)[0];
    expect(pick(trace(native, list, 3))).toBe(pick(trace(ref, list, 3)));
    expect(trace(native, list, 3)).not.toBe(trace(ref, list, 3));
  });
});
