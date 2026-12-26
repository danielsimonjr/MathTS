/**
 * Image transforms and MATLAB geometry (#1674): analytic results and edge cases that the JSON
 * fixtures do not hold.
 */
import { describe, expect, it } from 'vitest';
import type { NDImage } from '../../src/index.js';
import {
  dct2,
  dctmtx,
  fan2para,
  fanbeam,
  fourierEllipsoid,
  fourierGaussian,
  fourierShift,
  fourierUniform,
  hough,
  houghlines,
  houghpeaks,
  idct2,
  ifanbeam,
  imcrop,
  imcrop3,
  impyramid,
  imresize,
  imresize3,
  imrotate,
  imrotate3,
  imtranslate,
  iradon,
  para2fan,
  radon,
} from '../../src/index.js';
import { expectClose, mistyped } from './oracle-cases.js';

const wrong = mistyped<number[][]>('image');
const ragged = [[1, 2], [3]];
const img = [
  [3, 9, 2, 8, 1],
  [4, 1, 7, 7, 0],
  [6, 5, 0, 2, 5],
  [2, 8, 4, 3, 6],
];

describe('iradon interpolation of a cubic projection', () => {
  // At 45 degrees the axial neighbors sample ±t. Nine detector samples keep
  // zero padding outside the interpolation grid. One angle contributes π/2.
  const projection = Array.from({ length: 9 }, (_, i) => [(i - 4) ** 3]);
  const options = { filter: 'none', outputSize: 3 } as const;
  const t = Math.SQRT1_2;

  // On [0, 1] the cubic Hermite endpoint slopes are 1 and 4 for centered
  // differences, 1 and 7/4 for PCHIP. The not-a-knot spline reproduces x³.
  for (const [interpolation, value] of [
    ['nearest', 1],
    ['linear', t],
    ['pchip', t - 0.75 * t ** 2 + 0.75 * t ** 3],
    ['cubic', t - 3 * t ** 2 + 3 * t ** 3],
    ['spline', t ** 3],
  ] as const) {
    it(interpolation, () => {
      const back = iradon(projection, [45], { ...options, interpolation });
      const expected = (value * Math.PI) / 2;
      expectClose(back[1], [-expected, 0, expected], 1e-12);
      expectClose(
        back.map((row) => row[1]),
        [expected, 0, -expected],
        1e-12
      );
      if (interpolation === 'linear') expect(iradon(projection, [45], options)).toEqual(back);
    });
  }
});

/** Uniform disc of radius `r` around the image origin, with smoothed border pixels. */
function disc(size: number, r: number): number[][] {
  const o = Math.floor((size - 1) / 2);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (__, x) => {
      let inside = 0;
      for (let k = 0; k < 64; k++) {
        const dy = y - o + ((k >> 3) + 0.5) / 8 - 0.5;
        const dx = x - o + ((k & 7) + 0.5) / 8 - 0.5;
        if (dx * dx + dy * dy <= r * r) inside++;
      }
      return inside / 64;
    })
  );
}

