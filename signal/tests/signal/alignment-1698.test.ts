/**
 * Differential tests of the comparison rows of #1698: 7 alignsignals, 14 cusum, 19 dtw, 21 edr,
 * 25 findchangepts, 26 finddelay, 27 findsignal and 74 seqperiod; and row 2 zerocrossrate of
 * #1699.
 *
 * No engine for these MATLAB functions is on the build machine. The generator finds the reference
 * values by exhaustive search: every monotone path (dtw), every set of cuts (findchangepts), every
 * position (findsignal), the edit recursion (edr), and the two cumulative sums in Python (cusum).
 */
import { describe, it, expect } from 'vitest';
import {
  alignsignals,
  cusum,
  dtw,
  edr,
  findchangepts,
  finddelay,
  findsignal,
  seqperiod,
  zerocrossrate,
} from '../../src/public.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
} from './oracle-1698.js';

interface Changes {
  points: number[];
  residual: number;
  gap: number;
}
const { x } = spectralReference<{ x: number[] }>('signals');
const ref = spectralReference<{
  p1: number[];
  p2: number[];
  dtw: Record<'squared' | 'absolute' | 'symmkl' | 'band' | 'twoChannels', number>;
  two1: number[][];
  two2: number[][];
  e1: number[];
  e2: number[];
  edr: number[];
  steps: number[];
  changes: Record<'mean' | 'rms' | 'std' | 'linear' | 'threshold', Changes>;
  data: number[];
  pattern: number[];
  distance: number;
  start: number;
  top3: { start: number[]; distance: number[] };
  text: number[];
  query: number[];
  warp: number[];
  cusum: Record<'x' | 'upper' | 'lower' | 'all', number[]> & { first: number };
}>('alignment');

describe('dtw metrics, maxsamp and channels (row 19)', () => {
  it('finds the cheapest of all paths', () => {
    expectClose(dtw(ref.p1, ref.p2, { metric: 'squared' }).distance, ref.dtw.squared);
    expectClose(dtw(ref.p1, ref.p2).distance, ref.dtw.absolute);
    const up = (v: number[]): number[] => v.map((e) => e + 1);
    expectClose(dtw(up(ref.p1), up(ref.p2), { metric: 'symmkl' }).distance, ref.dtw.symmkl);
    expectClose(dtw(ref.p1, ref.p2, { maxsamp: 1 }).distance, ref.dtw.band);
    expectClose(dtw(ref.two1, ref.two2).distance, ref.dtw.twoChannels);
  });

  it('gives a warping path with the cost of the distance', () => {
    const { ix, iy, path, distance } = dtw(ref.p1, ref.p2);
    expectClose(
      ix.reduce((s, i, k) => s + Math.abs(ref.p1[i] - ref.p2[iy[k]]), 0),
      distance
    );
    expect(path).toEqual(ix.map((i, k) => [i, iy[k]]));
    expect([ix[0], iy[0], ix.at(-1), iy.at(-1)]).toEqual([0, 0, 5, 6]);
  });

  it('rejects wrong input', () => {
    expectRangeError(dtw, [], [1]);
    expectRangeError(dtw, [1, 2], [1, 2], { metric: 'cosine' });
    expectRangeError(dtw, ref.two1, [[1, 2]]);
    expectRangeError(dtw, [-1, 2], [1, 2], { metric: 'symmkl' });
    expectTypeError(dtw, [1], [1], { band: 2 });
  });
});

