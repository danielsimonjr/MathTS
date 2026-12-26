/**
 * Oracle tests for chunk planning: chunkFloat64Array vs chunkArray must stay
 * bit-identical to independent reference planners (pinned before planChunks merge).
 */

import { describe, it, expect } from 'vitest';
import {
  calculateOptimalChunks,
  chunkArray,
  chunkFloat64Array,
  partitionRange,
  type ChunkInfo,
  type ChunkOptions,
} from '../../src/strategies/chunk.js';

const DEFAULT_MIN = 1000;
const DEFAULT_MAX = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;

function refCalculateOptimalChunks(totalElements: number, options: ChunkOptions = {}): number {
  const minChunkSize = options.minChunkSize ?? DEFAULT_MIN;
  const maxChunks = options.maxChunks ?? DEFAULT_MAX;
  const targetChunkSize = options.targetChunkSize ?? 0;

  if (totalElements === 0) return 0;
  if (targetChunkSize > 0) {
    return Math.min(maxChunks, totalElements, Math.ceil(totalElements / targetChunkSize));
  }
  const maxPossibleChunks = Math.floor(totalElements / minChunkSize);
  return Math.max(1, Math.min(maxChunks, totalElements, maxPossibleChunks));
}

/** Reference chunk-info planner for Float64Array (unbalanced uses minChunkSize floor). */
function refPlanFloat64(totalElements: number, options: ChunkOptions = {}): ChunkInfo[] {
  const minChunkSize = options.minChunkSize ?? DEFAULT_MIN;
  const balanced = options.balanced ?? true;

  if (totalElements === 0) return [];

  const numChunks = refCalculateOptimalChunks(totalElements, options);
  if (numChunks <= 1) {
    return [{ startIndex: 0, endIndex: totalElements, length: totalElements, chunkIndex: 0 }];
  }

  const chunkInfo: ChunkInfo[] = [];
  if (balanced) {
    const baseChunkSize = Math.floor(totalElements / numChunks);
    const remainder = totalElements % numChunks;
    let currentIndex = 0;
    for (let i = 0; i < numChunks; i++) {
      const thisChunkSize = baseChunkSize + (i < remainder ? 1 : 0);
      const endIndex = currentIndex + thisChunkSize;
      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: thisChunkSize,
        chunkIndex: i,
      });
      currentIndex = endIndex;
    }
  } else {
    const chunkSize = Math.max(minChunkSize, Math.ceil(totalElements / numChunks));
    let currentIndex = 0;
    let chunkIndex = 0;
    while (currentIndex < totalElements) {
      const endIndex = Math.min(currentIndex + chunkSize, totalElements);
      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: endIndex - currentIndex,
        chunkIndex,
      });
      currentIndex = endIndex;
      chunkIndex++;
    }
  }
  return chunkInfo;
}

/** Reference chunk-info planner for generic arrays (unbalanced has no min floor). */
function refPlanArray(totalElements: number, options: ChunkOptions = {}): ChunkInfo[] {
  const balanced = options.balanced ?? true;

  if (totalElements === 0) return [];

  const numChunks = refCalculateOptimalChunks(totalElements, options);
  if (numChunks <= 1) {
    return [{ startIndex: 0, endIndex: totalElements, length: totalElements, chunkIndex: 0 }];
  }

  const chunkInfo: ChunkInfo[] = [];
  if (balanced) {
    const baseChunkSize = Math.floor(totalElements / numChunks);
    const remainder = totalElements % numChunks;
    let currentIndex = 0;
    for (let i = 0; i < numChunks; i++) {
      const thisChunkSize = baseChunkSize + (i < remainder ? 1 : 0);
      const endIndex = currentIndex + thisChunkSize;
      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: thisChunkSize,
        chunkIndex: i,
      });
      currentIndex = endIndex;
    }
  } else {
    const chunkSize = Math.ceil(totalElements / numChunks);
    let currentIndex = 0;
    let chunkIndex = 0;
    while (currentIndex < totalElements) {
      const endIndex = Math.min(currentIndex + chunkSize, totalElements);
      chunkInfo.push({
        startIndex: currentIndex,
        endIndex,
        length: endIndex - currentIndex,
        chunkIndex,
      });
      currentIndex = endIndex;
      chunkIndex++;
    }
  }
  return chunkInfo;
}

const CASES: Array<{ n: number; options: ChunkOptions; label: string }> = [
  { n: 0, options: {}, label: 'empty' },
  { n: 5, options: { minChunkSize: 1000 }, label: 'n below minChunkSize' },
  { n: 1500, options: { minChunkSize: 1000, maxChunks: 8 }, label: 'single chunk band' },
  { n: 10000, options: { minChunkSize: 100, maxChunks: 4, balanced: true }, label: 'balanced' },
  {
    n: 103,
    options: { minChunkSize: 25, maxChunks: 4, balanced: true },
    label: 'balanced remainder',
  },
  {
    n: 10000,
    options: { minChunkSize: 2500, maxChunks: 4, balanced: false },
    label: 'unbalanced float64 min',
  },
  {
    n: 500,
    options: { minChunkSize: 1000, maxChunks: 4, balanced: false },
    label: 'unbalanced n < minChunkSize',
  },
  {
    n: 9000,
    options: { targetChunkSize: 2000, maxChunks: 16, balanced: true },
    label: 'targetChunkSize',
  },
];

