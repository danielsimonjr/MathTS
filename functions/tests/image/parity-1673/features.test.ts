/**
 * Feature, registration and barcode rows of #1672, and the `masking` option of #1673, against
 * scikit-image and zxing-cpp (`features-ref.py`). Registration and tracking have no engine
 * with the same algorithm: their tests move an image by a known transformation.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as api from '../../../src/image/index.js';
import { expectClose } from '../parity-1672/close-to.js';

type Grid = number[][];

const ref = JSON.parse(readFileSync(new URL('./features-ref.json', import.meta.url), 'utf8')) as {
  corners: {
    image: Grid;
    mask: Grid;
    cases: { options: api.ImageCornersOptions; masked: boolean; points: Grid }[];
  };
  blobs: { image: Grid; expected: Grid };
  lines: { image: Grid; expected: { votes: number; angle: number; distance: number }[] };
  flow: { first: Grid; second: Grid; expected: [Grid, Grid] };
  barcodes: { format: api.BarcodeFormat; text: string; row: number[] }[];
  scene: Grid;
};
const { scene } = ref;
const crop = (r: number, c: number, h: number, w: number): Grid =>
  scene.slice(r, r + h).map((row) => row.slice(c, c + w));
const byPosition = (a: number[], b: number[]): number => a[0]! - b[0]! || a[1]! - b[1]!;

describe('imageCorners, imageKeypoints, imageLines (1672-64, 76, 77; Masking 1673-22)', () => {
  it('imageCorners equals the scikit-image response peaks, with and without masking', () => {
    for (const { options, masked, points } of ref.corners.cases) {
      const mask = masked ? { masking: ref.corners.mask } : {};
      const got = api.imageCorners(ref.corners.image, { ...options, ...mask });
      expect(points.length).toBeGreaterThan(1);
      expect([...got].sort(byPosition)).toEqual(points);
    }
    expect(api.imageCorners(ref.corners.image, { maxFeatures: 2 })).toHaveLength(2);
  });

  it('imageKeypoints equals blob_log', () => {
    const got = api.imageKeypoints(ref.blobs.image, { polarity: 'bright' });
    const rows = got.map((k) => [...k.position, k.scale]).sort(byPosition);
    expectClose(rows, ref.blobs.expected, 1e-12);
    // A dark blob is a bright one of the negative image, with the opposite sign.
    const negative = ref.blobs.image.map((row) => row.map((v) => -v));
    const dark = api.imageKeypoints(negative, { polarity: 'dark' });
    expect(dark.map((k) => -k.strength)).toEqual(got.map((k) => k.strength));
    const masking = ref.blobs.image.map((row) => row.map((_, c) => (c > 30 ? 1 : 0)));
    const right = api.imageKeypoints(ref.blobs.image, { polarity: 'bright', masking });
    expect(right).toEqual(got.filter((k) => k.position[1] > 30));
  });

  it('imageLines equals hough_line_peaks', () => {
    const got = api.imageLines(ref.lines.image);
    expect(got).toHaveLength(ref.lines.expected.length);
    const key = (l: { votes: number; angle: number }): number => 1000 * l.votes + l.angle;
    const sort = <T extends { votes: number; angle: number }>(l: T[]): T[] =>
      [...l].sort((a, b) => key(a) - key(b));
    expectClose(sort(got), sort(ref.lines.expected), 1e-12);
    for (const l of got) {
      for (const [y, x] of l.points) {
        expectClose(x * Math.cos(l.angle) + y * Math.sin(l.angle), l.distance, 1e-9);
      }
    }
    // Only the pixels of the horizontal line stay under this mask.
    const masking = ref.lines.image.map((row, r) => row.map(() => (r === 40 ? 1 : 0)));
    const [line, ...rest] = api.imageLines(ref.lines.image, { masking, threshold: 0.9 });
    expect(rest).toEqual([]);
    expect(line).toMatchObject({ distance: -40, votes: 70, angle: -Math.PI / 2 });
  });
});

describe('imageDisplacements and imageFeatureTrack (1672-68, 1672-71)', () => {
  it('imageDisplacements equals optical_flow_ilk', () => {
    const { first, second, expected } = ref.flow;
    const [flow] = api.imageDisplacements([first, second], { radius: 5 });
    const planes = [0, 1].map((k) => flow!.map((row) => row.map((v) => v[k]!)));
    expectClose(planes, expected, 1e-9);
  });

  it('follows points through subpixel shifts', () => {
    // Fourier-free ground truth: a sum of long waves is sampled at the shifted positions.
    const wave = (r: number, c: number): number =>
      Math.sin(r / 5) * Math.cos(c / 6) + 0.6 * Math.sin((r + 2 * c) / 11) + 0.4 * Math.cos(r / 7);
    const frame = (dr: number, dc: number): Grid =>
      Array.from({ length: 64 }, (_, r) =>
        Array.from({ length: 64 }, (__, c) => wave(r - dr, c - dc))
      );
    const shifts = [
      [0, 0],
      [1.3, -0.8],
      [4.6, -3.1],
    ];
    const points = [
      [30, 32],
      [24.5, 40.25],
    ] as const;
    const tracks = api.imageFeatureTrack(
      shifts.map(([a, b]) => frame(a!, b!)),
      { points }
    );
    tracks.forEach((track, k) =>
      track.forEach((p, t) => {
        // Bilinear sampling errs by up to |f''| / 8 = 0.005, and the slope is about 0.2 per
        // pixel, so the positions are good to about 0.025 pixels.
        expect(Math.abs(p![0] - points[k]![0] - shifts[t]![0]!)).toBeLessThan(0.03);
        expect(Math.abs(p![1] - points[k]![1] - shifts[t]![1]!)).toBeLessThan(0.03);
      })
    );
    const flat = frame(0, 0).map((row) => row.map(() => 1));
    expect(api.imageFeatureTrack([flat, flat], { points: [[30, 30]] })).toEqual([[[30, 30], null]]);
  });
});

describe('imageCorrespondingPoints, imageAlign, imageStitch (1672-65, 56, 89)', () => {
  const a = crop(5, 5, 80, 90);
  const b = crop(9, 32, 80, 90);

  it('finds pairs that differ by the crop offset', () => {
    const [p, q] = api.imageCorrespondingPoints(a, b, { transformation: 'translation', seed: 1 });
    expect(p.length).toBeGreaterThan(5);
    const mid = (v: number[]): number => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)]!;
    const rows = p.map((u, i) => u[0] - q[i]![0]);
    const cols = p.map((u, i) => u[1] - q[i]![1]);
    expect([mid(rows), mid(cols)]).toEqual([4, 27]);
    // Every pair fits within the default tolerance of 3 pixels.
    p.forEach((_, i) => expect(Math.hypot(rows[i]! - 4, cols[i]! - 27)).toBeLessThan(3.1));
  });

  it('imageAlign undoes a shift', () => {
    const moved = api.imageAlign(a, b, { transformation: 'translation', background: NaN, seed: 1 });
    let n = 0;
    moved.forEach((row, r) =>
      row.forEach((v, c) => {
        if (Number.isNaN(v)) return;
        n++;
        expect(Math.abs(v - a[r]![c]!)).toBeLessThan(0.01);
      })
    );
    expect(n).toBeGreaterThan(70 * 60);
  });

  it('imageAlign undoes a rotation with a similarity', () => {
    const angle = 0.12;
    const [s, co] = [Math.sin(angle), Math.cos(angle)];
    const turned = api.imageTransformation(
      a,
      ([r, c]) => [40 + co * (r - 40) - s * (c - 45), 45 + s * (r - 40) + co * (c - 45)],
      { padding: 'nearest' }
    );
    const back = api.imageAlign(a, turned, { seed: 3 });
    for (let r = 20; r < 60; r++) {
      for (let c = 20; c < 70; c++) {
        // Two interpolations of a texture with a slope of about 0.1 per pixel.
        expect(Math.abs(back[r]![c]! - a[r]![c]!)).toBeLessThan(0.05);
      }
    }
  });

  it('imageStitch restores the scene from two crops', () => {
    const left = crop(5, 5, 80, 90);
    const right = crop(5, 40, 80, 100);
    const pano = api.imageStitch([left, right], { transformation: 'translation', seed: 2 }) as Grid;
    const whole = crop(5, 5, 80, 135);
    expect(Math.abs(pano.length - 80)).toBeLessThanOrEqual(1);
    expect(Math.abs(pano[0]!.length - 135)).toBeLessThanOrEqual(1);
    for (let r = 2; r < 78; r++) {
      for (let c = 2; c < 133; c++) {
        expect(Math.abs(pano[r]![c]! - whole[r]![c]!)).toBeLessThan(0.02);
      }
    }
  });
});

describe('barcodeRecognize (1672-2)', () => {
  const draw = (row: number[], scale: number): Grid =>
    Array.from({ length: 20 }, () => row.flatMap((v) => new Array<number>(scale).fill(v ? 0 : 1)));

  it('reads the symbols that zxing-cpp draws, in four directions', () => {
    for (const { format, text, row } of ref.barcodes) {
      const quiet = new Array<number>(12).fill(0);
      const im = draw([...quiet, ...row, ...quiet], 2);
      const flipped = im.map((r) => [...r].reverse());
      const upright = im[0]!.map((_, c) => im.map((r) => r[c]!));
      for (const view of [im, flipped, upright, [...upright].reverse()]) {
        const got = api.barcodeRecognize(view, { formats: [format] });
        expect(got.map((g) => [g.format, g.text])).toEqual([[format, text]]);
      }
      expect(api.barcodeRecognize(im).map((g) => g.text)).toContain(text);
    }
  });

  it('rejects a wrong check digit', () => {
    const { row } = ref.barcodes[0]!;
    const quiet = new Array<number>(12).fill(0);
    // Exchange the neighbouring digits 3 and 9 (each has 7 modules).
    const first = row.indexOf(1);
    const broken = [...row];
    const digit = (k: number): number[] => row.slice(first + 50 + 7 * k, first + 57 + 7 * k);
    expect(digit(2)).not.toEqual(digit(3));
    broken.splice(first + 64, 14, ...digit(3), ...digit(2));
    expect(api.barcodeRecognize(draw([...quiet, ...broken, ...quiet], 2))).toEqual([]);
  });
});

describe('edge cases', () => {
  const flat = Array.from({ length: 20 }, () => new Array<number>(20).fill(0.5));

  it('finds nothing in a flat image', () => {
    expect(api.imageCorners(flat)).toEqual([]);
    expect(api.imageKeypoints(flat)).toEqual([]);
    expect(api.imageLines([[0, 0]])).toEqual([]);
    expect(api.barcodeRecognize(flat)).toEqual([]);
    expect(api.imageCorrespondingPoints(flat, flat)).toEqual([[], []]);
  });

  it('rejects wrong input', () => {
    expect(() => api.imageCorners([[NaN]])).toThrow(RangeError);
    expect(() => api.imageCorners(flat, { masking: [[1]] })).toThrow(RangeError);
    expect(() => api.imageCorners(flat, { method: 'fast' as never })).toThrow(TypeError);
    expect(() => api.imageKeypoints(flat, { minSigma: 4, maxSigma: 2 })).toThrow(RangeError);
    expect(() => api.imageLines(flat, { numAngles: 0 })).toThrow(RangeError);
    expect(() => api.imageDisplacements([flat])).toThrow(TypeError);
    expect(() => api.imageDisplacements([flat, [[1]]])).toThrow(RangeError);
    expect(() => api.imageAlign(flat, flat)).toThrow(RangeError);
    expect(api.imageStitch([flat])).toEqual(flat);
    expect(() => api.imageStitch([])).toThrow();
    expect(() => api.barcodeRecognize(flat, { formats: ['QR' as never] })).toThrow(TypeError);
  });
});