describe('projections of a disc', () => {
  // The line integral of a uniform disc is the chord length 2 sqrt(r^2 - rho^2).
  const size = 41;
  const r = 14;
  const image = disc(size, r);
  const chord = (rho: number): number => 2 * Math.sqrt(Math.max(0, r * r - rho * rho));

  it('radon and fanbeam give the chord lengths', () => {
    const { R, xp } = radon(image, [0, 30, 45, 77]);
    const { F, sensorPositions } = fanbeam(image, 60, { fanRotationIncrement: 30 });
    const line = fanbeam(image, 60, { fanRotationIncrement: 90, fanSensorGeometry: 'line' });
    const cases: [number[][], number[]][] = [
      [R, xp],
      [F, sensorPositions.map((g) => 60 * Math.sin((g * Math.PI) / 180))],
      [line.F, line.sensorPositions.map((s) => 60 * Math.sin(Math.atan(s / 60)))],
    ];
    for (const [table, rho] of cases) {
      table.forEach((row, i) => {
        if (Math.abs(Math.abs(rho[i]) - r) < 2) return; // the chord has a vertical tangent there
        // The pixel grid blurs the chord by up to 0.35 pixels (measured).
        for (const v of row) expect(Math.abs(v - chord(rho[i]))).toBeLessThan(0.5);
      });
    }
  });

  it('iradon and ifanbeam reconstruct the disc', () => {
    const back = iradon(radon(image).R, 1, { outputSize: size });
    const fan = fanbeam(image, 60);
    const back2 = ifanbeam(fan.F, 60, { outputSize: size });
    const o = (size - 1) / 2;
    for (const result of [back, back2]) {
      result.forEach((row, y) =>
        row.forEach((v, x) => {
          const d = Math.hypot(x - o, y - o);
          // Measured: at most 0.033 away from the border of the disc.
          if (Math.abs(d - r) > 2) expect(Math.abs(v - (d < r ? 1 : 0))).toBeLessThan(0.06);
        })
      );
    }
  });

  it('para2fan and fan2para are inverse up to the interpolation', () => {
    const { R } = radon(image);
    const { F } = para2fan(R, 200, { fanSensorSpacing: 0.25 });
    const { P } = fan2para(F, 200, { fanSensorSpacing: 0.25, parallelSensorSpacing: 1 });
    const cut = (R.length - P.length) / 2;
    P.forEach((row, i) =>
      row.forEach((v, k) => {
        const expected = R[i + cut][k];
        expect(Math.abs(v - expected)).toBeLessThan(1);
      })
    );
  });
});

describe('Hough transform', () => {
  it('finds a single line', () => {
    const bw = Array.from({ length: 70 }, (_, y) =>
      Array.from({ length: 30 }, (__, x) => (x === 12 && y > 3 && y < 65 ? 1 : 0))
    );
    const { H, theta, rho } = hough(bw);
    const peaks = houghpeaks(H, 1);
    expect(peaks).toHaveLength(1);
    expect([rho[peaks[0][0]], theta[peaks[0][1]]]).toEqual([12, 0]);
    expect(houghlines(bw, theta, rho, peaks, { minLength: 5 })).toEqual([
      { point1: [12, 4], point2: [12, 64], theta: 0, rho: 12 },
    ]);
    expect(houghlines(bw, theta, rho, peaks, { minLength: 61 })).toEqual([]);
  });

  it('handles images without points and bad arguments', () => {
    const none = hough([[0, 0]]);
    expect(none.H.flat().every((v) => v === 0)).toBe(true);
    expect(houghpeaks(none.H, 3)).toHaveLength(1);
    expect(houghpeaks(none.H, 3, { threshold: 1 })).toEqual([]);
    expect(() => hough(wrong)).toThrow(TypeError);
    expect(() => hough(img, { theta: [90] })).toThrow(RangeError);
    expect(() => hough(img, { theta: [] })).toThrow(TypeError);
    expect(() => hough(img, { rhoResolution: 0 })).toThrow(RangeError);
    expect(() => houghpeaks(img, 0)).toThrow(RangeError);
    expect(() => houghpeaks(img, 1, { nHoodSize: [2, 3] })).toThrow(RangeError);
    expect(() => houghpeaks(img, 1, { threshold: -1 })).toThrow(RangeError);
    expect(() => houghlines(img, [0], [0], [[1, 0]])).toThrow(RangeError);
    expect(() => houghlines(img, [], [], [])).toThrow(RangeError);
  });
});