describe('chunk planning oracle (pre-merge pin)', () => {
  it('chunkFloat64Array chunkInfo matches refPlanFloat64', () => {
    for (const { n, options } of CASES) {
      const data = new Float64Array(n);
      for (let i = 0; i < n; i++) data[i] = i;
      const result = chunkFloat64Array(data, options);
      expect(result.chunkInfo).toEqual(refPlanFloat64(n, options));
      expect(result.numChunks).toBe(result.chunkInfo.length || (n === 0 ? 0 : 1));
      if (n === 0) {
        expect(result.chunks).toHaveLength(0);
      } else if (refCalculateOptimalChunks(n, options) <= 1) {
        expect(result.chunks).toHaveLength(1);
        expect(result.chunks[0]).toBe(data);
      }
    }
  });

  it('chunkArray chunkInfo matches refPlanArray', () => {
    for (const { n, options } of CASES) {
      const data = Array.from({ length: n }, (_, i) => i);
      const result = chunkArray(data, options);
      expect(result.chunkInfo).toEqual(refPlanArray(n, options));
      if (n === 0) {
        expect(result.chunks).toHaveLength(0);
      } else if (refCalculateOptimalChunks(n, options) <= 1) {
        expect(result.chunks).toHaveLength(1);
        expect(result.chunks[0]).toBe(data);
      }
    }
  });

  it('chunkFloat64Array views cover original buffer without copy when split', () => {
    const data = new Float64Array(100);
    for (let i = 0; i < 100; i++) data[i] = i;
    const result = chunkFloat64Array(data, { minChunkSize: 25, maxChunks: 4 });
    if (result.chunks.length > 1) {
      for (const chunk of result.chunks) {
        expect(chunk.buffer).toBe(data.buffer);
      }
    }
  });

  it('chunkArray slices are copies when split', () => {
    const data = Array.from({ length: 100 }, (_, i) => i);
    const result = chunkArray(data, { minChunkSize: 25, maxChunks: 4 });
    if (result.chunks.length > 1) {
      for (const chunk of result.chunks) {
        expect(chunk).not.toBe(data);
      }
    }
  });

  it('identity shortcut is `chunks[0] === data` only when planned count is <= 1', () => {
    const f64 = new Float64Array([1, 2, 3, 4, 5]);
    const arr = [1, 2, 3, 4, 5];
    const smallF = chunkFloat64Array(f64, { minChunkSize: 1000 });
    const smallA = chunkArray(arr, { minChunkSize: 1000 });
    expect(smallF.chunks[0]).toBe(f64);
    expect(smallA.chunks[0]).toBe(arr);
    expect(smallF.chunkInfo).toEqual([{ startIndex: 0, endIndex: 5, length: 5, chunkIndex: 0 }]);
  });

  it('collapsed unbalanced Float64 range uses subarray, not identity', () => {
    // planned = min(4, ceil(100/10)) = 4, but minChunkSize 1000 >= n so one range.
    const data = new Float64Array(100);
    for (let i = 0; i < 100; i++) data[i] = i;
    const result = chunkFloat64Array(data, {
      minChunkSize: 1000,
      maxChunks: 4,
      targetChunkSize: 10,
      balanced: false,
    });
    expect(result.numChunks).toBe(1);
    expect(result.chunkInfo).toEqual([
      { startIndex: 0, endIndex: 100, length: 100, chunkIndex: 0 },
    ]);
    expect(result.chunks[0]).not.toBe(data);
    expect(result.chunks[0].buffer).toBe(data.buffer);
    expect(Array.from(result.chunks[0])).toEqual(Array.from(data));
  });

  it('one element gives one planned chunk, which is the input itself (#3063)', () => {
    const data = [7];
    // The target asks for 2 chunks, and there is only one element.
    const result = chunkArray(data, {
      minChunkSize: 1,
      maxChunks: 4,
      targetChunkSize: 0.5,
      balanced: false,
    });
    expect(result.numChunks).toBe(1);
    expect(result.chunkInfo).toEqual([{ startIndex: 0, endIndex: 1, length: 1, chunkIndex: 0 }]);
    expect(result.chunks[0]).toBe(data);
  });

  it('rejects a zero minChunkSize and non-integer maxChunks', () => {
    expect(() => chunkArray([7], { minChunkSize: 0, maxChunks: 4, balanced: false })).toThrow(
      /minChunkSize/
    );
    expect(() =>
      chunkFloat64Array(new Float64Array(10), {
        minChunkSize: 25,
        maxChunks: 3.7,
        targetChunkSize: 0.5,
        balanced: true,
      })
    ).toThrow(/maxChunks/);
  });

  it('fractional targetChunkSize still plans an integer chunk count', () => {
    const n = 10;
    const opts: ChunkOptions = {
      minChunkSize: 25,
      maxChunks: 4,
      targetChunkSize: 0.5,
      balanced: true,
    };
    const f64 = new Float64Array(n);
    for (let i = 0; i < n; i++) f64[i] = i;
    const arr = Array.from({ length: n }, (_, i) => i);
    const expected = [
      { startIndex: 0, endIndex: 3, length: 3, chunkIndex: 0 },
      { startIndex: 3, endIndex: 6, length: 3, chunkIndex: 1 },
      { startIndex: 6, endIndex: 8, length: 2, chunkIndex: 2 },
      { startIndex: 8, endIndex: 10, length: 2, chunkIndex: 3 },
    ];
    expect(chunkFloat64Array(f64, opts).chunkInfo).toEqual(expected);
    expect(chunkArray(arr, opts).chunkInfo).toEqual(expected);

    const unbal: ChunkOptions = { ...opts, balanced: false };
    expect(chunkFloat64Array(f64, unbal).chunkInfo).toEqual([
      { startIndex: 0, endIndex: 10, length: 10, chunkIndex: 0 },
    ]);
    expect(chunkFloat64Array(f64, unbal).chunks[0]).not.toBe(f64);
    expect(chunkArray(arr, unbal).chunkInfo).toEqual([
      { startIndex: 0, endIndex: 3, length: 3, chunkIndex: 0 },
      { startIndex: 3, endIndex: 6, length: 3, chunkIndex: 1 },
      { startIndex: 6, endIndex: 9, length: 3, chunkIndex: 2 },
      { startIndex: 9, endIndex: 10, length: 1, chunkIndex: 3 },
    ]);
  });
});

