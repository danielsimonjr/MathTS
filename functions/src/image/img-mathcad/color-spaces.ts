/**
 * Per-pixel colour-space conversions of the PTC Mathcad image functions: HSV, HLS, YCbCr and
 * YIQ from and to RGB.
 *
 * Every function maps the last axis of length 3 of an array of any rank, so a single
 * `[r, g, b]` pixel, a list of pixels and an `H x W x 3` image all work. Components are in
 * `[0, 1]`. HSV and HLS follow Python `colorsys` (hue in `[0, 1)`, component order `h, l, s`).
 * YCbCr and YIQ use the ITU-R BT.601 luma weights `0.299, 0.587, 0.114`.
 *
 * @packageDocumentation
 */

import { type NDImage, flattenND, unflattenND } from '../img-core/types.js';

/** Options for {@link rgbToYcbcr} and {@link ycbcrToRgb}. */
export interface YcbcrOptions {
  /**
   * `'full'` (default, JPEG): `Y` in `[0, 1]`, `Cb` and `Cr` in `[0, 1]` centred at `0.5`.
   * `'studio'` (ITU-R BT.601 digital, MATLAB `rgb2ycbcr`): `Y` in `[16, 235] / 255`, `Cb` and
   * `Cr` in `[16, 240] / 255`.
   */
  range?: 'full' | 'studio';
}

type Triple = readonly [number, number, number];

function mapTriples(
  fn: string,
  image: NDImage,
  f: (a: number, b: number, c: number) => Triple
): NDImage {
  const flat = flattenND(fn, image);
  if (flat.data.length > 0 && flat.shape[flat.shape.length - 1] !== 3) {
    throw new RangeError(`${fn}: the last axis must have length 3`);
  }
  const out = new Float64Array(flat.data.length);
  for (let i = 0; i < out.length; i += 3) {
    out.set(f(flat.data[i]!, flat.data[i + 1]!, flat.data[i + 2]!), i);
  }
  return unflattenND(out, flat.shape);
}

/** Positive fractional part. */
function wrap1(x: number): number {
  return x - Math.floor(x);
}

/** Hue in `[0, 1)` of an RGB triple with maximum `hi` and range `d > 0`. */
function hue(r: number, g: number, b: number, hi: number, d: number): number {
  const rc = (hi - r) / d;
  const gc = (hi - g) / d;
  const bc = (hi - b) / d;
  const h = r === hi ? bc - gc : g === hi ? 2 + rc - bc : 4 + gc - rc;
  return wrap1(h / 6);
}

/**
 * RGB to HSV (Mathcad `rgb_to_hsv`, Python `colorsys.rgb_to_hsv`).
 *
 * @param image - Array whose last axis is `[r, g, b]` in `[0, 1]`
 * @returns Same shape with `[h, s, v]`; the hue of a gray pixel is 0
 * @example
 * rgbToHsv([0, 1, 0]); // [1/3, 1, 1]
 */
export function rgbToHsv(image: NDImage): NDImage {
  return mapTriples('rgbToHsv', image, (r, g, b) => {
    const v = Math.max(r, g, b);
    const d = v - Math.min(r, g, b);
    return d === 0 ? [0, 0, v] : [hue(r, g, b, v, d), d / v, v];
  });
}

/**
 * HSV to RGB (Mathcad `hsv_to_rgb`, Python `colorsys.hsv_to_rgb`).
 *
 * @param image - Array whose last axis is `[h, s, v]` in `[0, 1]`; the hue is periodic
 * @returns Same shape with `[r, g, b]`
 */
export function hsvToRgb(image: NDImage): NDImage {
  return mapTriples('hsvToRgb', image, (h, s, v) => {
    if (Number.isNaN(h + s + v)) return [NaN, NaN, NaN];
    const h6 = h * 6;
    const i = Math.floor(h6);
    const f = h6 - i;
    const p = v * (1 - s);
    const q = v * (1 - s * f);
    const t = v * (1 - s * (1 - f));
    switch (((i % 6) + 6) % 6) {
      case 0:
        return [v, t, p];
      case 1:
        return [q, v, p];
      case 2:
        return [p, v, t];
      case 3:
        return [p, q, v];
      case 4:
        return [t, p, v];
      default:
        return [v, p, q];
    }
  });
}

/**
 * RGB to HLS (Mathcad `rgb_to_hls`, Python `colorsys.rgb_to_hls`).
 *
 * @param image - Array whose last axis is `[r, g, b]` in `[0, 1]`
 * @returns Same shape with `[h, l, s]`
 */
export function rgbToHls(image: NDImage): NDImage {
  return mapTriples('rgbToHls', image, (r, g, b) => {
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const sum = hi + lo;
    const d = hi - lo;
    if (d === 0) return [0, sum / 2, 0];
    return [hue(r, g, b, hi, d), sum / 2, sum <= 1 ? d / sum : d / (2 - hi - lo)];
  });
}

/**
 * HLS to RGB (Mathcad `hls_to_rgb`, Python `colorsys.hls_to_rgb`).
 *
 * @param image - Array whose last axis is `[h, l, s]` in `[0, 1]`; the hue is periodic
 * @returns Same shape with `[r, g, b]`
 */