describe('Fourier filters and cosine transforms: identities', () => {
  it('fourierShift by whole samples moves the array', () => {
    const n = 5;
    const x = [3, 1, 4, 1, 5];
    const dft = (re: number[], im: number[], sign: number): [number[], number[]] => {
      const term = (k: number, t: (c: number, s: number, j: number) => number): number =>
        re.reduce((sum, _, j) => {
          const a = (sign * 2 * Math.PI * j * k) / n;
          return sum + t(Math.cos(a), Math.sin(a), j);
        }, 0);
      return [
        re.map((_, k) => term(k, (c, s, j) => re[j] * c - im[j] * s)),
        re.map((_, k) => term(k, (c, s, j) => re[j] * s + im[j] * c)),
      ];
    };
    const [real, imag] = dft(x, [0, 0, 0, 0, 0], -1);
    const moved = fourierShift({ real, imag }, 2);
    const back = dft(moved.real as number[], moved.imag as number[], 1);
    expectClose(
      back[0].map((v) => v / n),
      [1, 5, 3, 1, 4],
      1e-14
    );
  });

  it('dct2 is orthonormal and equals the matrix product with dctmtx', () => {
    const energy = (m: number[][]): number => m.flat().reduce((s, v) => s + v * v, 0);
    expect(energy(dct2(img))).toBeCloseTo(energy(img), 10);
    expectClose(idct2(dct2(img)), img, 1e-14);
    const [d4, d5] = [dctmtx(4), dctmtx(5)];
    const product = d4.map((u) =>
      d5.map((v) => u.reduce((s, a, i) => s + a * v.reduce((t, b, j) => t + b * img[i][j], 0), 0))
    );
    expectClose(dct2(img), product, 1e-14);
  });

  it('rejects bad arguments', () => {
    expect(() => dct2(wrong)).toThrow(TypeError);
    expect(() => dct2(ragged)).toThrow(TypeError);
    expect(() => dct2(img, [0, 2])).toThrow(RangeError);
    expect(() => idct2(img, mistyped([2]))).toThrow(TypeError);
    expect(() => dctmtx(0)).toThrow(RangeError);
    expect(() => dctmtx(mistyped('3'))).toThrow(TypeError);
    expect(() => fourierGaussian(wrong, 1)).toThrow(TypeError);
    expect(() => fourierGaussian(img, -1)).toThrow(RangeError);
    expect(() => fourierGaussian(img, [1, 2, 3])).toThrow(RangeError);
    expect(() => fourierUniform(img, NaN)).toThrow(RangeError);
    expect(() => fourierUniform({ real: [1, 2], imag: [1] }, 1)).toThrow(RangeError);
    expect(() => fourierEllipsoid([[[[1]]]], 1)).toThrow(RangeError);
    expect(() => fourierShift(img, 1, { n: 0 })).toThrow(RangeError);
    expect(() => fourierShift(img, 1, { axis: 2 })).toThrow(RangeError);
    expect(fourierGaussian([], 1)).toEqual([]);
  });
});