describe('edr (row 21)', () => {
  it('counts the edits of the recursion', () => {
    expect([0, 0.5, 1, 2].map((tol) => edr(ref.e1, ref.e2, tol).distance)).toEqual(ref.edr);
  });

  it('returns a path whose edits give the distance', () => {
    const { ix, iy, distance } = edr(ref.e1, ref.e2, 0);
    let edits = 0;
    ix.forEach((i, k) => {
      const moved = k === 0 || (i !== ix[k - 1] && iy[k] !== iy[k - 1]);
      if (!moved) edits++;
      else if (Math.abs(ref.e1[i] - ref.e2[iy[k]]) > 0) edits++;
    });
    expect(edits).toBe(distance);
  });

  it('rejects wrong input', () => {
    expectRangeError(edr, [1], [1], -1);
    expectTypeError(edr, [1], [1]);
    expectRangeError(edr, [], [1], 1);
    expectRangeError(edr, [1, NaN], [1], 1);
  });
});

describe('findchangepts (row 25)', () => {
  it.each(['mean', 'rms', 'std', 'linear'] as const)('minimizes the %s cost', (statistic) => {
    const { points, residual, gap } = ref.changes[statistic];
    const r = findchangepts(ref.steps, { statistic, maxNumChanges: 2, minDistance: gap });
    expect(r.points).toEqual(points);
    expectClose(r.residual, residual, 1e-11);
  });

  it('uses a penalty per change with minThreshold', () => {
    const { points } = ref.changes.threshold;
    expect(points.length).toBeGreaterThan(0);
    expect(findchangepts(ref.steps, { minThreshold: 12 }).points).toEqual(points);
  });

  it('finds no change in a constant and rejects wrong input', () => {
    expect(findchangepts([2, 2, 2, 2]).points).toEqual([]);
    expectRangeError(findchangepts, []);
    expectRangeError(findchangepts, [1, NaN]);
    expectRangeError(findchangepts, ref.steps, { statistic: 'median' });
    expectRangeError(findchangepts, ref.steps, { maxNumChanges: 1, minThreshold: 2 });
  });
});

describe('findsignal (row 27)', () => {
  it('finds the best position', () => {
    const r = findsignal(ref.data, ref.pattern);
    expect(r.start).toEqual([ref.start]);
    expect(r.stop).toEqual([ref.start + ref.pattern.length - 1]);
    expect(ref.distance).toBe(0);
    expect(r.distance[0]).toBe(0);
  });

  it('returns several segments in the order of their distance', () => {
    const r = findsignal(ref.data, ref.pattern, { metric: 'absolute', maxNumSegments: 3 });
    expect(r.start).toEqual(ref.top3.start);
    expectClose(r.distance, ref.top3.distance);
    const limited = findsignal(ref.data, ref.pattern, {
      metric: 'absolute',
      maxDistance: ref.top3.distance[1] + 1e-9,
    });
    expect(limited.start).toEqual(ref.top3.start.slice(0, 2));
  });

  it('warps the pattern to a segment', () => {
    const r = findsignal(ref.text, ref.query, { timeAlignment: 'dtw', metric: 'squared' });
    expectClose(r.distance, [Math.min(...ref.warp)]);
    expect(ref.warp[r.stop[0]]).toBe(r.distance[0]);
    const e = findsignal([9, 1, 2, 7, 3, 9], [1, 2, 3], {
      timeAlignment: 'edr',
      edrTolerance: 0.1,
    });
    // One deletion (the 7) aligns 1 2 3 with 1 2 7 3.
    expect(e.distance).toEqual([1]);
  });

  it('ignores an offset and a scale after normalization', () => {
    const moved = ref.data.map((v) => 3 * v + 10);
    const r = findsignal(moved, ref.pattern, { normalization: 'zscore', normalizationLength: 15 });
    expect(Math.abs(r.start[0] - ref.start)).toBeLessThanOrEqual(1);
  });

  it('rejects wrong input', () => {
    expectRangeError(findsignal, [1, 2], [1, 2, 3]);
    expectRangeError(findsignal, ref.data, ref.pattern, { timeAlignment: 'edr' });
    expectRangeError(findsignal, ref.data, ref.pattern, { normalizationLength: 3 });
    expectTypeError(findsignal, 'abc', [1]);
  });
});