export function hlsToRgb(image: NDImage): NDImage {
  return mapTriples('hlsToRgb', image, (h, l, s) => {
    const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s;
    const m1 = 2 * l - m2;
    const channel = (x: number): number => {
      const t = wrap1(x);
      if (t < 1 / 6) return m1 + (m2 - m1) * t * 6;
      if (t < 0.5) return m2;
      if (t < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - t) * 6;
      return m1;
    };
    if (Number.isNaN(h + m1)) return [NaN, NaN, NaN];
    return s === 0 ? [l, l, l] : [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)];
  });
}

const KR = 0.299;
const KG = 0.587;
const KB = 0.114;

/** Luma scale, luma offset and chroma scale of a YCbCr range. */
function ycbcrScale(fn: string, options: YcbcrOptions): readonly [number, number, number] {
  const range = options.range ?? 'full';
  if (range === 'full') return [1, 0, 1];
  if (range === 'studio') return [219 / 255, 16 / 255, 224 / 255];
  throw new TypeError(`${fn}: range must be 'full' or 'studio'`);
}

const CHROMA_CENTER = { full: 0.5, studio: 128 / 255 } as const;

/**
 * RGB to YCbCr with the BT.601 weights (Mathcad `rgb_to_ycbcr`):
 * `Y = 0.299 R + 0.587 G + 0.114 B`, `Cb = 0.5 + (B - Y) / 1.772`,
 * `Cr = 0.5 + (R - Y) / 1.402`.
 *
 * @param image - Array whose last axis is `[r, g, b]` in `[0, 1]`
 * @param options - `{ range: 'full' | 'studio' }` (default `'full'`)
 * @returns Same shape with `[y, cb, cr]`
 */
export function rgbToYcbcr(image: NDImage, options: YcbcrOptions = {}): NDImage {
  const [ky, y0, kc] = ycbcrScale('rgbToYcbcr', options);
  const c0 = CHROMA_CENTER[options.range ?? 'full'];
  return mapTriples('rgbToYcbcr', image, (r, g, b) => {
    const y = KR * r + KG * g + KB * b;
    return [
      y0 + ky * y,
      c0 + (kc * (b - y)) / (2 * (1 - KB)),
      c0 + (kc * (r - y)) / (2 * (1 - KR)),
    ];
  });
}

/**
 * YCbCr to RGB, the exact inverse of {@link rgbToYcbcr} (Mathcad `ycbcr_to_rgb`).
 *
 * @param image - Array whose last axis is `[y, cb, cr]`
 * @param options - `{ range: 'full' | 'studio' }` (default `'full'`)
 * @returns Same shape with `[r, g, b]` (not clipped)
 */
export function ycbcrToRgb(image: NDImage, options: YcbcrOptions = {}): NDImage {
  const [ky, y0, kc] = ycbcrScale('ycbcrToRgb', options);
  const c0 = CHROMA_CENTER[options.range ?? 'full'];
  return mapTriples('ycbcrToRgb', image, (yy, cb, cr) => {
    const y = (yy - y0) / ky;
    const b = y + (2 * (1 - KB) * (cb - c0)) / kc;
    const r = y + (2 * (1 - KR) * (cr - c0)) / kc;
    return [r, (y - KR * r - KB * b) / KG, b];
  });
}

/** BT.601 RGB to YIQ matrix (rows Y, I, Q). */
const YIQ = [
  [KR, KG, KB],
  [0.59590059, -0.27455667, -0.32134392],
  [0.21153661, -0.52273617, 0.31119955],
] as const;

/**
 * RGB to YIQ (NTSC, Mathcad `rgb_to_yiq`) with the matrix
 * `[[0.299, 0.587, 0.114], [0.59590059, -0.27455667, -0.32134392],
 * [0.21153661, -0.52273617, 0.31119955]]`.
 *
 * @param image - Array whose last axis is `[r, g, b]` in `[0, 1]`
 * @returns Same shape with `[y, i, q]`
 */
export function rgbToYiq(image: NDImage): NDImage {
  return mapTriples('rgbToYiq', image, (r, g, b) => [
    YIQ[0][0] * r + YIQ[0][1] * g + YIQ[0][2] * b,
    YIQ[1][0] * r + YIQ[1][1] * g + YIQ[1][2] * b,
    YIQ[2][0] * r + YIQ[2][1] * g + YIQ[2][2] * b,
  ]);
}

/** Inverse of the YIQ matrix by cofactors. */
const YIQ_INVERSE = ((): readonly (readonly [number, number, number])[] => {
  const [a, b, c] = YIQ;
  const cross = (u: Triple, v: Triple): Triple => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const bc = cross(b, c);
  const ca = cross(c, a);
  const ab = cross(a, b);
  const det = a[0] * bc[0] + a[1] * bc[1] + a[2] * bc[2];
  return [0, 1, 2].map((k) => [bc[k]! / det, ca[k]! / det, ab[k]! / det] as const);
})();

/**
 * YIQ to RGB, the matrix inverse of {@link rgbToYiq} (Mathcad `yiq_to_rgb`).
 *
 * @param image - Array whose last axis is `[y, i, q]`
 * @returns Same shape with `[r, g, b]` (not clipped)
 */
export function yiqToRgb(image: NDImage): NDImage {
  return mapTriples('yiqToRgb', image, (y, i, q) => {
    const row = (k: number): number => {
      const m = YIQ_INVERSE[k]!;
      return m[0] * y + m[1] * i + m[2] * q;
    };
    return [row(0), row(1), row(2)];
  });
}