describe('MATLAB geometry', () => {
  it('cubic rotation reproduces a quadratic polynomial at every inner point', () => {
    // Keys' kernel and his border condition are exact for quadratics.
    const f = (y: number, x: number): number => 2 + 0.5 * x - y + 0.25 * x * x - 0.125 * y * y;
    const plane = Array.from({ length: 9 }, (_, y) =>
      Array.from({ length: 11 }, (__, x) => f(y - 4, x - 5))
    );
    const [c, s] = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)];
    const flat = imrotate(plane, 20, 'bicubic', 'crop');
    const volume = plane.map((row) => row.map((v) => [v, v, v]));
    const solid = imrotate3(volume, 20, [0, 0, 1], { method: 'cubic', bbox: 'crop' });
    for (let y = -4; y <= 4; y++) {
      for (let x = -5; x <= 5; x++) {
        const [sy, sx] = [c * y + s * x, -s * y + c * x];
        const want = Math.abs(sy) <= 4 && Math.abs(sx) <= 5 ? f(sy, sx) : 0;
        expect(flat[y + 4][x + 5]).toBeCloseTo(want, 12);
        expect(solid[y + 4][x + 5][1]).toBeCloseTo(want, 12);
      }
    }
  });

  it('rotates every channel of a colour image alike', () => {
    const color = img.map((row) => row.map((v) => [v, 10 * v]));
    const plain = imrotate(img, 35, 'bilinear');
    const turned = imrotate(color, 35, 'bilinear');
    expectClose(
      turned.map((row) => row.map((p) => p[0])),
      plain,
      1e-14
    );
    expectClose(
      turned.map((row) => row.map((p) => p[1] / 10)),
      plain,
      1e-14
    );
  });

  it('keeps constants and NaN', () => {
    const one = [
      [7, 7, 7],
      [7, 7, 7],
    ];
    expectClose(imresize(one, [5, 2]), new Array(5).fill([7, 7]), 1e-14);
    expectClose(impyramid(one, 'expand'), new Array(3).fill([7, 7, 7, 7, 7]), 1e-14);
    expect(imresize([[NaN, 1]], 2, { method: 'nearest' })[0]).toEqual([NaN, NaN, 1, 1]);
    expect(imtranslate([[1, 2]], [1, 0], { fillValues: NaN })).toEqual([[NaN, 1]]);
  });

  it('gives an empty crop outside the image', () => {
    expect(imcrop(img, [20, 20, 3, 3])).toEqual([]);
  });

  it('rejects bad arguments', () => {
    const volume = [img, img];
    expect(() => imcrop(wrong, [0, 0, 1, 1])).toThrow(TypeError);
    expect(() => imcrop(img, [0, 0, 1])).toThrow(RangeError);
    expect(() => imcrop(img, [0, 0, -1, 1])).toThrow(RangeError);
    expect(() => imcrop3(volume, [0, 0, 0, 1, 1])).toThrow(RangeError);
    expect(() => imresize(img, 0)).toThrow(RangeError);
    expect(() => imresize(img, mistyped([2, 3, 4]))).toThrow(RangeError);
    expect(() => imresize(img, [NaN, NaN])).toThrow(RangeError);
    expect(() => imresize(img, 2, { method: mistyped('sinc') })).toThrow(TypeError);
    expect(() => imresize([[]], 2)).toThrow(RangeError);
    expect(() => imresize3(mistyped(img), 2)).toThrow(TypeError);
    expect(() => impyramid(img, mistyped('up'))).toThrow(TypeError);
    expect(() => imrotate(img, NaN)).toThrow(RangeError);
    expect(() => imrotate(img, 10, mistyped('sinc'))).toThrow(TypeError);
    expect(() => imrotate(img, 10, 'nearest', mistyped('tight'))).toThrow(TypeError);
    expect(() => imrotate3(volume, 10, [0, 0, 0])).toThrow(RangeError);
    expect(() => imtranslate(img, [1])).toThrow(RangeError);
    expect(() => imtranslate(img, [1, 2, 3])).toThrow(RangeError);
    expect(() => imtranslate(img, [1, NaN])).toThrow(RangeError);
    expect(() => imtranslate(img, [1, 2], { outputView: mistyped('big') })).toThrow(TypeError);
  });
});

describe('projections: edge cases', () => {
  it('rejects bad arguments', () => {
    const { R } = radon(img);
    expect(() => radon(wrong)).toThrow(TypeError);
    expect(() => radon(img, [])).toThrow(TypeError);
    expect(() => radon(img, [NaN])).toThrow(RangeError);
    expect(() => iradon(R, [0, 1])).toThrow(RangeError);
    expect(() => iradon(R, 1, { filter: mistyped('boxcar') })).toThrow(TypeError);
    expect(() => iradon(R, 1, { interpolation: mistyped('sinc') })).toThrow(TypeError);
    expect(() => iradon(R, 1, { frequencyScaling: 1.5 })).toThrow(RangeError);
    expect(() => iradon(R, 1, { outputSize: 2.5 })).toThrow(RangeError);
    expect(() => fanbeam(img, 3)).toThrow(RangeError);
    expect(() => fanbeam(img, -30)).toThrow(RangeError);
    expect(() => para2fan(R, 30, { parallelRotationIncrement: 2 })).toThrow(RangeError);
    expect(() => para2fan(R, 30, { fanSensorGeometry: mistyped('flat') })).toThrow(TypeError);
    expect(() => para2fan(R, 30, { parallelCoverage: mistyped('all') })).toThrow(TypeError);
    const { F } = fanbeam(img, 30, { fanRotationIncrement: 10 });
    expect(() => fan2para(F, 30, { fanRotationIncrement: 5 })).toThrow(RangeError);
    expect(() =>
      fan2para([[1, 2]] as NDImage as number[][], 30, { fanCoverage: 'minimal' })
    ).toThrow(RangeError);
    expect(() => ifanbeam(wrong, 30)).toThrow(TypeError);
  });
});