describe('chunks cover the input with whole, non-empty ranges (#3063)', () => {
  it('a target size below 1 gives one chunk for each element', () => {
    const result = chunkArray([0, 1, 2], { targetChunkSize: 0.5, maxChunks: 8 });
    expect(result.chunks).toEqual([[0], [1], [2]]);
    expect(calculateOptimalChunks(3, { minChunkSize: 0.5, maxChunks: 8 })).toBe(3);
    expect(partitionRange(5, 7, { targetChunkSize: 0.5, maxChunks: 8 })).toEqual([
      [5, 6],
      [6, 7],
    ]);
  });

  it('a fractional minimum size is rounded up to whole elements', () => {
    const result = chunkFloat64Array(new Float64Array(10), {
      minChunkSize: 2.5,
      targetChunkSize: 1,
      maxChunks: 10,
      balanced: false,
    });
    expect(result.chunkInfo.map((c) => [c.startIndex, c.endIndex])).toEqual([
      [0, 3],
      [3, 6],
      [6, 9],
      [9, 10],
    ]);
  });

  function checkPlans(values: number[], typed: Float64Array, options: Required<ChunkOptions>) {
    const n = values.length;
    for (const result of [chunkArray(values, options), chunkFloat64Array(typed, options)]) {
      let next = 0;
      let shortest = n;
      let longest = 0;
      const ranges = result.chunkInfo.every((c, i) => {
        const chunk = result.chunks[i];
        if (
          c.startIndex !== next ||
          c.chunkIndex !== i ||
          !Number.isInteger(c.endIndex) ||
          c.length !== c.endIndex - c.startIndex ||
          c.length <= 0 ||
          chunk.length !== c.length
        )
          return false;
        for (let k = 0; k < chunk.length; k++) if (chunk[k] !== next + k) return false;
        next = c.endIndex;
        shortest = Math.min(shortest, c.length);
        longest = Math.max(longest, c.length);
        return true;
      });
      if (
        !ranges ||
        next !== n ||
        result.numChunks > options.maxChunks ||
        result.numChunks !== result.chunkInfo.length ||
        result.chunks.length !== result.numChunks ||
        (options.balanced && longest - shortest > 1)
      )
        throw new Error(JSON.stringify({ n, ...options }));
    }
  }

  const sizes = [0.3, 0.5, 1, 1.5, 2.5, 7, 1000];
  for (let start = 0; start <= 300; start += 50) {
    const end = Math.min(300, start + 49);
    it('covers the option grid for lengths ' + start + ' through ' + end, () => {
      for (let n = start; n <= end; n++) {
        const values = Array.from({ length: n }, (_, i) => i);
        const typed = Float64Array.from(values);
        for (const minChunkSize of sizes) {
          for (const targetChunkSize of [0, ...sizes]) {
            for (const maxChunks of [1, 2, 3, 8, 300]) {
              for (const balanced of [true, false]) {
                checkPlans(values, typed, { minChunkSize, targetChunkSize, maxChunks, balanced });
              }
            }
          }
        }
      }
    });
  }
  it('covers seeded larger inputs in both modes', () => {
    let seed = 3039;
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
    for (let trial = 0; trial < 16; trial++) {
      const n = 10000 + (next() % 90000);
      const values = Array.from({ length: n }, (_, i) => i);
      const typed = Float64Array.from(values);
      for (const balanced of [true, false]) {
        checkPlans(values, typed, {
          minChunkSize: sizes[next() % sizes.length],
          targetChunkSize: next() % 3 ? 0 : sizes[next() % sizes.length],
          maxChunks: 1 + (next() % 300),
          balanced,
        });
      }
    }
  });
});