describe('finddelay and alignsignals (rows 7, 26)', () => {
  const late = [...new Array<number>(7).fill(0), ...x.slice(0, 100)];

  it('finds a known delay', () => {
    expect(finddelay(x.slice(0, 100), late)).toBe(7);
    expect(finddelay(late, x.slice(0, 100))).toBe(-7);
    expect(finddelay([0, 0], [1, 2])).toBe(0);
    expect(finddelay(x.slice(0, 100), late, 3)).not.toBe(7);
  });

  it('delays the earlier signal', () => {
    const r = alignsignals(x.slice(0, 100), late);
    expect(r).toEqual({ x: late, y: late, delay: 7 });
    const cut = alignsignals(x.slice(0, 100), late, { truncate: true });
    expect(cut.x).toEqual(late.slice(0, 100));
    expect(alignsignals(late, x.slice(0, 100)).y).toEqual(late);
  });

  it('rejects wrong input', () => {
    expectRangeError(finddelay, [], [1]);
    expectRangeError(finddelay, [1], [1], -1);
    expectTypeError(alignsignals, [1], [1], { method: 'npeak' });
  });
});

describe('cusum (row 14)', () => {
  const c = ref.cusum;

  it('gives the two cumulative sums and the first or all violations', () => {
    const r = cusum(c.x);
    expectClose(r.upperSum, c.upper);
    expectClose(r.lowerSum, c.lower);
    expect(r.upper).toEqual([c.first]);
    expect(r.lower).toEqual([]);
    expect(cusum(c.x, { climit: 3, all: true }).upper).toEqual(c.all);
  });

  it('rejects wrong input', () => {
    expectRangeError(cusum, []);
    expectRangeError(cusum, c.x, { climit: -1 });
    expectRangeError(cusum, c.x, { std: -1 });
  });
});

describe('seqperiod (row 74)', () => {
  it('finds the smallest period', () => {
    // Definition: the smallest p with x[i] = x[i + p] for every i.
    expect(seqperiod([4, 0, 1, 6, 4, 0, 1, 6, 4, 0, 1, 6])).toEqual({ period: 4, count: 3 });
    expect(seqperiod([1, 2, 1, 2, 1])).toEqual({ period: 2, count: 2.5 });
    expect(seqperiod([1, 2, 3])).toEqual({ period: 3, count: 1 });
    expect(seqperiod([1, 2, 1.05, 2.05], 0.1).period).toBe(2);
    expectRangeError(seqperiod, []);
    expectRangeError(seqperiod, [1, 2], -1);
  });
});

describe('zerocrossrate (#1699 row 2)', () => {
  it('counts sign changes', () => {
    const v = [1, -1, -2, 3, 0, 2, -1, -1];
    // sign: + - - + 0 + - -, so five changes; x > 0: 1 0 0 1 0 1 0 0, also five.
    expect(zerocrossrate(v)).toEqual({ rate: [5 / 8], count: [5] });
    expect(zerocrossrate(v, { method: 'comparison' }).count).toEqual([5]);
    expect(zerocrossrate(v, { zeroPositive: true }).count).toEqual([3]);
    expect(zerocrossrate(v, { method: 'comparison', transitionEdge: 'rising' }).count).toEqual([2]);
    expect(zerocrossrate(v, { windowLength: 4, overlapLength: 2 }).count).toEqual([2, 3, 3]);
    expect(zerocrossrate(v, { initialState: -1 }).count).toEqual([6]);
    expect(zerocrossrate(v, { threshold: 1 }).count).toEqual([5]);
    expect(zerocrossrate(v, { level: 10 }).count).toEqual([0]);
  });

  it('rejects wrong input', () => {
    expectRangeError(zerocrossrate, []);
    expectRangeError(zerocrossrate, [1, 2], { windowLength: 3 });
    expectRangeError(zerocrossrate, [1, 2], { transitionEdge: 'up' });
  });
});
