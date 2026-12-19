/**
 * fftshift/ifftshift consolidation guard.
 *
 * There are two typed surfaces over the SAME roll algorithm:
 *   - the PUBLIC `number[]` contract (`../../src/signal/fft-helpers.ts`,
 *     re-exported from the package `index.ts`), and
 *   - the generic `<T>` toolkit member (`../../src/signal/transforms/fft.ts`), used by the
 *     complex-FFT toolkit and its own tests.
 *
 * After the dedup consolidation (one `rollBy` algorithm, two thin typed
 * surfaces that delegate to it) both surfaces MUST produce identical rolls on a
 * shared corpus. This test is the regression guard: it goes RED if a future
 * edit re-implements one surface differently from the other.
 */
import { describe, it, expect } from 'vitest';
import {
  rfft,
  irfft,
  fftshift as fftshiftPublic,
  ifftshift as ifftshiftPublic,
} from '../../src/signal/fft-helpers.js';
import {
  fftshiftVector as fftshiftGeneric,
  ifftshiftVector as ifftshiftGeneric,
} from '../../src/signal/transforms/fft.js';

// Shared corpus: even and odd lengths (the floor/ceil split only matters for odd
// lengths), plus empty and single-element edge cases.
const CORPUS: number[][] = [
  [],
  [42],
  [0, 1],
  [0, 1, 2],
  [0, 1, 2, 3],
  [0, 1, 2, 3, 4],
  [0, 1, 2, 3, 4, 5, 6, 7],
  [10, -3, 7, 2, 99, -1, 4, 5, 6],
];

describe('fftshift/ifftshift — public number[] surface ≡ generic <T> surface', () => {
  it('fftshift produces identical rolls on both surfaces', () => {
    for (const x of CORPUS) {
      expect(fftshiftPublic(x)).toEqual(fftshiftGeneric(x));
    }
  });

  it('ifftshift produces identical rolls on both surfaces', () => {
    for (const x of CORPUS) {
      expect(ifftshiftPublic(x)).toEqual(ifftshiftGeneric(x));
    }
  });

  it('roundtrips (ifftshift ∘ fftshift = identity) on both surfaces', () => {
    for (const x of CORPUS) {
      expect(ifftshiftPublic(fftshiftPublic(x))).toEqual(x);
      expect(ifftshiftGeneric(fftshiftGeneric(x))).toEqual(x);
    }
  });

  it('matches the numpy.fft convention: fftshift rolls right by floor(n/2)', () => {
    // numpy 2.3.5: fftshift([0,1,2,3,4,5,6,7]) -> [4,5,6,7,0,1,2,3]
    expect(fftshiftPublic([0, 1, 2, 3, 4, 5, 6, 7])).toEqual([4, 5, 6, 7, 0, 1, 2, 3]);
    // odd length (numpy 2.3.5): fftshift([0..4]) -> [3,4,0,1,2], ifftshift([0..4]) -> [2,3,4,0,1];
    // the two are exact inverses. Before #1145 the two were swapped.
    expect(fftshiftPublic([0, 1, 2, 3, 4])).toEqual([3, 4, 0, 1, 2]);
    expect(ifftshiftPublic([0, 1, 2, 3, 4])).toEqual([2, 3, 4, 0, 1]);
    expect(ifftshiftPublic([3, 4, 0, 1, 2])).toEqual([0, 1, 2, 3, 4]);
  });
});

it('round trips a real signal without loading the package root', () => {
  const { re, im } = rfft([1, 0, 0, 0]);
  expect(irfft({ re, im }, 4)).toEqual([1, 0, 0, 0]);
});
